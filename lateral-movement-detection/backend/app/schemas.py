from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, Field

# Auth schemas
class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    username: str
    role: str

# Network traffic prediction payload
class NetworkLogInput(BaseModel):
    src_ip: str = Field(..., example="192.168.1.105")
    dst_ip: str = Field(..., example="192.168.1.5")
    proto: str = Field("tcp", example="tcp")
    service: str = Field("smb", example="smb")
    state: str = Field("CON", example="CON")
    duration: float = Field(..., example=12.45)
    src_bytes: int = Field(..., example=14500)
    dst_bytes: int = Field(..., example=22000)
    src_pkts: int = Field(..., example=120)
    dst_pkts: int = Field(..., example=180)
    source_type: Optional[str] = Field("simulation", example="wifi")

# Prediction output response
class PredictionResponse(BaseModel):
    log_id: int
    src_ip: str
    dst_ip: str
    protocol: str
    prediction: str
    risk_level: str
    cluster_id: int
    cluster_distance: float
    is_alert: bool
    alert_id: Optional[int] = None
    created_at: datetime

# Alert schemas
class SecurityAlertOut(BaseModel):
    id: int
    log_id: Optional[int]
    alert_message: str
    risk_level: str
    status: str
    mitre_id: Optional[str] = None
    technique_name: Optional[str] = None
    tactic: Optional[str] = None
    xai_attribution: Optional[str] = None
    is_quarantined: Optional[int] = 0
    detected_at: datetime
    src_ip: Optional[str] = None
    dst_ip: Optional[str] = None
    protocol: Optional[str] = None

    class Config:
        from_attributes = True

# Network Log Out
class NetworkLogOut(BaseModel):
    id: int
    src_ip: str
    dst_ip: str
    protocol: str
    duration: float
    bytes_sent: int
    cluster_id: Optional[int]
    prediction: str
    risk_level: str
    source_type: Optional[str] = "simulation"
    created_at: datetime

    class Config:
        from_attributes = True

# Dashboard Stats Response
class DashboardStatsResponse(BaseModel):
    normal_count: int
    suspicious_count: int
    attack_count: int
    total_logs: int
    monitoring_status: str
    cluster_distribution: dict
    protocol_distribution: dict
    activity_timeline: List[dict]
    recent_alerts: List[SecurityAlertOut]
