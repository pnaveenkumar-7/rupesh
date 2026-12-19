from fastapi import APIRouter, Body
from typing import Dict, Any
from ..webhook_service import webhook_service

router = APIRouter(prefix="/api/webhook", tags=["Webhook Alerting"])

@router.get("/status")
def get_webhook_status():
    """Returns configuration status for Telegram and Discord webhooks"""
    return {
        "discord_configured": bool(webhook_service.webhook_url),
        "telegram_configured": bool(webhook_service.telegram_bot_token and webhook_service.telegram_chat_id)
    }

@router.post("/test")
def test_webhook_dispatch(payload: Dict[str, Any] = Body(default={})):
    """Dispatches a test lateral movement alert to verified webhooks"""
    test_alert = {
        "src_ip": payload.get("src_ip", "192.168.1.105"),
        "dst_ip": payload.get("dst_ip", "192.168.1.5"),
        "protocol": payload.get("protocol", "TCP/SMB"),
        "mitre_id": payload.get("mitre_id", "T1021.002"),
        "alert_message": "CRITICAL: Lateral Movement Test Dispatch - SOAR Active Defense Triggered"
    }
    result = webhook_service.dispatch_alert(test_alert)
    return {
        "status": "dispatched",
        "results": result,
        "sample": test_alert
    }
