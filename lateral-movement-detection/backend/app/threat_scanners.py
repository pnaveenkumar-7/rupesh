import os
import re
import math
import json
import hashlib
import imaplib
import email
from email.header import decode_header
import threading
import time
from datetime import datetime
from typing import Dict, Any, List, Optional
import psutil
from .database import SessionLocal
from .models import NetworkLog, SecurityAlert


EICAR_SIGNATURE = b"X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"

PHISHING_KEYWORDS = [
    ("urgent", 15, "Urgency / social-engineering pressure"),
    ("verify your account", 25, "Credential-harvesting prompt"),
    ("suspended", 20, "Account suspension scare tactic"),
    ("click here", 15, "Deceptive call-to-action link"),
    ("password", 18, "Sensitive credential request"),
    ("otp", 18, "One-time-password theft attempt"),
    ("bank", 12, "Financial institution impersonation"),
    ("lottery", 25, "Advance-fee / scam lure"),
    ("prize", 20, "Fake reward / spam lure"),
    ("winner", 20, "Spam / scam lure"),
    ("invoice", 12, "Invoice lure (common malware delivery)"),
    ("update payment", 22, "Payment credential harvesting"),
    ("login immediately", 25, "Phishing redirect trigger"),
    ("bitcoin", 15, "Crypto scam indicator"),
]

SUSPICIOUS_TLDS = (".xyz", ".tk", ".top", ".ru", ".cn", ".pw", ".click", ".zip", ".mov")
SPOOF_BRANDS = ["paypa1", "g00gle", "micr0soft", "arnazon", "app1e", "faceb00k", "sbi-secure", "hdfc-verify"]

DANGEROUS_EXTENSIONS = {
    ".exe": 40,
    ".bat": 35,
    ".cmd": 35,
    ".ps1": 40,
    ".vbs": 45,
    ".js": 30,
    ".scr": 50,
    ".hta": 50,
    ".docm": 40,
    ".xlsm": 40,
    ".dll": 35,
}

MALWARE_STRINGS = [
    (b"powershell -enc", 45, "Encoded PowerShell payload execution"),
    (b"invoke-expression", 40, "Dynamic in-memory script execution (IEX)"),
    (b"wscript.shell", 40, "Windows Script Host shell execution"),
    (b"createremotethread", 50, "Process injection API (CreateRemoteThread)"),
    (b"virtualallocex", 45, "Remote memory allocation for shellcode"),
    (b"mimikatz", 70, "Known credential-dumping tool signature"),
    (b"certutil -urlcache", 45, "Living-off-the-land malware downloader"),
    (b"cmd.exe /c", 30, "Hidden command-shell execution"),
    (b"net user", 30, "Local account enumeration/manipulation"),
    (b"autorun", 25, "Persistence mechanism indicator"),
]

HARMFUL_CMD_RULES = [
    (r"powershell.*(-enc|-encodedcommand)", 92, "T1059.001", "Obfuscated / Encoded PowerShell Payload",
     "Executes hidden Base64-encoded commands to bypass security inspection and download or run malware."),
    (r"(certutil.*-urlcache|bitsadmin.*transfer|invoke-webrequest|curl\s+http|wget\s+http)", 85, "T1105", "Unauthorized Web Payload Download / C2",
     "Uses Command Prompt / web utilities to fetch external scripts, malware, or communicate with a remote web server."),
    (r"(net\s+user|net\s+localgroup\s+administrators|whoami\s+/all|whoami\s+/priv|nltest)", 82, "T1087", "Unauthorized Account & Privilege Discovery",
     "Enumerates local/domain users, administrator groups, or privileges—typical attacker reconnaissance after gaining shell access."),
    (r"(netsh\s+advfirewall.*off|taskkill\s+/f|sc\s+stop|reg\s+add.*run)", 90, "T1562.001", "Defense Evasion / Tampering",
     "Attempts to disable Windows Firewall, kill security processes, or establish malicious registry persistence."),
    (r"(nmap|psexec|net\s+use\s+\\\\|wmic\s+/node|schtasks\s+/create)", 88, "T1021.002", "Lateral Movement / Remote Execution Command",
     "Attempts to scan internal subnets, mount remote admin shares, or execute commands on other network machines."),
    (r"(arp\s+-a|ipconfig\s+/all|netstat\s+-ano|nslookup)", 55, "T1016", "Internal Network Reconnaissance",
     "Probes local ARP tables, active sockets, or DNS records to map internal hosts."),
    (r"(del\s+/f|rmdir\s+/s|format\s+)", 85, "T1485", "Destructive File / System Command",
     "Forcefully deletes files or directories, risking data destruction or ransomware-like impact."),
]


