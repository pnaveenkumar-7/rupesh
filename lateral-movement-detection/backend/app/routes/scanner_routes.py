from typing import Optional
from fastapi import APIRouter, Body, File, Form, UploadFile
from ..threat_scanners import (
    scan_phishing,
    scan_malware,
    analyze_command,
    cmd_monitor,
    downloads_monitor,
    mail_monitor,
    EICAR_SIGNATURE,
)

router = APIRouter(prefix="/api/scan", tags=["Threat Scanners"])


@router.post("/phishing")
def scan_phishing_endpoint(payload: dict = Body(...)):
    """Scans fake email / web application URL for spam, phishing, and harm."""
    return scan_phishing(
        sender=payload.get("sender", ""),
        subject=payload.get("subject", ""),
        body=payload.get("body", ""),
        url=payload.get("url", ""),
    )


@router.post("/malware")
async def scan_malware_file_endpoint(
    file: Optional[UploadFile] = File(None),
    download_url: str = Form(""),
    filename: str = Form(""),
    test_eicar: bool = Form(False),
):
    """Scans an uploaded downloaded file or web download URL for virus/malware signatures."""
    if test_eicar:
        result = scan_malware(
            filename="invoice_update.exe",
            file_bytes=EICAR_SIGNATURE,
            download_url=download_url or "http://198.51.100.44/drop/invoice_update.exe",
        )
        return result

    if file is not None:
        raw = await file.read()
        return scan_malware(
            filename=file.filename or filename or "downloaded_file",
            file_bytes=raw,
            download_url=download_url,
        )

    return scan_malware(
        filename=filename or (download_url.split("/")[-1] if download_url else "unknown_download"),
        file_bytes=b"",
        download_url=download_url,
    )


@router.post("/malware-url")
def scan_malware_url_endpoint(payload: dict = Body(...)):
    """JSON endpoint to scan a web download URL or trigger an EICAR malware test."""
    if payload.get("test_eicar"):
        return scan_malware(
            filename=payload.get("filename", "setup_crack.pdf.exe"),
            file_bytes=EICAR_SIGNATURE,
            download_url=payload.get("download_url", "http://198.51.100.44/setup_crack.pdf.exe"),
        )
    url = payload.get("download_url", "")
    fname = payload.get("filename", "") or (url.split("/")[-1] if url else "web_download")
    return scan_malware(filename=fname, file_bytes=b"", download_url=url)


@router.post("/command")
def scan_command_endpoint(payload: dict = Body(...)):
    """Analyzes a Command Prompt / PowerShell command for unauthorized/harmful behavior."""
    cmd = payload.get("command", "")
    source = payload.get("source_process", "cmd.exe")
    result = analyze_command(cmd, source_process=source, record_alert=True)
    cmd_monitor.observed_events.insert(0, result)
    cmd_monitor.observed_events = cmd_monitor.observed_events[:30]
    return result


@router.get("/command-history")
def get_live_command_history():
    """Polls live Windows cmd.exe / powershell.exe activity and returns observed commands."""
    events = cmd_monitor.get_recent_events()
    return {
        "status": "active",
        "count": len(events),
        "harmful_count": sum(1 for e in events if e.get("is_harmful")),
        "events": events,
    }


@router.get("/downloads-watch")
def get_downloads_watch():
    """Windows Defender-style real-time auto-scan feed for the user's Downloads folder."""
    events = downloads_monitor.get_recent_events()
    return {
        "status": "active",
        "watch_dir": downloads_monitor.watch_dir,
        "count": len(events),
        "malicious_count": sum(1 for e in events if e.get("is_malicious")),
        "events": events,
    }


@router.get("/mail-watch")
def get_mail_watch():
    """Polls linked IMAP inbox (if configured) and returns auto-scanned emails."""
    return mail_monitor.poll_inbox()


@router.post("/mail-link")
def link_imap_mail(payload: dict = Body(...)):
    """Links a Gmail/Outlook/IMAP account using an App Password for automatic spam/phishing scanning."""
    return mail_monitor.configure(
        host=payload.get("imap_host", "imap.gmail.com"),
        user=payload.get("imap_user", ""),
        app_password=payload.get("imap_app_password", ""),
    )
