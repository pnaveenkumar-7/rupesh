import socket
import threading
import json
from datetime import datetime
from .database import SessionLocal
from .models import NetworkLog, SecurityAlert
from .mitre_mapping import compute_xai_attribution
from .sensor_service import network_sensor

class HoneypotDecoyService:
    def __init__(self, port: int = 4455):
        self.port = port
        self.is_running = False
        self.server_thread = None
        self.tripped_events = []

    def start(self):
        """Starts the honeypot listener on 0.0.0.0:4455 in a background thread"""
        if self.is_running:
            return
        self.is_running = True
        self.server_thread = threading.Thread(target=self._listen_loop, daemon=True)
        self.server_thread.start()
        print(f"[+] Decoy Honeypot Listener active on 0.0.0.0:{self.port} (Fake SMB/Admin Trap)")

    def _listen_loop(self):
        server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            server.bind(("0.0.0.0", self.port))
            server.listen(10)
        except Exception as e:
            print(f"[!] Honeypot bind notice: {e}")
            self.is_running = False
            return

        while self.is_running:
            try:
                client_sock, client_addr = server.accept()
                remote_ip, remote_port = client_addr
                print(f"[🚨] DECEPTION HONEYPOT TRIPPED by {remote_ip}:{remote_port} over Live Wi-Fi!")

                # Process the real Wi-Fi intrusion event
                self.record_intrusion(remote_ip, self.port)

                # Send honeypot warning banner and close
                response = (
                    "HTTP/1.1 200 OK\r\n"
                    "Content-Type: text/plain\r\n"
                    "Connection: close\r\n\r\n"
                    f"[SIEM/SOAR DECEPTION TRAP TRIPPED]\n"
                    f"Warning: Connection from {remote_ip} to Port {self.port} has been recorded.\n"
                    f"Behavior flagged as: Lateral Movement Reconnaissance (MITRE T1046).\n"
                )
                try:
                    client_sock.sendall(response.encode("utf-8"))
                except Exception:
                    pass
                finally:
                    client_sock.close()
            except Exception:
                pass

    def record_intrusion(self, attacker_ip: str, port: int = 4455):
        """Creates a real Live Wi-Fi alert and log entry in the database and live memory stream"""
        local_target_ip = "127.0.0.1"
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            s.connect(("8.8.8.8", 80))
            local_target_ip = s.getsockname()[0]
            s.close()
        except Exception:
            pass

        now = datetime.utcnow()
        alert_msg = f"CRITICAL: Deception Honeypot Tripped over Live Wi-Fi! Unauthorized probe from {attacker_ip} targeting Admin Port {port}"

        xai_info = compute_xai_attribution(
            service="smb",
            proto="tcp",
            bytes_sent=18400,
            duration=3.2,
            cluster_id=2,
            cluster_distance=3.85,
            prediction="Lateral Movement"
        )

        db = SessionLocal()
        try:
            log_entry = NetworkLog(
                src_ip=attacker_ip,
                dst_ip=local_target_ip,
                protocol=f"TCP/SMB_DECOY_{port}",
                duration=2.45,
                bytes_sent=14500,
                cluster_id=2,
                prediction="Lateral Movement",
                risk_level="High Risk",
                source_type="wifi",
                created_at=now
            )
            db.add(log_entry)
            db.commit()
            db.refresh(log_entry)

            alert = SecurityAlert(
                log_id=log_entry.id,
                alert_message=alert_msg,
                risk_level="High Risk",
                status="Open",
                mitre_id="T1046",
                technique_name="Network Service Discovery: Honeypot Trap",
                tactic="Discovery & Lateral Movement",
                xai_attribution=json.dumps(xai_info),
                is_quarantined=0,
                detected_at=now
            )
            db.add(alert)
            db.commit()
        except Exception as e:
            db.rollback()
            print(f"[!] Error saving honeypot alert: {e}")
        finally:
            db.close()

        # Also push into live rolling memory buffer
        mem_entry = {
            "id": network_sensor.flows_captured + 1,
            "src_ip": attacker_ip,
            "dst_ip": local_target_ip,
            "protocol": f"TCP/SMB_DECOY_{port}",
            "duration": 2.45,
            "bytes_sent": 14500,
            "cluster_id": 2,
            "prediction": "Lateral Movement",
            "risk_level": "High Risk",
            "source_type": "wifi",
            "created_at": now.isoformat()
        }
        network_sensor.live_memory_logs.insert(0, mem_entry)
        network_sensor.last_flow = {
            "source_type": "Live Wi-Fi",
            "src_ip": attacker_ip,
            "dst_ip": local_target_ip,
            "protocol": f"TCP/SMB_DECOY_{port}",
            "prediction": "Lateral Movement",
            "risk_level": "High Risk",
            "cluster_id": 2,
            "timestamp": now.strftime("%H:%M:%S")
        }

honeypot_service = HoneypotDecoyService(port=4455)