def _entropy(data: bytes) -> float:
    if not data:
        return 0.0
    freq = {}
    for b in data:
        freq[b] = freq.get(b, 0) + 1
    length = len(data)
    return round(-sum((c / length) * math.log2(c / length) for c in freq.values()), 2)


def _str_entropy(text: str) -> float:
    if not text:
        return 0.0
    return _entropy(text.encode("utf-8", errors="ignore"))


def _record_security_alert(
    src_ip: str,
    dst_ip: str,
    protocol: str,
    message: str,
    risk_level: str,
    mitre_id: str,
    technique_name: str,
    tactic: str,
    xai_weights: Dict[str, float],
    source_type: str = "wifi"
) -> int:
    db = SessionLocal()
    try:
        log = NetworkLog(
            src_ip=src_ip,
            dst_ip=dst_ip,
            protocol=protocol,
            duration=0.5,
            bytes_sent=1024,
            cluster_id=2 if risk_level == "High Risk" else 1,
            prediction="Lateral Movement" if risk_level == "High Risk" else "Suspicious",
            risk_level=risk_level,
            source_type=source_type,
            created_at=datetime.utcnow()
        )
        db.add(log)
        db.flush()

        alert = SecurityAlert(
            log_id=log.id,
            alert_message=message,
            risk_level=risk_level,
            status="Open",
            mitre_id=mitre_id,
            technique_name=technique_name,
            tactic=tactic,
            xai_attribution=json.dumps(xai_weights),
            is_quarantined=0,
            detected_at=datetime.utcnow()
        )
        db.add(alert)
        db.commit()
        return alert.id
    except Exception as e:
        db.rollback()
        print(f"[!] Threat scanner alert DB error: {e}")
        return -1
    finally:
        db.close()


