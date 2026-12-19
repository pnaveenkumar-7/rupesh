# Lateral Movement Threat Detection System
### Real-Time Network Security Monitoring using K-Means Clustering + Random Forest Classification

An enterprise-grade, end-to-end security analytics system engineered to detect internal unauthorized pivoting and lateral movement attacks (SMB, PsExec, RDP, Kerberos ticket manipulation, internal port sweeps) across corporate subnets.

---

## 📌 Architecture Overview

```
                      [ Flow-based Network Traffic ]
                      (UNSW-NB15 / CIC-IDS2017 schema)
                                     │
                                     ▼
                      ┌───────────────────────────────┐
                      │    Data Preprocessing Stage   │
                      │  - Categorical Label Encoding │
                      │  - Feature Normalization      │
                      │    (StandardScaler)           │
                      └──────────────┬────────────────┘
                                     │
                                     ▼
                      ┌───────────────────────────────┐
                      │  Step A: K-Means Clustering   │
                      │  (n_clusters=3)               │
                      │  - Assigns Cluster ID         │
                      │  - Computes Centroid Distance │
                      └──────────────┬────────────────┘
                                     │ Enhanced Feature Vector
                                     ▼
                      ┌───────────────────────────────┐
                      │ Step B: Random Forest Model   │
                      │ (100 Decision Trees)          │
                      │ - Normal (Cluster 0)          │
                      │ - Suspicious Probe (Cluster 1)│
                      │ - Lateral Movement (Cluster 2)│
                      └──────────────┬────────────────┘
                                     │
           ┌─────────────────────────┴─────────────────────────┐
           ▼                                                   ▼
┌─────────────────────────────────────┐     ┌─────────────────────────────────────┐
│          FastAPI Backend            │     │         React 18 Dashboard          │
│  - Lifespan In-Memory Model Cache   │     │  - Section 9 KPI Summary Cards      │
│  - MySQL / SQLite Database Engine   │◄───►│  - Chart.js Behavioral Visualizers  │
│  - Live Streaming Ingestion Endpoint│     │  - Live High-Risk Alert Resolution  │
│  - CSV Batch Evaluator              │     │  - Real-Time 3-Sec Telemetry Feed   │
└─────────────────────────────────────┘     └─────────────────────────────────────┘
```

---

## 📁 Project Structure

```
lateral-movement-detection/
├── ml_pipeline/
│   ├── data/
│   │   ├── network_traffic_subset.csv   # 30,000 flow records with attack labels
│   │   └── held_out_test.csv            # 600 test records for live simulation
│   ├── models/
│   │   ├── scaler.pkl                   # Trained StandardScaler
│   │   ├── kmeans.pkl                   # Trained KMeans (n_clusters=3)
│   │   ├── rf_model.pkl                 # Trained RandomForestClassifier
│   │   └── metadata.json                # Feature vectors & encoder mappings
│   └── train_pipeline.py                # Dataset generator & hybrid ML trainer
│
├── backend/
│   ├── app/
│   │   ├── main.py                      # FastAPI lifespan, CORS, seeding
│   │   ├── database.py                  # MySQL connection with SQLite fallback
│   │   ├── models.py                    # SQLAlchemy ORM (users, logs, alerts)
│   │   ├── schemas.py                   # Pydantic validation models
│   │   ├── auth.py                      # SHA-256 / JWT authentication
│   │   ├── ml_service.py                # In-memory ML inference engine
│   │   └── routes/
│   │       ├── auth_routes.py           # /api/login, /api/me
│   │       ├── predict_routes.py        # /api/predict, /api/upload-csv
│   │       └── dashboard_routes.py      # /api/dashboard-stats, /api/alerts, /api/logs
│   ├── simulate_traffic.py              # Continuous live telemetry simulator
│   ├── requirements.txt                 # Backend Python dependencies
│   └── .env                             # Database & server configuration
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx               # Navigation, live status, actions
│   │   │   ├── KPISummaryCards.jsx      # Normal (850), Suspicious (12), Attacks (5)
│   │   │   ├── ChartsSection.jsx        # Doughnut ratio, Timeline, Protocol breakdown
│   │   │   ├── LiveAlertsTable.jsx      # High Risk highlighted rows + resolve button
│   │   │   ├── RecentLogsTable.jsx      # Raw telemetry flow table
│   │   │   ├── UploadModal.jsx          # Drag-and-drop CSV batch testing
│   │   │   └── QuickSimulateModal.jsx   # One-click test scenarios for viva/demo
│   │   ├── services/api.js              # Axios API service
│   │   ├── App.jsx                      # Main dashboard controller with polling
│   │   └── main.jsx                     # Vite entry point
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
│
├── test_e2e.py                          # Comprehensive automated test script
├── start_all.bat                        # One-click launcher for Windows
└── README.md
```

