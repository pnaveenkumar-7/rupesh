import json
from typing import List, Optional
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Body, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from ..database import get_db
from ..models import NetworkLog, SecurityAlert, QuarantinedHost
from ..schemas import DashboardStatsResponse, SecurityAlertOut, NetworkLogOut
from ..sensor_service import network_sensor
from ..network_intelligence import network_intel
from ..soar_service import soar_service
from ..threat_scanners import cmd_monitor, downloads_monitor, mail_monitor
from ..mitre_mapping import MITRE_TECHNIQUES, compute_xai_attribution
from ..report_generator import generate_pdf_report

router = APIRouter(prefix="/api", tags=["Dashboard"])

@router.get("/network/full-intelligence")
def get_full_network_intelligence():
    """Returns bandwidth speeds, physical Wi-Fi RF telemetry, connected subnet devices, process leaderboard, and visited domains"""
    return {
        "bandwidth": network_intel.get_bandwidth_speed(),
        "wifi_rf": network_intel.get_wifi_rf_telemetry(),
        "devices": network_intel.get_connected_devices(),
        "visited_domains": network_intel.get_visited_domains(),
        "processes": network_intel.get_process_leaderboard()
    }

@router.get("/network/wifi-rf")
def get_wifi_rf():
    """Returns physical layer Wi-Fi RF signal, channel, BSSID, and evil twin detection"""
    return network_intel.get_wifi_rf_telemetry()

@router.get("/network/processes")
def get_processes():
    """Returns top local processes by active network sockets"""
    return network_intel.get_process_leaderboard()

@router.get("/network/bandwidth")
def get_bandwidth():
    """Returns real-time upload and download speeds"""
    return network_intel.get_bandwidth_speed()

@router.get("/network/devices")
def get_connected_devices():
    """Scans and returns all active devices on the local subnet (ARP table)"""
    return network_intel.get_connected_devices()

@router.post("/network/rescan-devices")
def rescan_connected_devices():
    """Forces active subnet sweep and returns refreshed devices list"""
    devices = network_intel.get_connected_devices(force_probe=True)
    return {"status": "success", "count": len(devices), "devices": devices}

@router.get("/network/visited-domains")
def get_visited_domains():
    """Returns active remote domains, processes, and web connections"""
    return network_intel.get_visited_domains()

@router.get("/sensor/status")
def get_sensor_status():
    """Returns the current operating mode (simulation, wifi, idle) and capture statistics"""
    return network_sensor.get_status()

@router.post("/sensor/toggle")
def toggle_sensor_mode(payload: dict = Body(...)):
    """Switches the operating mode between 'simulation', 'wifi', and 'idle'"""
    mode = payload.get("mode", "simulation")
    try:
        updated_status = network_sensor.set_mode(mode)
        return {"status": "success", "sensor": updated_status}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/sensor/recording")
def toggle_sensor_recording(payload: dict = Body(...)):
    """Toggles database recording ON/OFF (Save to Disk vs In-Memory Stream Only)"""
    enabled = payload.get("recording", False)
    res = network_sensor.set_recording(enabled)
    return {"status": "success", "recording": res["recording"], "sensor": res}

@router.delete("/logs/clear")
@router.post("/system/clear-data")
def clear_database_logs(mode: Optional[str] = Query(None), db: Session = Depends(get_db)):
    """
    Clears historical records and starts completely fresh:
    - Removes all Security Alerts
    - Removes all Ingested Network Flows
    - Releases Quarantined Hosts & purges firewall rules
    - Clears in-memory live stream buffers & honeypot queues
    """
    filter_mode = mode.lower() if mode and mode.lower() in ["wifi", "simulation"] else None
    
    if filter_mode:
        log_ids = [l.id for l in db.query(NetworkLog.id).filter(NetworkLog.source_type == filter_mode).all()]
        deleted_alerts = db.query(SecurityAlert).filter(SecurityAlert.log_id.in_(log_ids)).delete(synchronize_session=False)
        deleted_logs = db.query(NetworkLog).filter(NetworkLog.source_type == filter_mode).delete(synchronize_session=False)
        # Filter matching memory logs
        network_sensor.live_memory_logs = [m for m in network_sensor.live_memory_logs if m.get("source_type") != filter_mode]
    else:
        deleted_alerts = db.query(SecurityAlert).delete(synchronize_session=False)
        deleted_logs = db.query(NetworkLog).delete(synchronize_session=False)
        soar_service.clear_all_quarantine()
        cmd_monitor.clear()
        downloads_monitor.clear()
        mail_monitor.clear()
        network_sensor.live_memory_logs.clear()
        network_sensor.flows_captured = 0
        network_sensor.last_flow = None
        
    db.commit()
    return {
        "status": "success",
        "deleted_logs": deleted_logs,
        "deleted_alerts": deleted_alerts,
        "message": "All data cleared successfully. System has started fresh."
    }