def scan_phishing(
    sender: str = "",
    subject: str = "",
    body: str = "",
    url: str = ""
) -> Dict[str, Any]:
    """Analyzes email / web application input for spam, phishing, and malicious link harm."""
    combined_text = f"{sender} {subject} {body} {url}".lower()
    score = 0
    reasons: List[str] = []
    harm_types: List[str] = []

    for kw, pts, desc in PHISHING_KEYWORDS:
        if kw in combined_text:
            score += pts
            reasons.append(f"Detected keyword '{kw}' ({desc})")

    url_lower = (url or "").strip().lower()
    extracted_urls = re.findall(r"https?://[^\s<>\"']+", combined_text)
    all_urls = ([url_lower] if url_lower else []) + [u for u in extracted_urls if u != url_lower]

    for u in all_urls:
        if re.search(r"https?://\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}", u):
            score += 35
            reasons.append(f"Raw IP-address URL detected: {u}")
            harm_types.append("Direct C2 / Malicious Server Redirect")
        if "@" in u:
            score += 30
            reasons.append("'@' credential-obfuscation symbol inside URL")
            harm_types.append("Browser Address Spoofing")
        if any(u.endswith(tld) or f"{tld}/" in u for tld in SUSPICIOUS_TLDS):
            score += 25
            reasons.append("High-risk top-level domain (.xyz/.tk/.top/.zip)")
        if any(brand in u for brand in SPOOF_BRANDS):
            score += 40
            reasons.append("Lookalike / typo-squatted brand domain detected")
            harm_types.append("Credential Theft & Brand Impersonation")
        domain_part = re.sub(r"^https?://", "", u).split("/")[0]
        if len(domain_part) > 15 and _str_entropy(domain_part) > 3.7:
            score += 22
            reasons.append(f"High-entropy DGA-like domain ({_str_entropy(domain_part)} bits)")
            harm_types.append("Malware C2 / Phishing Redirect")

    if any(brand in (sender or "").lower() for brand in SPOOF_BRANDS):
        score += 35
        reasons.append("Spoofed sender domain detected")
        harm_types.append("Fake Mail / Identity Spoofing")

    if any(ext in combined_text for ext in [".exe", ".zip", ".scr", ".bat", ".html"]):
        score += 20
        reasons.append("Suspicious attachment or executable reference in mail")
        harm_types.append("Malware Dropper / Trojan Attachment")

    score = min(100, score)

    if score >= 55:
        verdict = "PHISHING / MALICIOUS"
        is_spam = True
        risk_level = "High Risk"
        what_harm = " | ".join(set(harm_types)) if harm_types else "Credential theft, fake login harvesting, or malware redirect via browser."
    elif score >= 25:
        verdict = "THIS IS SPAM / SUSPICIOUS"
        is_spam = True
        risk_level = "Medium Risk"
        what_harm = " | ".join(set(harm_types)) if harm_types else "Unsolicited spam lure with potential social-engineering or tracking links."
    else:
        verdict = "SAFE / LEGITIMATE"
        is_spam = False
        risk_level = "Low Risk"
        what_harm = "No phishing, spam lures, or malicious URL indicators found."

    alert_id = None
    if is_spam:
        xai = {
            "Keyword & Social Engineering": min(95.0, round(score * 0.55, 1)),
            "URL / Domain Spoofing": min(95.0, round(score * 0.45, 1)),
            "Sender Reputation": round(min(85.0, score * 0.35), 1),
        }
        alert_id = _record_security_alert(
            src_ip="Browser/WebMail",
            dst_ip=all_urls[0][:45] if all_urls else (sender[:45] or "FakeMail-Ingress"),
            protocol="HTTP/SMTP",
            message=f"{verdict}: {subject or url or 'Suspicious Web/Mail'} — Harm: {what_harm}",
            risk_level=risk_level,
            mitre_id="T1566.002" if all_urls else "T1566",
            technique_name="Phishing / Spearphishing Link",
            tactic="Initial Access",
            xai_weights=xai,
        )

    return {
        "scan_type": "phishing",
        "verdict": verdict,
        "is_spam": is_spam,
        "is_harmful": is_spam,
        "risk_score": score,
        "risk_level": risk_level,
        "what_harm": what_harm,
        "reasons": reasons or ["Clean email/URL structure"],
        "mitre_id": "T1566.002" if is_spam else None,
        "trigger_beep": is_spam,
        "alert_id": alert_id,
        "scanned_at": datetime.utcnow().isoformat()
    }


