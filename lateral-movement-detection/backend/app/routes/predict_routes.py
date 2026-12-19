import io
import json
import pandas as pd
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import NetworkLog, SecurityAlert
from ..schemas import NetworkLogInput, PredictionResponse
from ..ml_service import ml_service
from ..sensor_service import network_sensor
from ..mitre_mapping import map_flow_to_mitre, compute_xai_attribution

router = APIRouter(prefix="/api", tags=["Predictions & Ingestion"])

@router.post("/predict", response_model=PredictionResponse)
def predict_single_log(payload: NetworkLogInput, db: Session = Depends(get_db)):
    """
    Accepts single network flow, passes through Scaler -> KMeans -> RandomForest,
    saves record in network_logs, creates security_alert if High Risk, and returns result.
    """
    flow_dict = payload.model_dump()
    ml_result = ml_service.predict_traffic(flow_dict)
    
    src_type = payload.source_type.lower() if payload.source_type and payload.source_type.lower() in ["wifi", "simulation"] else "simulation"

    # 1. Save to network_logs
    log_entry = NetworkLog(
        src_ip=payload.src_ip,
        dst_ip=payload.dst_ip,
        protocol=f"{payload.proto.upper()}/{payload.service.upper()}",
        duration=payload.duration,
        bytes_sent=payload.src_bytes,
        cluster_id=ml_result["cluster_id"],
        prediction=ml_result["prediction"],
        risk_level=ml_result["risk_level"],
        source_type=src_type,
        created_at=datetime.utcnow()
    )
    db.add(log_entry)
    db.commit()
    db.refresh(log_entry)
    
    # 2. If flagged as Suspicious or Lateral Movement, log alert with MITRE & XAI metadata
    alert_id = None
    if ml_result["risk_level"] in ["High Risk", "Medium Risk"]:
        mitre_info = map_flow_to_mitre(
            payload.service,
            payload.proto,
            ml_result["risk_level"],
            payload.src_bytes,
            ml_result["prediction"]
        )
        xai_info = compute_xai_attribution(
            payload.service,
            payload.proto,
            payload.src_bytes,
            payload.duration,
            ml_result["cluster_id"],
            ml_result["cluster_distance"],
            ml_result["prediction"]
        )
        alert = SecurityAlert(
            log_id=log_entry.id,
            alert_message=ml_result["alert_message"] or f"Alert on {log_entry.protocol}",
            risk_level=ml_result["risk_level"],
            status="Open",
            mitre_id=mitre_info["id"],
            technique_name=mitre_info["name"],
            tactic=mitre_info["tactic"],
            xai_attribution=json.dumps(xai_info),
            is_quarantined=0,
            detected_at=datetime.utcnow()
        )
        db.add(alert)
        db.commit()
        db.refresh(alert)
        alert_id = alert.id

    # Update live memory logs buffer so it appears immediately on live Wi-Fi stream
    mem_entry = {
        "id": log_entry.id,
        "src_ip": log_entry.src_ip,
        "dst_ip": log_entry.dst_ip,
        "protocol": log_entry.protocol,
        "duration": log_entry.duration,
        "bytes_sent": log_entry.bytes_sent,
        "cluster_id": log_entry.cluster_id,
        "prediction": log_entry.prediction,
        "risk_level": log_entry.risk_level,
        "source_type": src_type,
        "created_at": log_entry.created_at.isoformat()
    }
    network_sensor.live_memory_logs.insert(0, mem_entry)
    network_sensor.last_flow = {
        "source_type": "Live Wi-Fi" if src_type == "wifi" else "Simulation",
        "src_ip": log_entry.src_ip,
        "dst_ip": log_entry.dst_ip,
        "protocol": log_entry.protocol,
        "prediction": log_entry.prediction,
        "risk_level": log_entry.risk_level,
        "cluster_id": log_entry.cluster_id,
        "timestamp": log_entry.created_at.strftime("%H:%M:%S")
    }
        
    return {
        "log_id": log_entry.id,
        "src_ip": log_entry.src_ip,
        "dst_ip": log_entry.dst_ip,
        "protocol": log_entry.protocol,
        "prediction": log_entry.prediction,
        "risk_level": log_entry.risk_level,
        "cluster_id": ml_result["cluster_id"],
        "cluster_distance": ml_result["cluster_distance"],
        "is_alert": ml_result["is_alert"],
        "alert_id": alert_id,
        "created_at": log_entry.created_at
    }

@router.post("/upload-csv")
async def upload_csv_batch(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """
    Accepts a batch CSV file of flow records, predicts and populates DB instantly.
    Ideal for fast live evaluation and testing custom batches.
    """
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are allowed.")
    
    content = await file.read()
    try:
        df = pd.read_csv(io.StringIO(content.decode("utf-8")))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse CSV: {e}")
    
    # Normalize expected column names
    col_map = {
        "srcip": "src_ip",
        "dstip": "dst_ip",
        "sbytes": "src_bytes",
        "dbytes": "dst_bytes",
        "spkts": "src_pkts",
        "dpkts": "dst_pkts",
        "dur": "duration"
    }
    df = df.rename(columns=col_map)
    
    processed_count = 0
    alerts_created = 0
    
    # Process up to 500 rows per batch
    for _, row in df.head(500).iterrows():
        try:
            flow_dict = {
                "src_ip": str(row.get("src_ip", "192.168.1.100")),
                "dst_ip": str(row.get("dst_ip", "10.0.1.5")),
                "proto": str(row.get("proto", "tcp")),
                "service": str(row.get("service", "smb")),
                "state": str(row.get("state", "CON")),
                "duration": float(row.get("duration", 1.0)),
                "src_bytes": int(row.get("src_bytes", 500)),
                "dst_bytes": int(row.get("dst_bytes", 800)),
                "src_pkts": int(row.get("src_pkts", 5)),
                "dst_pkts": int(row.get("dst_pkts", 5))
            }
            ml_res = ml_service.predict_traffic(flow_dict)
            
            log_entry = NetworkLog(
                src_ip=flow_dict["src_ip"],
                dst_ip=flow_dict["dst_ip"],
                protocol=f"{flow_dict['proto'].upper()}/{flow_dict['service'].upper()}",
                duration=flow_dict["duration"],
                bytes_sent=flow_dict["src_bytes"],
                cluster_id=ml_res["cluster_id"],
                prediction=ml_res["prediction"],
                risk_level=ml_res["risk_level"],
                source_type="simulation",
                created_at=datetime.utcnow()
            )
            db.add(log_entry)
            db.flush()
            
            if ml_res["risk_level"] in ["High Risk", "Medium Risk"]:
                alert = SecurityAlert(
                    log_id=log_entry.id,
                    alert_message=ml_res["alert_message"] or f"Threat detected on {log_entry.protocol}",
                    risk_level=ml_res["risk_level"],
                    status="Open",
                    detected_at=datetime.utcnow()
                )
                db.add(alert)
                alerts_created += 1
                
            processed_count += 1
        except Exception:
            continue
            
    db.commit()
    return {
        "status": "success",
        "processed_rows": processed_count,
        "alerts_generated": alerts_created
    }
