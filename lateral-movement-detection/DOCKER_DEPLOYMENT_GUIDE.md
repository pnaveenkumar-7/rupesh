# 🚀 COMPLETE GUIDE: BUILD, EXPORT & OFFLINE DEPLOYMENT
## Lateral Movement Threat Detection System
**Target Archive File:** `lateralmovement_detection.tar`

This guide explains how to package the entire project into a single **offline `.tar` archive file** on your current machine, transfer it to **any other system** (Windows, Linux, macOS) via USB drive or network share, and deploy it **without needing Python, Node.js, Git, or an Internet connection** on the target computer.

---

## 📌 Architecture Overview

```mermaid
flowchart LR
    subgraph MachineA ["YOUR DEVELOPMENT MACHINE"]
        Code[Source Code & Dockerfiles] --> Build[Docker Build]
        Build --> Img1["aegis-backend:latest"]
        Build --> Img2["aegis-frontend:latest"]
        Img1 & Img2 --> Save["docker save"]
        Save ==> Tar["📦 lateralmovement_detection.tar"]
    end

    Tar -. Transfer via USB / Pen Drive .-> TarDest

    subgraph MachineB ["TARGET CLIENT / VIVA MACHINE"]
        TarDest["📦 lateralmovement_detection.tar"] --> Load["docker load"]
        Load --> ReadyImg1["aegis-backend:latest"]
        Load --> ReadyImg2["aegis-frontend:latest"]
        ReadyImg1 & ReadyImg2 --> Run["docker compose up -d"]
        Run --> App["🌐 http://localhost:5173"]
    end
```

---

## 🛠️ PART 1: ON YOUR CURRENT COMPUTER (CREATE THE `.TAR`)

### Pre-requisite:
Make sure **Docker Desktop** is running (green whale icon in the taskbar).

---

### Step 1.1: Open PowerShell as Administrator
Navigate to the root directory of the project:
```powershell
cd c:\Users\navee\OneDrive\Desktop\projects\rupesh\lateral-movement-detection
```

---

### Step 1.2: Build the Docker Images
Run Docker Compose to build both the Backend and Frontend images with the correct tags:
```powershell
docker compose build
```

*This compiles the React 18 production assets into Nginx (`aegis-frontend:latest`) and builds the FastAPI + Scikit-Learn Python 3.12 ML environment (`aegis-backend:latest`).*

---

### Step 1.3: Export Both Images into `lateralmovement_detection.tar`
Run `docker save` combining both images into a single `.tar` archive:
```powershell
docker save -o lateralmovement_detection.tar aegis-backend:latest aegis-frontend:latest
```

*(This will generate a file named `lateralmovement_detection.tar` in your current folder. It is typically ~500MB - 900MB and contains the complete operating system, Python libraries, ML models, Node build, and Nginx server).*

---

### Step 1.4: Files to Copy to Your USB / Pen Drive
You only need to copy **TWO files** to your target computer:
1. `lateralmovement_detection.tar` (The exported images)
2. `docker-compose.yml` (The orchestration manifest)
*(Optional helper: `deploy_offline.bat`)*

---

## 💻 PART 2: ON THE TARGET COMPUTER (DEPLOYMENT)

### Pre-requisite on Target System:
* Install and open **Docker Desktop** (or Docker Engine on Linux). No Python, Node.js, or code repository is required.

---

### Step 2.1: Copy Files to Target Machine
Create a folder on the target computer (e.g., `C:\lateral-defense\` or `~/lateral-defense/`) and paste:
* `lateralmovement_detection.tar`
* `docker-compose.yml`

---

### Step 2.2: Load the Docker Images from `.tar`
Open Terminal / PowerShell in that folder and run:
```powershell
docker load -i lateralmovement_detection.tar
```

**Expected Terminal Output:**
```text
Loaded image: aegis-backend:latest
Loaded image: aegis-frontend:latest
```

---

### Step 2.3: Launch the Containers
Run Docker Compose in detached mode:
```powershell
docker compose up -d
```

Docker will immediately start both containers using the pre-loaded images without downloading anything from the Internet.

---

### Step 2.4: Verify Running Containers
Check that both containers are running healthy:
```powershell
docker ps
```

You should see:
| CONTAINER ID | IMAGE | COMMAND | PORTS | NAMES |
|---|---|---|---|---|
| `xxxxxx` | `aegis-frontend:latest` | `nginx -g 'daemon off;'` | `0.0.0.0:5173->80/tcp` | `aegis_frontend` |
| `yyyyyy` | `aegis-backend:latest` | `uvicorn app.main:app` | `0.0.0.0:8080->8080/tcp, 0.0.0.0:4455->4455/tcp` | `aegis_backend` |

---

## 🌐 PART 3: ACCESSING THE SYSTEM

Open any browser on the target machine:
* **Cyberpunk Command Center:** [http://localhost:5173](http://localhost:5173)
* **Backend API & Swagger Documentation:** [http://localhost:8080/docs](http://localhost:8080/docs)
* **Honeypot Active Trap:** Port `4455` (Emulated SMB Deception Port)

---

## 🛑 PART 4: HOW TO STOP OR REMOVE ON TARGET MACHINE

To stop the containers:
```powershell
docker compose down
```

To stop and remove all container volumes:
```powershell
docker compose down -v
```

---

## ⚡ ALTERNATIVE: RUN WITHOUT DOCKER COMPOSE
If the target computer does not have `docker compose` or you only want to use standard `docker run`:

1. Create bridge network:
   ```powershell
   docker network create aegis_net
   ```
2. Run backend:
   ```powershell
   docker run -d --name aegis_backend --network aegis_net -p 8080:8080 -p 4455:4455 aegis-backend:latest
   ```
3. Run frontend:
   ```powershell
   docker run -d --name aegis_frontend --network aegis_net -p 5173:80 aegis-frontend:latest
   ```