def scan_malware(
    filename: str = "unknown_file",
    file_bytes: Optional[bytes] = None,
    download_url: str = ""
) -> Dict[str, Any]:
    """Analyzes downloaded file bytes, hash, entropy, extension, and download URL for malware."""
    data = file_bytes or b""
    sha256 = hashlib.sha256(data).hexdigest() if data else "N/A (URL-only scan)"
    ent = _entropy(data) if data else 0.0
    score = 0
    reasons: List[str] = []
    harm_types: List[str] = []

    fname_lower = (filename or "").lower()

    # 1. EICAR Standard Antivirus Test Signature
    if EICAR_SIGNATURE in data:
        score = 100
        reasons.append("Matched EICAR-Standard-Antivirus-Test-File signature")
        harm_types.append("Confirmed Malware / Virus Signature (EICAR Test Payload)")

    # 2. Double extension check (e.g., invoice.pdf.exe)
    if re.search(r"\.(pdf|doc|docx|jpg|png|txt)\.(exe|bat|cmd|scr|ps1|vbs)$", fname_lower):
        score += 60
        reasons.append(f"Deceptive double file extension detected in '{filename}'")
        harm_types.append("Masqueraded Trojan Executable")

    # 3. Dangerous extension check
    for ext, pts in DANGEROUS_EXTENSIONS.items():
        if fname_lower.endswith(ext):
            score += pts
            reasons.append(f"Executable / script file extension '{ext}'")
            harm_types.append("Arbitrary Code Execution Risk")
            break

    # 4. Suspicious embedded strings / APIs
    data_lower = data.lower()
    for sig, pts, desc in MALWARE_STRINGS:
        if sig in data_lower:
            score += pts
            reasons.append(f"Embedded signature '{sig.decode(errors='ignore')}': {desc}")
            harm_types.append(desc)

    # 5. High entropy (packed/encrypted binary)
    if len(data) > 256 and ent >= 7.2:
        score += 30
        reasons.append(f"High binary entropy ({ent}/8.0) indicating packed or obfuscated payload")
        harm_types.append("Packed / Encrypted Malware Payload")

    # 6. Download URL check
    url_lower = (download_url or "").lower()
    if url_lower:
        if any(url_lower.endswith(ext) for ext in DANGEROUS_EXTENSIONS):
            score += 35
            reasons.append(f"Direct executable download from web browser: {download_url}")
            harm_types.append("Drive-by / Browser Malware Download")
        if re.search(r"https?://\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}", url_lower) or any(t in url_lower for t in SUSPICIOUS_TLDS):
            score += 30
            reasons.append("Untrusted / suspicious download source URL")
            harm_types.append("Malicious Staging Server")

    score = min(100, score)

    if score >= 50:
        verdict = "MALICIOUS / VIRUS SOFTWARE"
        is_malicious = True
        risk_level = "High Risk"
        what_harm = " | ".join(set(harm_types)) if harm_types else "Malicious software capable of executing unauthorized code or compromising the host."
    elif score >= 25:
        verdict = "SUSPICIOUS DOWNLOAD"
        is_malicious = True
        risk_level = "Medium Risk"
        what_harm = " | ".join(set(harm_types)) if harm_types else "Potentially unwanted or risky script/executable downloaded via web browser."
    else:
        verdict = "CLEAN / SAFE FILE"
        is_malicious = False
        risk_level = "Low Risk"
        what_harm = "No virus signatures, packed shellcode, or dangerous executable traits detected."

    alert_id = None
    if is_malicious:
        xai = {
            "Malware Signature / Strings": min(98.0, round(score * 0.6, 1)),
            "Extension & Masquerading": min(90.0, round(score * 0.4, 1)),
            "Payload Entropy": round(min(90.0, (ent / 8.0) * 100), 1) if data else 35.0,
        }
        alert_id = _record_security_alert(
            src_ip="Web-Download",
            dst_ip=filename[:45],
            protocol="HTTP/FILE",
            message=f"{verdict}: {filename} (SHA256: {sha256[:12]}...) — Harm: {what_harm}",
            risk_level=risk_level,
            mitre_id="T1204.002",
            technique_name="User Execution: Malicious File",
            tactic="Execution",
            xai_weights=xai,
        )

    return {
        "scan_type": "malware",
        "filename": filename,
        "size_bytes": len(data),
        "sha256": sha256,
        "entropy": ent,
        "verdict": verdict,
        "is_malicious": is_malicious,
        "is_harmful": is_malicious,
        "risk_score": score,
        "risk_level": risk_level,
        "what_harm": what_harm,
        "reasons": reasons or ["No malicious indicators found"],
        "mitre_id": "T1204.002" if is_malicious else None,
        "trigger_beep": is_malicious,
        "alert_id": alert_id,
        "scanned_at": datetime.utcnow().isoformat()
    }


