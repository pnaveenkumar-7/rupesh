from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from .database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    username = Column(String(100), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), default="Admin", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class NetworkLog(Base):
    __tablename__ = "network_logs"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    src_ip = Column(String(50), nullable=False, index=True)
    dst_ip = Column(String(50), nullable=False, index=True)
    protocol = Column(String(20), nullable=False)
    duration = Column(Float, nullable=False)
    bytes_sent = Column(Integer, nullable=False)
    cluster_id = Column(Integer, nullable=True)
    prediction = Column(String(50), nullable=False, index=True)  # Normal, Suspicious, Lateral Movement
    risk_level = Column(String(30), nullable=False, index=True)  # Low Risk, Medium Risk, High Risk
    source_type = Column(String(30), default="simulation", index=True) # simulation vs wifi
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    # Relationship to SecurityAlert
    alerts = relationship("SecurityAlert", back_populates="log", cascade="all, delete-orphan")

class SecurityAlert(Base):
    __tablename__ = "security_alerts"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    log_id = Column(Integer, ForeignKey("network_logs.id"), nullable=True)
    alert_message = Column(Text, nullable=False)
    risk_level = Column(String(30), nullable=False)  # High Risk / Critical
    status = Column(String(20), default="Open", nullable=False, index=True) # Open / Resolved
    mitre_id = Column(String(50), nullable=True) # e.g. T1021.002
    technique_name = Column(String(100), nullable=True) # e.g. SMB/Windows Admin Shares
    tactic = Column(String(100), nullable=True) # e.g. Lateral Movement
    xai_attribution = Column(Text, nullable=True) # JSON string of feature weights
    is_quarantined = Column(Integer, default=0) # 1 if host quarantined
    detected_at = Column(DateTime, default=datetime.utcnow, index=True)

    log = relationship("NetworkLog", back_populates="alerts")

class QuarantinedHost(Base):
    __tablename__ = "quarantined_hosts"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    ip_address = Column(String(50), unique=True, nullable=False, index=True)
    reason = Column(String(255), nullable=False)
    rule_name = Column(String(100), nullable=False)
    quarantined_by = Column(String(50), default="SOAR Engine")
    quarantined_at = Column(DateTime, default=datetime.utcnow)
