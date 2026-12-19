import os
import sys
from contextlib import asynccontextmanager
from datetime import datetime, timedelta
import random
from dotenv import load_dotenv

load_dotenv()

def _is_backend_enabled() -> bool:
    val = os.getenv("BACKEND_IS_AVAILABLE", os.getenv("BACKEND_AVAILABLE", "true")).strip().lower()
    return val not in ("false", "0", "no", "off")

if not _is_backend_enabled():
    print("[!] BACKEND_IS_AVAILABLE is set to FALSE in .env. Backend server will NOT start.")
    sys.exit(1)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import engine, Base, SessionLocal
from .models import User, NetworkLog, SecurityAlert
from .auth import hash_password
from .ml_service import ml_service
from .sensor_service import network_sensor
from .honeypot_service import honeypot_service
from .routes import auth_routes, predict_routes, dashboard_routes, soar_routes, webhook_routes, scanner_routes
from sqlalchemy import text

def seed_initial_demo_data():
    """
    Seeds initial realistic records matching Section 9 of the work diary:
    Normal Activities (850), Suspicious Activities (12), Possible Attacks (5).
    """
    db = SessionLocal()
    try:
        # 1. Seed admin user if not exists
        admin = db.query(User).filter(User.username == "admin").first()
        if not admin:
            admin_user = User(
                username="admin",
                password_hash=hash_password("admin123"),
                role="Security Admin",
                created_at=datetime.utcnow()
            )
            db.add(admin_user)
            db.commit()
            print("[+] Seeded default admin user (admin / admin123)")

        # 2. Check if logs exist; if empty, seed baseline stats
        existing_logs = db.query(NetworkLog).count()
        if existing_logs == 0:
            print("[*] Seeding baseline telemetry for Section 9 KPI alignment...")
            internal_ips = ["192.168.1.15", "192.168.1.20", "192.168.1.45", "10.0.1.12", "10.0.1.30"]
            server_ips = ["192.168.1.5", "10.0.1.10", "192.168.1.200"]
            now = datetime.utcnow()

            # Seed 850 Normal records
            normal_logs = []
            for i in range(850):
                t = now - timedelta(minutes=random.randint(1, 400))
                proto = random.choice(["TCP/HTTP", "TCP/HTTPS", "UDP/DNS", "TCP/SSH"])
                normal_logs.append(NetworkLog(
                    src_ip=random.choice(internal_ips),
                    dst_ip=f"142.250.{random.randint(1, 250)}.{random.randint(1, 250)}",
                    protocol=proto,
                    duration=round(random.uniform(0.1, 4.0), 3),
                    bytes_sent=random.randint(200, 3500),
                    cluster_id=0,
                    prediction="Normal",
                    risk_level="Low Risk",
                    source_type="simulation",
                    created_at=t
                ))
            db.bulk_save_objects(normal_logs)

            # Seed 12 Suspicious records
            suspicious_logs = []
            for i in range(12):
                t = now - timedelta(minutes=random.randint(5, 120))
                proto = random.choice(["TCP/SSH", "TCP/FTP", "TCP/RDP"])
                s_log = NetworkLog(
                    src_ip=f"192.168.1.{random.randint(150, 180)}",
                    dst_ip=random.choice(server_ips),
                    protocol=proto,
                    duration=round(random.uniform(0.01, 0.4), 3),
                    bytes_sent=random.randint(40, 120),
                    cluster_id=1,
                    prediction="Suspicious",
                    risk_level="Medium Risk",
                    source_type="simulation",
                    created_at=t
                )
                db.add(s_log)
                db.flush()
                db.add(SecurityAlert(
                    log_id=s_log.id,
                    alert_message=f"WARNING: Anomalous scan behavior detected from {s_log.src_ip} towards {s_log.dst_ip} ({proto})",
                    risk_level="Medium Risk",
                    status="Open",
                    detected_at=t
                ))

            # Seed 5 Lateral Movement Attacks
            for i in range(5):
                t = now - timedelta(minutes=random.randint(2, 60))
                service = random.choice(["TCP/SMB", "TCP/RDP", "TCP/KERBEROS"])
                a_log = NetworkLog(
                    src_ip="192.168.1.105", # Compromised jump host
                    dst_ip=random.choice(server_ips),
                    protocol=service,
                    duration=round(random.uniform(15.0, 48.0), 2),
                    bytes_sent=random.randint(18000, 52000),
                    cluster_id=2,
                    prediction="Lateral Movement",
                    risk_level="High Risk",
                    source_type="simulation",
                    created_at=t
                )
                db.add(a_log)
                db.flush()
                db.add(SecurityAlert(
                    log_id=a_log.id,
                    alert_message=f"CRITICAL: Lateral Movement detected! Unauthorized pivot jump from 192.168.1.105 to {a_log.dst_ip} over {service}",
                    risk_level="High Risk",
                    status="Open",
                    detected_at=t
                ))

            db.commit()
            print("[+] Successfully seeded baseline 850 Normal, 12 Suspicious, 5 Attack records.")
    except Exception as e:
        print(f"[!] Error seeding data: {e}")
        db.rollback()
    finally:
        db.close()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # 1. Initialize DB tables
    print("[*] Creating database tables if not existing...")
    Base.metadata.create_all(bind=engine)
    
    # Auto-migrate any new columns into security_alerts if using SQLite/MySQL
    try:
        with engine.connect() as conn:
            for col_name, col_type in [
                ("mitre_id", "VARCHAR(50)"),
                ("technique_name", "VARCHAR(100)"),
                ("tactic", "VARCHAR(100)"),
                ("xai_attribution", "TEXT"),
                ("is_quarantined", "INTEGER DEFAULT 0")
            ]:
                try:
                    conn.execute(text(f"ALTER TABLE security_alerts ADD COLUMN {col_name} {col_type}"))
                    conn.commit()
                except Exception:
                    pass
    except Exception as e:
        print(f"[!] Migration notice: {e}")

    # 2. Load ML models into memory
    print("[*] Loading ML models into memory...")
    ml_service.load_models()
    
    # 3. Seed baseline demo data
    seed_initial_demo_data()

    # 4. Start network sensor service
    network_sensor.start()

    # 5. Start deception honeypot listener on port 4455
    honeypot_service.start()
    
    yield
    print("[*] Shutting down Lateral Movement Detection API...")

app = FastAPI(
    title="Lateral Movement Threat Detection API",
    description="FastAPI service for real-time network flow classification using K-Means and Random Forest",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routes
app.include_router(auth_routes.router)
app.include_router(predict_routes.router)
app.include_router(dashboard_routes.router)
app.include_router(soar_routes.router)
app.include_router(webhook_routes.router)
app.include_router(scanner_routes.router)

@app.get("/")
def root():
    return {
        "status": "online",
        "system": "Lateral Movement Threat Detection System",
        "docs": "/docs",
        "endpoints": [
            "/api/login",
            "/api/predict",
            "/api/dashboard-stats",
            "/api/upload-csv",
            "/api/alerts",
            "/api/logs"
        ]
    }
