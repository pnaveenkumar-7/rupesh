from typing import Dict, Any
from fastapi import APIRouter, HTTPException, Body, Request
from ..soar_service import soar_service
from ..honeypot_service import honeypot_service

router = APIRouter(prefix="/api/soar", tags=["SOAR Active Defense"])

@router.post("/quarantine-host")
def quarantine_host(payload: Dict[str, Any] = Body(...)):
    """
    1-Click SOAR Quarantine: Isolates a compromised host IP via Windows Firewall block rule.
    Neutralizes lateral movement instantly.
    """
    ip = payload.get("ip")
    reason = payload.get("reason", "Autonomous Lateral Movement Isolation")
    if not ip:
        raise HTTPException(status_code=400, detail="Missing 'ip' in request body.")
    return soar_service.quarantine_host(ip, reason)

@router.post("/unquarantine-host")
def unquarantine_host(payload: Dict[str, Any] = Body(...)):
    """
    Releases a previously isolated host and deletes the firewall block rule.
    """
    ip = payload.get("ip")
    if not ip:
        raise HTTPException(status_code=400, detail="Missing 'ip' in request body.")
    return soar_service.unquarantine_host(ip)

@router.get("/quarantined-hosts")
def get_quarantined_hosts():
    """
    Returns list of all currently isolated IP addresses.
    """
    return soar_service.get_quarantined_hosts()

@router.get("/honeypot-trip")
def trip_honeypot(request: Request):
    """
    Simulates or receives an intrusion from any device over the network.
    Records the caller's real IP and generates a Live Wi-Fi Security Alert.
    """
    client_ip = request.client.host if request.client else "172.27.0.173"
    honeypot_service.record_intrusion(client_ip, port=4455)
    return {
        "status": "alert_triggered",
        "intruder_ip": client_ip,
        "mode": "Live Wi-Fi Intrusion",
        "mitre_id": "T1046",
        "message": f"🚨 [LIVE WI-FI INTRUSION] Deception Honeypot tripped by device {client_ip}!"
    }