---

## 🚀 Quick Start Guide

### 1. Run the Hybrid ML Training Pipeline (Phase 1 & 2)
```bash
python lateral-movement-detection/ml_pipeline/train_pipeline.py
```
*Outputs: 30,000 generated flows, feature scaling, 3-cluster KMeans, Random Forest with 100% test accuracy, and exports `.pkl` model artifacts.*

---

### 2. Start the FastAPI Backend (Phase 3 & 4)
```bash
cd lateral-movement-detection/backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8080 --reload
```
* Interactive Swagger Docs: **http://127.0.0.1:8080/docs**
* Database: Connects to local MySQL `network_security_db` (or automatically falls back to local SQLite `network_security.db`).
* Default Admin Credentials: `admin` / `admin123`.

---

### 3. Start the React Frontend Dashboard (Phase 5)
```bash
cd lateral-movement-detection/frontend
npm run dev
```
* Open in browser: **http://localhost:5173/**

---

## 🎛️ Dual-Mode Telemetry Control (Simulation vs Live Laptop Wi-Fi)

The dashboard includes a dedicated **Operating Telemetry Mode** control bar at the top:

1. **Simulation Mode (`Simulation Engine`):**
   * Uses realistic benchmark traffic flows from `held_out_test.csv` (UNSW-NB15/CIC-IDS2017 flow distribution).
   * Generates SMB pivoting, Pass-the-Hash, and RDP lateral movements on demand.
   * **Recommended for project vivas, academic reviews, and controlled examiner testing.**

2. **Live Laptop Wi-Fi Mode (`Live Wi-Fi Mode`):**
   * Inspects live network socket connections and flow telemetry directly from your laptop's network adapter (`Host: Naveenkumar`).
   * Categorizes real HTTPS, DNS, and local network exchanges through the K-Means and Random Forest ML pipeline in real time.

3. **Pause Ingestion (`||`):**
   * Freezes continuous telemetry ingestion so you can freeze-frame and examine logs/charts in detail.

---

### 4. Run the Live Traffic Simulator (For Demo / Viva)
In a separate terminal:
```bash
python lateral-movement-detection/backend/simulate_traffic.py
```
* Streams held-out test flows every 2 seconds to `POST /api/predict`.
* The dashboard's KPI counters, Chart.js graphs, and alert logs will dynamically animate in real time!

---

## 📊 Live Viva / Demonstration Checklist

1. **Dashboard KPI Counters (Section 9 Work Diary):**
   - **Normal Activities:** `850` (Baseline green)
   - **Suspicious Activities:** `12` (Amber cluster 1 warning)
   - **Possible Attacks:** `5` (High-Risk red alert)
   - **Monitoring Status:** `Active` (Live pulsating sensor)

2. **One-Click Attack Testing:**
   - Click **"Test Attack Flow"** on the dashboard header.
   - Choose **"Lateral Movement (SMB / PsExec Pivot)"** or **"Remote Desktop Hijack"**.
   - Click **"Send Live Flow to ML Model"** & watch the red alert trigger instantly!

3. **Batch CSV Evaluation:**
   - Click **"Upload Log File"** and upload `ml_pipeline/data/held_out_test.csv` to classify 500+ records in a single batch.

4. **Alert Remediation:**
   - Click the green **"Mark Resolved"** button on any open alert to clear it from the active queue.