def analyze_command(command_text: str, source_process: str = "cmd.exe", record_alert: bool = True) -> Dict[str, Any]:
    """Analyzes Command Prompt / PowerShell commands for unauthorized or harmful behavior."""
    cmd = (command_text or "").strip()
    cmd_lower = cmd.lower()

    best_score = 0
    matched_mitre = "T1059.003"
    matched_tech = "Windows Command Shell"
    what_harm = "Benign local command."
    reasons: List[str] = []

    for pattern, pts, mitre_id, tech_name, harm_desc in HARMFUL_CMD_RULES:
        if re.search(pattern, cmd_lower):
            reasons.append(f"[{mitre_id}] {tech_name}")
            if pts > best_score:
                best_score = pts
                matched_mitre = mitre_id
                matched_tech = tech_name
                what_harm = harm_desc

    if best_score >= 75:
        verdict = "UNAUTHORIZED / HARMFUL COMMAND"
        is_harmful = True
        risk_level = "High Risk"
    elif best_score >= 40:
        verdict = "SUSPICIOUS COMMAND ACTIVITY"
        is_harmful = True
        risk_level = "Medium Risk"
    else:
        verdict = "NORMAL COMMAND"
        is_harmful = False
        risk_level = "Low Risk"

    alert_id = None
    if is_harmful and record_alert:
        xai = {
            "Harmful Shell Pattern": float(best_score),
            "Command Prompt Privilege Risk": round(best_score * 0.78, 1),
            "Web / Lateral Target Vector": round(best_score * 0.65, 1),
        }
        alert_id = _record_security_alert(
            src_ip=source_process,
            dst_ip="LocalHost/Web",
            protocol="CMD/SHELL",
            message=f"{verdict} in {source_process}: `{cmd[:80]}` — Harm: {what_harm}",
            risk_level=risk_level,
            mitre_id=matched_mitre,
            technique_name=matched_tech,
            tactic="Execution",
            xai_weights=xai,
        )

    return {
        "scan_type": "command",
        "command": cmd,
        "source_process": source_process,
        "verdict": verdict,
        "is_harmful": is_harmful,
        "risk_score": best_score,
        "risk_level": risk_level,
        "mitre_id": matched_mitre if is_harmful else None,
        "technique_name": matched_tech if is_harmful else "Normal Shell",
        "what_harm": what_harm,
        "reasons": reasons or ["Standard non-harmful command"],
        "trigger_beep": is_harmful,
        "alert_id": alert_id,
        "detected_at": datetime.utcnow().isoformat()
    }


