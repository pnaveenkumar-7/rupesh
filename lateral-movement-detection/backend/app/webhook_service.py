import os
import json
import urllib.request
from datetime import datetime
from typing import Dict, Any

class WebhookService:
    def __init__(self):
        self.webhook_url = os.getenv("SECURITY_WEBHOOK_URL", "")
        self.telegram_bot_token = os.getenv("TELEGRAM_BOT_TOKEN", "")
        self.telegram_chat_id = os.getenv("TELEGRAM_CHAT_ID", "")

    def dispatch_alert(self, alert_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Dispatches real-time security alerts to Discord or Telegram webhooks.
        """
        url = os.getenv("SECURITY_WEBHOOK_URL", self.webhook_url)
        telegram_token = os.getenv("TELEGRAM_BOT_TOKEN", self.telegram_bot_token)
        telegram_chat = os.getenv("TELEGRAM_CHAT_ID", self.telegram_chat_id)

        results = {"discord": "not_configured", "telegram": "not_configured"}

        src_ip = alert_data.get("src_ip", "Unknown")
        dst_ip = alert_data.get("dst_ip", "Unknown")
        mitre_id = alert_data.get("mitre_id", "T1021.002")
        proto = alert_data.get("protocol", "TCP/SMB")
        msg = alert_data.get("alert_message", "Lateral Movement Detected")

        # 1. Discord Webhook
        if url and "discord.com" in url:
            try:
                payload = {
                    "username": "Autonomous SIEM / SOAR",
                    "embeds": [
                        {
                            "title": "🚨 CRITICAL: Lateral Movement Intercepted",
                            "description": msg,
                            "color": 15746887, # Red
                            "fields": [
                                {"name": "Attacker IP", "value": f"`{src_ip}`", "inline": True},
                                {"name": "Victim Host", "value": f"`{dst_ip}`", "inline": True},
                                {"name": "Protocol", "value": f"`{proto}`", "inline": True},
                                {"name": "MITRE Technique", "value": f"`{mitre_id}`", "inline": True},
                                {"name": "Defense Action", "value": "Isolated via Windows Firewall", "inline": True}
                            ],
                            "footer": {"text": "Lateral Threat Detection System • ML Random Forest"},
                            "timestamp": datetime.utcnow().isoformat()
                        }
                    ]
                }
                req = urllib.request.Request(
                    url,
                    data=json.dumps(payload).encode("utf-8"),
                    headers={"Content-Type": "application/json", "User-Agent": "SIEM-Sensor/1.0"}
                )
                with urllib.request.urlopen(req, timeout=4) as response:
                    results["discord"] = "delivered"
            except Exception as e:
                results["discord"] = f"error: {str(e)}"

        # 2. Telegram Bot
        if telegram_token and telegram_chat:
            try:
                tg_url = f"https://api.telegram.org/bot{telegram_token}/sendMessage"
                text = (
                    f"🚨 *CRITICAL: Lateral Movement Alert*\n\n"
                    f"• *Attacker:* `{src_ip}`\n"
                    f"• *Target:* `{dst_ip}`\n"
                    f"• *Protocol:* `{proto}`\n"
                    f"• *MITRE ID:* `{mitre_id}`\n"
                    f"• *Action:* Host isolated via SOAR rule\n"
                    f"• *Time:* `{datetime.utcnow().strftime('%H:%M:%S UTC')}`"
                )
                tg_payload = {
                    "chat_id": telegram_chat,
                    "text": text,
                    "parse_mode": "Markdown"
                }
                req = urllib.request.Request(
                    tg_url,
                    data=json.dumps(tg_payload).encode("utf-8"),
                    headers={"Content-Type": "application/json"}
                )
                with urllib.request.urlopen(req, timeout=4) as response:
                    results["telegram"] = "delivered"
            except Exception as e:
                results["telegram"] = f"error: {str(e)}"

        return results

webhook_service = WebhookService()
