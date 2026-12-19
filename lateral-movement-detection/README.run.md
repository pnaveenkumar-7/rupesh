# 🚀 HOW TO RUN: Lateral Movement Threat Detection System

This guide covers all **4 ways** to run, test, and deploy the **AEGIS-NDR Lateral Movement Threat Detection System**.

---

## ⚡ Method 1: 1-Click Windows Launcher (Fastest for Local Dev)

Double-click **`start_all.bat`** in the root folder, or run it in PowerShell:
```powershell
cd c:\Users\navee\OneDrive\Desktop\projects\rupesh\lateral-movement-detection
.\start_all.bat
```
* **Frontend Dashboard:** [http://localhost:5173](http://localhost:5173)
* **Backend API & Docs:** [http://localhost:8080/docs](http://localhost:8080/docs)

---

## 💻 Method 2: Manual Terminal Launch (Recommended for Live Wi-Fi & Viva)

Running natively on Windows allows real-time **Wi-Fi socket telemetry**, **ARP subnet scanning**, and **Windows Firewall (`netsh`) quarantine**.

### Terminal 1 — Start FastAPI Backend & ML Engine:
*(Run PowerShell as Administrator for real Windows Firewall blocking)*
```powershell
cd c:\Users\navee\OneDrive\Desktop\projects\rupesh\lateral-movement-detection\backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8080 --reload
```

### Terminal 2 — Start React Cyberpunk Frontend:
```powershell
cd c:\Users\navee\OneDrive\Desktop\projects\rupesh\lateral-movement-detection\frontend
npm run dev -- --host
```

### Access URLs:
* **Local Dashboard:** [http://localhost:5173](http://localhost:5173)
* **Mobile / Network Access (Same Wi-Fi):** `http://<YOUR_LAPTOP_IP>:5173` *(e.g. `http://192.168.1.6:5173`)*
* **API Swagger Docs:** [http://localhost:8080/docs](http://localhost:8080/docs)
* **Honeypot Decoy Trap:** Port `4455`

---

## 🐳 Method 3: Run via Docker Compose (Isolated Containers)

### Pre-requisite:
Ensure **Docker Desktop** is open and running (green whale icon).

### Build & Start Both Containers:
```powershell
cd c:\Users\navee\OneDrive\Desktop\projects\rupesh\lateral-movement-detection
docker compose up --build -d
```

### Check Container Status:
```powershell
docker ps
```

### Stop Containers:
```powershell
docker compose down
```

---

## 📦 Method 4: Offline Deployment on Another System (`.tar` Package)

If you want to run this on **another computer** without Python, Node.js, or Internet:

### On Current Machine (Build & Export):
Double-click **`export_images.bat`**, or run:
```powershell
docker compose build
docker save -o lateralmovement_detection.tar aegis-backend:latest aegis-frontend:latest
```

### Copy to USB Drive:
1. `lateralmovement_detection.tar`
2. `docker-compose.yml`
3. `deploy_offline.bat`

### On Target Machine (Load & Run):
Double-click **`deploy_offline.bat`**, or run:
```powershell
docker load -i lateralmovement_detection.tar
docker compose up -d
```
Access at **[http://localhost:5173](http://localhost:5173)**.

---

## 🧪 Live Demo & Attack Testing Guide

1. **Clear Old Data & Start Fresh:**
   - Click **`Clear Data`** in the top navbar (or **`START FRESH`** in the Overall Command Center) to wipe old logs, alerts, and firewalls before a demo.
2. **Switch Telemetry Modes:**
   - **Simulation Mode:** Streams realistic UNSW-NB15 / CIC-IDS2017 traffic.
   - **Live Wi-Fi Mode:** Scans your actual Wi-Fi adapter, subnet devices, active domains, and DGA entropy.
3. **Simulate Attacks Instantly:**
   - Click **`Simulate Attack`** in the top right to trigger SMB Lateral Movement (`T1021.002`), RDP Hijacking (`T1021.001`), or Pass-the-Hash (`T1550.002`).
4. **Live Smartphone Wi-Fi Attack (Real Hardware Demo):**
   - Connect your phone to the same Wi-Fi/Hotspot as the laptop.
   - Open your phone browser and visit: `http://<YOUR_LAPTOP_IP>:4455`
   - **Result:** The **Deception Honeypot** immediately trips, fires the cyber siren, classifies the intrusion, maps it to MITRE ATT&CK, and allows **1-Click SOAR Quarantine**!
5. **Download Forensic PDF Report:**
   - Click **`PDF Report`** in the sidebar to download an executive audit with ML evaluation metrics and active alerts.

---

## 🛠️ Troubleshooting

| Issue | Fix |
| :--- | :--- |
| **Port `8080` or `5173` already in use** | Run `Get-NetTCPConnection -LocalPort 8080,5173 \| Select OwningProcess` and stop old processes, or reboot terminal. |
| **Docker API pipe error** | Open **Docker Desktop** from the Windows Start Menu and wait ~20 seconds for the engine to initialize. |
| **Firewall quarantine fails** | Run the backend PowerShell terminal **As Administrator** so `netsh advfirewall` has permission. |
| **ML Models not found** | Run `python ml_pipeline/train_pipeline.py` to regenerate `.pkl` files. |