class CommandPromptMonitor:
    """Watches real Windows cmd.exe / powershell.exe child processes & PSReadLine history in real time."""

    def __init__(self):
        self.seen_pids = set()
        self.observed_events: List[Dict[str, Any]] = []
        self.ps_history_offset = 0
        self.ps_history_path = os.path.join(
            os.environ.get("APPDATA", ""),
            "Microsoft", "Windows", "PowerShell", "PSReadLine", "ConsoleHost_history.txt"
        )
        self._init_history_offset()

    def _init_history_offset(self):
        try:
            if self.ps_history_path and os.path.exists(self.ps_history_path):
                self.ps_history_offset = os.path.getsize(self.ps_history_path)
        except Exception:
            self.ps_history_offset = 0

    def poll_live_commands(self) -> List[Dict[str, Any]]:
        """Polls running cmd.exe/powershell.exe processes and new PowerShell history lines."""
        new_events: List[Dict[str, Any]] = []
        shell_pids = {}

        # 1. Identify active cmd.exe / powershell.exe parent shells
        try:
            for proc in psutil.process_iter(["pid", "name", "cmdline", "ppid"]):
                pname = (proc.info.get("name") or "").lower()
                if pname in ("cmd.exe", "powershell.exe", "pwsh.exe"):
                    shell_pids[proc.info["pid"]] = pname
        except Exception:
            pass

        # 2. Check child processes spawned by cmd.exe / powershell.exe (or shells with /c or -enc)
        try:
            for proc in psutil.process_iter(["pid", "name", "cmdline", "ppid"]):
                pid = proc.info.get("pid")
                ppid = proc.info.get("ppid")
                pname = (proc.info.get("name") or "").lower()
                cmdline_list = proc.info.get("cmdline") or []
                cmdline = " ".join(cmdline_list).strip()
                if not cmdline or pid in self.seen_pids:
                    continue

                is_shell_child = ppid in shell_pids
                is_inline_shell = pname in ("cmd.exe", "powershell.exe", "pwsh.exe") and len(cmdline_list) > 1

                if is_shell_child or is_inline_shell:
                    self.seen_pids.add(pid)
                    parent_name = shell_pids.get(ppid, pname)
                    result = analyze_command(cmdline, source_process=parent_name, record_alert=True)
                    result["pid"] = pid
                    self.observed_events.insert(0, result)
                    new_events.append(result)
        except Exception:
            pass

        # 3. Tail PowerShell ConsoleHost_history.txt for interactively typed commands
        try:
            if self.ps_history_path and os.path.exists(self.ps_history_path):
                size = os.path.getsize(self.ps_history_path)
                if size > self.ps_history_offset:
                    with open(self.ps_history_path, "r", encoding="utf-8", errors="ignore") as f:
                        f.seek(self.ps_history_offset)
                        new_lines = f.read().splitlines()
                    self.ps_history_offset = size
                    for line in new_lines:
                        line = line.strip()
                        if line:
                            result = analyze_command(line, source_process="powershell.exe (Live Prompt)", record_alert=True)
                            self.observed_events.insert(0, result)
                            new_events.append(result)
                elif size < self.ps_history_offset:
                    self.ps_history_offset = size
        except Exception:
            pass

        self.observed_events = self.observed_events[:30]
        return new_events

    def get_recent_events(self) -> List[Dict[str, Any]]:
        self.poll_live_commands()
        return self.observed_events

    def clear(self):
        self.observed_events.clear()


cmd_monitor = CommandPromptMonitor()


class DownloadsMonitor:
    """
    Windows Defender-style Real-Time Protection for the user's Downloads folder.
    Automatically detects newly downloaded files and scans them without manual upload.
    """

    def __init__(self, watch_dir: Optional[str] = None):
        self.watch_dir = watch_dir or os.path.join(os.path.expanduser("~"), "Downloads")
        self.seen_files: Dict[str, float] = {}
        self.scanned_events: List[Dict[str, Any]] = []
        self._snapshot_existing()

    def _snapshot_existing(self):
        try:
            if os.path.isdir(self.watch_dir):
                for fname in os.listdir(self.watch_dir):
                    fpath = os.path.join(self.watch_dir, fname)
                    if os.path.isfile(fpath):
                        self.seen_files[fpath] = os.path.getmtime(fpath)
        except Exception:
            pass

    def poll_downloads(self) -> List[Dict[str, Any]]:
        """Checks Downloads folder for any new or modified files and scans them automatically."""
        new_events: List[Dict[str, Any]] = []
        if not os.path.isdir(self.watch_dir):
            return new_events

        try:
            for fname in os.listdir(self.watch_dir):
                lower = fname.lower()
                # Skip incomplete browser temp files
                if lower.endswith((".crdownload", ".part", ".tmp", ".download")):
                    continue
                fpath = os.path.join(self.watch_dir, fname)
                if not os.path.isfile(fpath):
                    continue
                try:
                    mtime = os.path.getmtime(fpath)
                except OSError:
                    continue

                prev_mtime = self.seen_files.get(fpath)
                if prev_mtime is not None and mtime <= prev_mtime:
                    continue

                # Read up to 5MB for real-time scan
                try:
                    with open(fpath, "rb") as f:
                        raw = f.read(5 * 1024 * 1024)
                except (PermissionError, OSError):
                    # File still being written by browser; retry next poll
                    continue

                self.seen_files[fpath] = mtime
                res = scan_malware(
                    filename=fname,
                    file_bytes=raw,
                    download_url=f"Auto-Defender Watch ({self.watch_dir})",
                )
                res["auto_detected"] = True
                res["file_path"] = fpath
                self.scanned_events.insert(0, res)
                new_events.append(res)
        except Exception:
            pass

        self.scanned_events = self.scanned_events[:30]
        return new_events

    def get_recent_events(self) -> List[Dict[str, Any]]:
        self.poll_downloads()
        return self.scanned_events

    def clear(self):
        self.scanned_events.clear()