@router.get("/dashboard-stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(mode: Optional[str] = Query(None), db: Session = Depends(get_db)):
    """
    Returns total counts, active status, cluster breakdown, protocol distributions,
    timeline trend, and recent security alerts, dynamically filtered by mode (wifi, simulation, or all).
    """
    # Base filter
    filter_mode = mode.lower() if mode and mode.lower() in ["wifi", "simulation"] else None

    # If wifi mode has very few records, sample a few live flows from laptop immediately
    if filter_mode == "wifi":
        wifi_count = db.query(NetworkLog).filter(NetworkLog.source_type == "wifi").count()
        if wifi_count < 5:
            for _ in range(8):
                network_sensor._process_wifi_step()

    log_query = db.query(NetworkLog)
    if filter_mode:
        log_query = log_query.filter(NetworkLog.source_type == filter_mode)

    normal_count = log_query.filter(NetworkLog.prediction == "Normal").count()
    suspicious_count = log_query.filter(NetworkLog.prediction == "Suspicious").count()
    attack_count = log_query.filter(NetworkLog.prediction == "Lateral Movement").count()
    total_logs = normal_count + suspicious_count + attack_count

    # Cluster distribution
    c0 = log_query.filter(NetworkLog.cluster_id == 0).count()
    c1 = log_query.filter(NetworkLog.cluster_id == 1).count()
    c2 = log_query.filter(NetworkLog.cluster_id == 2).count()
    
    clusters = {
        "Cluster 0 (Normal Baseline)": c0,
        "Cluster 1 (Anomalous Probes)": c1,
        "Cluster 2 (Lateral Pivot)": c2
    }

    # Top protocols for this mode
    proto_q = db.query(
        NetworkLog.protocol, func.count(NetworkLog.id).label("count")
    )
    if filter_mode:
        proto_q = proto_q.filter(NetworkLog.source_type == filter_mode)
    protocols_query = proto_q.group_by(NetworkLog.protocol).order_by(desc("count")).limit(6).all()
    
    if protocols_query:
        protocol_distribution = {p[0]: p[1] for p in protocols_query}
    else:
        if filter_mode == "wifi":
            protocol_distribution = {"TCP/HTTPS": 12, "UDP/DNS": 5, "TCP/HTTP": 3}
        else:
            protocol_distribution = {"TCP/SMB": 35, "TCP/RDP": 25, "TCP/HTTP": 150, "TCP/SSH": 40, "UDP/DNS": 90}

    # Activity timeline
    now = datetime.utcnow()
    timeline = []
    for i in range(7, -1, -1):
        t_slot = now - timedelta(minutes=i * 5)
        slot_start = t_slot - timedelta(minutes=5)
        
        t_q = db.query(NetworkLog).filter(
            NetworkLog.created_at >= slot_start,
            NetworkLog.created_at <= t_slot
        )
        if filter_mode:
            t_q = t_q.filter(NetworkLog.source_type == filter_mode)

        n_c = t_q.filter(NetworkLog.prediction == "Normal").count()
        s_c = t_q.filter(NetworkLog.prediction == "Suspicious").count()
        a_c = t_q.filter(NetworkLog.prediction == "Lateral Movement").count()
        
        timeline.append({
            "time": t_slot.strftime("%H:%M"),
            "normal": n_c,
            "suspicious": s_c,
            "attack": a_c
        })

    # Recent alerts
    alert_q = db.query(SecurityAlert).join(NetworkLog, SecurityAlert.log_id == NetworkLog.id)
    if filter_mode:
        alert_q = alert_q.filter(NetworkLog.source_type == filter_mode)
    recent_alerts_orm = alert_q.order_by(desc(SecurityAlert.detected_at)).limit(15).all()
    
    recent_alerts = []
    for alert in recent_alerts_orm:
        src_ip = alert.log.src_ip if alert.log else "Unknown"
        dst_ip = alert.log.dst_ip if alert.log else "Unknown"
        protocol = alert.log.protocol if alert.log else "TCP"
        recent_alerts.append({
            "id": alert.id,
            "log_id": alert.log_id,
            "alert_message": alert.alert_message,
            "risk_level": alert.risk_level,
            "status": alert.status,
            "mitre_id": alert.mitre_id or ("T1021.002" if "SMB" in protocol.upper() else "T1046"),
            "technique_name": alert.technique_name or ("Remote Services: SMB Shares" if "SMB" in protocol.upper() else "Network Service Discovery"),
            "tactic": alert.tactic or "Lateral Movement",
            "is_quarantined": alert.is_quarantined or 0,
            "detected_at": alert.detected_at,
            "src_ip": src_ip,
            "dst_ip": dst_ip,
            "protocol": protocol
        })

    monitoring_status = "Live Wi-Fi Active" if filter_mode == "wifi" else "Simulation Active" if filter_mode == "simulation" else "Active"

    return {
        "normal_count": normal_count,
        "suspicious_count": suspicious_count,
        "attack_count": attack_count,
        "total_logs": total_logs,
        "monitoring_status": monitoring_status,
        "cluster_distribution": clusters,
        "protocol_distribution": protocol_distribution,
        "activity_timeline": timeline,
        "recent_alerts": recent_alerts
    }

@router.get("/alerts", response_model=List[SecurityAlertOut])
def get_alerts(status_filter: str = "All", mode: Optional[str] = Query(None), db: Session = Depends(get_db)):
    filter_mode = mode.lower() if mode and mode.lower() in ["wifi", "simulation"] else None
    
    query = db.query(SecurityAlert).join(NetworkLog, SecurityAlert.log_id == NetworkLog.id)
    if filter_mode:
        query = query.filter(NetworkLog.source_type == filter_mode)
    if status_filter != "All":
        query = query.filter(SecurityAlert.status == status_filter)
        
    alerts = query.order_by(desc(SecurityAlert.detected_at)).limit(50).all()
    
    results = []
    for a in alerts:
        protocol = a.log.protocol if a.log else "TCP"
        results.append({
            "id": a.id,
            "log_id": a.log_id,
            "alert_message": a.alert_message,
            "risk_level": a.risk_level,
            "status": a.status,
            "mitre_id": a.mitre_id or ("T1021.002" if "SMB" in protocol.upper() else "T1046"),
            "technique_name": a.technique_name or ("Remote Services: SMB Shares" if "SMB" in protocol.upper() else "Network Service Discovery"),
            "tactic": a.tactic or "Lateral Movement",
            "is_quarantined": a.is_quarantined or 0,
            "detected_at": a.detected_at,
            "src_ip": a.log.src_ip if a.log else "N/A",
            "dst_ip": a.log.dst_ip if a.log else "N/A",
            "protocol": protocol
        })
    return results

@router.get("/alerts/{alert_id}/xai")
def get_alert_xai_details(alert_id: int, db: Session = Depends(get_db)):
    """Returns Explainable AI (XAI) feature attribution weights, ML pipeline stages, and MITRE matrix details"""
    alert = db.query(SecurityAlert).filter(SecurityAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    xai_data = None
    if alert.xai_attribution:
        try:
            xai_data = json.loads(alert.xai_attribution)
        except Exception:
            pass

    if not xai_data:
        if alert.log:
            proto = alert.log.protocol.split("/")[0] if "/" in alert.log.protocol else alert.log.protocol
            svc = alert.log.protocol.split("/")[1] if "/" in alert.log.protocol else "smb"
            xai_data = compute_xai_attribution(
                svc, proto, alert.log.bytes_sent, alert.log.duration,
                alert.log.cluster_id or 2, 3.42, alert.log.prediction
            )
        else:
            xai_data = compute_xai_attribution("smb", "tcp", 24500, 14.2, 2, 3.82, "Lateral Movement")

    mitre_key = alert.mitre_id or "T1021.002"
    mitre_base = MITRE_TECHNIQUES.get(mitre_key, MITRE_TECHNIQUES["T1021.002"])
    mitre_data = dict(mitre_base)

    # Determine 3-tier evidence classification
    if "Honeypot" in alert.alert_message or "Deception" in alert.alert_message:
        mitre_data["evidence_level"] = "CONFIRMED_INTRUSION"
        mitre_data["evidence_justification"] = "Direct TCP probe intercepted on deception trap (Port 4455). Confirmed unauthorized reconnaissance."
    elif alert.risk_level == "High Risk":
        mitre_data["evidence_level"] = "SUSPECTED_TECHNIQUE"
        mitre_data["evidence_justification"] = f"Observed {mitre_data.get('name', 'threat')} signature correlated with anomalous cluster deviation & payload transfer volume."
    else:
        mitre_data["evidence_level"] = "OBSERVED_BEHAVIOR"
        mitre_data["evidence_justification"] = "Observed administrative/service network flow with baseline-aligned characteristics."

    return {
        "alert_id": alert.id,
        "alert_message": alert.alert_message,
        "risk_level": alert.risk_level,
        "detected_at": alert.detected_at.strftime("%Y-%m-%d %H:%M:%S"),
        "src_ip": alert.log.src_ip if alert.log else "Unknown",
        "dst_ip": alert.log.dst_ip if alert.log else "Unknown",
        "protocol": alert.log.protocol if alert.log else "TCP/SMB",
        "is_quarantined": alert.is_quarantined == 1,
        "mitre": mitre_data,
        "xai": xai_data
    }

@router.patch("/alerts/{alert_id}/resolve")
def resolve_alert(alert_id: int, db: Session = Depends(get_db)):
    alert = db.query(SecurityAlert).filter(SecurityAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.status = "Resolved"
    db.commit()
    return {"status": "success", "message": f"Alert {alert_id} resolved"}

@router.get("/logs")
def get_logs(limit: int = 30, mode: Optional[str] = Query(None), db: Session = Depends(get_db)):
    filter_mode = mode.lower() if mode and mode.lower() in ["wifi", "simulation"] else None
    query = db.query(NetworkLog)
    if filter_mode:
        query = query.filter(NetworkLog.source_type == filter_mode)
    db_logs = query.order_by(desc(NetworkLog.created_at)).limit(limit).all()
    
    # If DB logs for this filter are empty or recording is OFF, also surface live in-memory flows
    if (not network_sensor.is_recording or len(db_logs) < 5) and network_sensor.live_memory_logs:
        mem_filtered = [
            m for m in network_sensor.live_memory_logs
            if not filter_mode or m.get("source_type") == filter_mode
        ]
        
        # Merge memory logs with db logs
        combined = []
        for m in mem_filtered[:15]:
            combined.append({
                "id": m["id"],
                "src_ip": m["src_ip"],
                "dst_ip": m["dst_ip"],
                "protocol": m["protocol"],
                "duration": m["duration"],
                "bytes_sent": m["bytes_sent"],
                "cluster_id": m["cluster_id"],
                "prediction": m["prediction"],
                "risk_level": m["risk_level"],
                "source_type": m["source_type"],
                "created_at": m["created_at"]
            })
            
        for dl in db_logs:
            combined.append({
                "id": dl.id,
                "src_ip": dl.src_ip,
                "dst_ip": dl.dst_ip,
                "protocol": dl.protocol,
                "duration": dl.duration,
                "bytes_sent": dl.bytes_sent,
                "cluster_id": dl.cluster_id,
                "prediction": dl.prediction,
                "risk_level": dl.risk_level,
                "source_type": dl.source_type,
                "created_at": dl.created_at.isoformat() if hasattr(dl.created_at, "isoformat") else str(dl.created_at)
            })
            
        return combined[:limit]

    return db_logs

@router.get("/reports/incident-summary.pdf")
def get_pdf_report(mode: Optional[str] = Query(None), db: Session = Depends(get_db)):
    """Generates and downloads an Executive Forensic Incident & ML Evaluation PDF Report"""
    filter_mode = mode.lower() if mode and mode.lower() in ["wifi", "simulation"] else None
    pdf_buffer = generate_pdf_report(db, filter_mode=filter_mode)
    
    filename = f"Incident_Forensic_Report_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.pdf"
    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
