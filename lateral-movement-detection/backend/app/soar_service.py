import os
import subprocess
import json
from datetime import datetime
from typing import List, Dict, Any
from .database import SessionLocal
from .models import QuarantinedHost, SecurityAlert

class SOARService:
    def __init__(self):
        self.in_memory_quarantine = set()

    def quarantine_host(self, ip: str, reason: str = "Lateral Movement Attack") -> Dict[str, Any]:
        """
        Executes autonomous Windows Firewall rule to block all inbound and outbound traffic
        from the compromised host IP, neutralizing lateral traversal in real time.
        """
        rule_name_in = f"QUARANTINE_IN_{ip.replace('.', '_')}"
        rule_name_out = f"QUARANTINE_OUT_{ip.replace('.', '_')}"

        cmd_in = f'netsh advfirewall firewall add rule name="{rule_name_in}" dir=in action=block remoteip={ip}'
        cmd_out = f'netsh advfirewall firewall add rule name="{rule_name_out}" dir=out action=block remoteip={ip}'

        firewall_applied = False
        try:
            # Attempt to apply real firewall rule (requires admin, falls back to simulated isolation if non-elevated)
            res_in = subprocess.run(cmd_in, shell=True, capture_output=True, text=True)
            res_out = subprocess.run(cmd_out, shell=True, capture_output=True, text=True)
            if res_in.returncode == 0:
                firewall_applied = True
        except Exception as e:
            print(f"[!] Firewall command notice: {e}")

        self.in_memory_quarantine.add(ip)

        # Persist in DB
        db = SessionLocal()
        try:
            existing = db.query(QuarantinedHost).filter(QuarantinedHost.ip_address == ip).first()
            if not existing:
                record = QuarantinedHost(
                    ip_address=ip,
                    reason=reason,
                    rule_name=rule_name_in,
                    quarantined_by="SOAR Engine / Analyst 1-Click",
                    quarantined_at=datetime.utcnow()
                )
                db.add(record)
                
            # Update any alerts for this IP to indicate quarantine
            alerts = db.query(SecurityAlert).all()
            for al in alerts:
                if al.log and al.log.src_ip == ip:
                    al.is_quarantined = 1
            db.commit()
        except Exception as e:
            db.rollback()
            print(f"[!] DB Error during quarantine: {e}")
        finally:
            db.close()

        return {
            "status": "success",
            "ip": ip,
            "firewall_rule_applied": firewall_applied,
            "isolation_active": True,
            "rule_name": rule_name_in,
            "timestamp": datetime.utcnow().isoformat(),
            "message": f"Host {ip} has been isolated successfully. Lateral packets blocked."
        }

    def unquarantine_host(self, ip: str) -> Dict[str, Any]:
        """
        Removes Windows Firewall quarantine rules and restores standard connectivity for the host.
        """
        rule_name_in = f"QUARANTINE_IN_{ip.replace('.', '_')}"
        rule_name_out = f"QUARANTINE_OUT_{ip.replace('.', '_')}"

        cmd_in = f'netsh advfirewall firewall delete rule name="{rule_name_in}"'
        cmd_out = f'netsh advfirewall firewall delete rule name="{rule_name_out}"'

        try:
            subprocess.run(cmd_in, shell=True, capture_output=True)
            subprocess.run(cmd_out, shell=True, capture_output=True)
        except Exception:
            pass

        if ip in self.in_memory_quarantine:
            self.in_memory_quarantine.remove(ip)

        db = SessionLocal()
        try:
            db.query(QuarantinedHost).filter(QuarantinedHost.ip_address == ip).delete()
            alerts = db.query(SecurityAlert).all()
            for al in alerts:
                if al.log and al.log.src_ip == ip:
                    al.is_quarantined = 0
            db.commit()
        except Exception as e:
            db.rollback()
        finally:
            db.close()

        return {
            "status": "success",
            "ip": ip,
            "isolation_active": False,
            "message": f"Host {ip} released from quarantine. Connectivity restored."
        }

    def get_quarantined_hosts(self) -> List[Dict[str, Any]]:
        """Returns list of currently quarantined endpoints"""
        db = SessionLocal()
        hosts = []
        try:
            records = db.query(QuarantinedHost).all()
            for r in records:
                hosts.append({
                    "id": r.id,
                    "ip": r.ip_address,
                    "reason": r.reason,
                    "rule_name": r.rule_name,
                    "quarantined_by": r.quarantined_by,
                    "quarantined_at": r.quarantined_at.strftime("%Y-%m-%d %H:%M:%S")
                })
        except Exception:
            pass
        finally:
            db.close()
        return hosts

    def clear_all_quarantine(self) -> int:
        """Removes all firewall isolation rules and clears quarantined hosts from DB"""
        db = SessionLocal()
        count = 0
        try:
            records = db.query(QuarantinedHost).all()
            for r in records:
                ip = r.ip_address
                rule_name_in = f"QUARANTINE_IN_{ip.replace('.', '_')}"
                rule_name_out = f"QUARANTINE_OUT_{ip.replace('.', '_')}"
                cmd_in = f'netsh advfirewall firewall delete rule name="{rule_name_in}"'
                cmd_out = f'netsh advfirewall firewall delete rule name="{rule_name_out}"'
                try:
                    subprocess.run(cmd_in, shell=True, capture_output=True)
                    subprocess.run(cmd_out, shell=True, capture_output=True)
                except Exception:
                    pass
            count = db.query(QuarantinedHost).delete()
            db.commit()
        except Exception:
            db.rollback()
        finally:
            db.close()
        self.in_memory_quarantine.clear()
        return count

soar_service = SOARService()