downloads_monitor = DownloadsMonitor()


class MailAutoMonitor:
    """
    Optional IMAP Inbox Auto-Scanner (Gmail / Outlook / Yahoo via App Password).
    When linked, automatically fetches recent unread emails and runs scan_phishing().
    """

    def __init__(self):
        self.imap_host = os.getenv("IMAP_HOST", "imap.gmail.com")
        self.imap_user = os.getenv("IMAP_USER", "").strip()
        self.imap_password = os.getenv("IMAP_APP_PASSWORD", "").strip()
        self.seen_uids = set()
        self.scanned_emails: List[Dict[str, Any]] = []
        self.last_error: Optional[str] = None

    def configure(self, host: str, user: str, app_password: str) -> Dict[str, Any]:
        self.imap_host = (host or "imap.gmail.com").strip()
        self.imap_user = user.strip()
        self.imap_password = app_password.strip()
        self.last_error = None
        return self.poll_inbox()

    def is_linked(self) -> bool:
        return bool(self.imap_user and self.imap_password)

    def _decode_str(self, val: str) -> str:
        if not val:
            return ""
        parts = decode_header(val)
        out = []
        for text, enc in parts:
            if isinstance(text, bytes):
                out.append(text.decode(enc or "utf-8", errors="ignore"))
            else:
                out.append(str(text))
        return "".join(out)

    def poll_inbox(self) -> Dict[str, Any]:
        if not self.is_linked():
            return {
                "linked": False,
                "imap_host": self.imap_host,
                "imap_user": None,
                "error": None,
                "events": self.scanned_emails,
            }

        try:
            mail = imaplib.IMAP4_SSL(self.imap_host, 993)
            mail.login(self.imap_user, self.imap_password)
            mail.select("INBOX")
            _, data = mail.search(None, "UNSEEN")
            msg_ids = (data[0] or b"").split()[-10:]  # Check latest 10 unseen

            for mid in msg_ids:
                uid_key = f"{self.imap_user}:{mid.decode(errors='ignore')}"
                if uid_key in self.seen_uids:
                    continue
                self.seen_uids.add(uid_key)

                _, msg_data = mail.fetch(mid, "(BODY.PEEK[])")
                for response_part in msg_data:
                    if isinstance(response_part, tuple):
                        msg = email.message_from_bytes(response_part[1])
                        sender = self._decode_str(msg.get("From", ""))
                        subject = self._decode_str(msg.get("Subject", ""))
                        body_text = ""
                        if msg.is_multipart():
                            for part in msg.walk():
                                if part.get_content_type() == "text/plain":
                                    payload = part.get_payload(decode=True)
                                    if payload:
                                        body_text += payload.decode(errors="ignore")
                        else:
                            payload = msg.get_payload(decode=True)
                            if payload:
                                body_text = payload.decode(errors="ignore")

                        urls = re.findall(r"https?://[^\s<>\"']+", body_text)
                        res = scan_phishing(
                            sender=sender,
                            subject=subject,
                            body=body_text[:1500],
                            url=urls[0] if urls else "",
                        )
                        res["sender"] = sender
                        res["subject"] = subject
                        res["auto_detected"] = True
                        self.scanned_emails.insert(0, res)

            mail.logout()
            self.last_error = None
        except Exception as e:
            self.last_error = str(e)

        self.scanned_emails = self.scanned_emails[:30]
        return {
            "linked": True,
            "imap_host": self.imap_host,
            "imap_user": self.imap_user,
            "error": self.last_error,
            "events": self.scanned_emails,
        }

    def clear(self):
        self.scanned_emails.clear()


mail_monitor = MailAutoMonitor()
