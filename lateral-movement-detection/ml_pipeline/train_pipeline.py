import os
import json
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.cluster import KMeans
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score
import joblib

# Set random seed for reproducibility
np.random.seed(42)

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
MODELS_DIR = os.path.join(os.path.dirname(__file__), "models")
os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(MODELS_DIR, exist_ok=True)

def generate_network_dataset(num_samples=25000):
    """
    Generates a realistic flow-based dataset reflecting UNSW-NB15 / CIC-IDS2017
    distribution with specific Lateral Movement attack patterns (SMB/RDP/SSH pivoting,
    credential harvesting, and internal subnet scanning).
    """
    print(f"[*] Generating {num_samples} flow-based network traffic records...")
    
    # Internal subnet ranges for realistic enterprise telemetry
    internal_subnets = ["192.168.1.", "192.168.2.", "10.0.1.", "10.0.2."]
    external_ips = [
        "142.250.190.46", "151.101.65.140", "13.107.42.14", 
        "104.244.42.1", "172.217.16.206", "52.84.12.33"
    ]
    compromised_jump_host = "192.168.1.105"
    domain_controllers = ["192.168.1.5", "10.0.1.10"]
    file_servers = ["192.168.1.20", "10.0.2.15"]
    
    protocols = ["tcp", "udp", "icmp"]
    services = ["http", "https", "dns", "ssh", "smb", "rdp", "ftp", "kerberos"]
    states = ["FIN", "CON", "INT", "REQ", "RST"]
    
    # Labels: 0 = Normal, 1 = Suspicious, 2 = Lateral Movement
    # We generate approx 70% Normal, 18% Suspicious, 12% Lateral Movement
    n_normal = int(num_samples * 0.70)
    n_suspicious = int(num_samples * 0.18)
    n_lateral = num_samples - n_normal - n_suspicious
    
    records = []
    
    # --- 1. NORMAL TRAFFIC ---
    for _ in range(n_normal):
        src_subnet = np.random.choice(internal_subnets)
        src_ip = f"{src_subnet}{np.random.randint(10, 250)}"
        
        # 60% external browsing, 40% normal internal traffic
        if np.random.rand() < 0.60:
            dst_ip = np.random.choice(external_ips)
            service = np.random.choice(["http", "https", "dns"])
            proto = "udp" if service == "dns" else "tcp"
        else:
            dst_subnet = np.random.choice(internal_subnets)
            dst_ip = f"{dst_subnet}{np.random.randint(10, 250)}"
            service = np.random.choice(["http", "smb", "dns", "ssh"])
            proto = "udp" if service == "dns" else "tcp"
            
        duration = float(np.random.exponential(scale=1.5))
        src_pkts = int(np.random.gamma(shape=3.0, scale=4.0)) + 1
        dst_pkts = int(np.random.gamma(shape=4.0, scale=6.0)) + 1
        src_bytes = int(src_pkts * np.random.uniform(60, 500))
        dst_bytes = int(dst_pkts * np.random.uniform(80, 1200))
        state = np.random.choice(["CON", "FIN"], p=[0.75, 0.25])
        
        records.append({
            "src_ip": src_ip,
            "dst_ip": dst_ip,
            "proto": proto,
            "service": service,
            "state": state,
            "duration": round(duration, 4),
            "src_bytes": src_bytes,
            "dst_bytes": dst_bytes,
            "src_pkts": src_pkts,
            "dst_pkts": dst_pkts,
            "label": "Normal",
            "label_id": 0
        })

    # --- 2. SUSPICIOUS TRAFFIC (Port scans, high-frequency probes, malformed states) ---
    for _ in range(n_suspicious):
        src_subnet = np.random.choice(internal_subnets)
        src_ip = f"{src_subnet}{np.random.randint(10, 250)}"
        dst_subnet = np.random.choice(internal_subnets)
        dst_ip = f"{dst_subnet}{np.random.randint(10, 250)}"
        
        service = np.random.choice(["ssh", "rdp", "smb", "http", "ftp"])
        proto = "tcp"
        state = np.random.choice(["REQ", "RST", "INT"], p=[0.5, 0.3, 0.2])
        duration = float(np.random.uniform(0.01, 0.5)) # Fast scan
        src_pkts = int(np.random.randint(1, 5))
        dst_pkts = int(np.random.randint(0, 2))
        src_bytes = int(src_pkts * np.random.randint(40, 80))
        dst_bytes = int(dst_pkts * np.random.randint(0, 60))
        
        records.append({
            "src_ip": src_ip,
            "dst_ip": dst_ip,
            "proto": proto,
            "service": service,
            "state": state,
            "duration": round(duration, 4),
            "src_bytes": src_bytes,
            "dst_bytes": dst_bytes,
            "src_pkts": src_pkts,
            "dst_pkts": dst_pkts,
            "label": "Suspicious",
            "label_id": 1
        })

    # --- 3. LATERAL MOVEMENT TRAFFIC ---
    # Pivoting via SMB (445), RDP (3389), Kerberos Pass-the-Hash / PsExec execution
    for _ in range(n_lateral):
        # Originates from compromised host or rogue pivot
        src_ip = np.random.choice([compromised_jump_host, f"192.168.1.{np.random.randint(100, 110)}"])
        dst_ip = np.random.choice(domain_controllers + file_servers + [f"10.0.1.{np.random.randint(20, 50)}"])
        
        service = np.random.choice(["smb", "rdp", "kerberos", "ssh"], p=[0.45, 0.30, 0.15, 0.10])
        proto = "tcp"
        state = np.random.choice(["CON", "FIN", "REQ"], p=[0.6, 0.3, 0.1])
        
        # Heavy payload transfer or persistent remote interactive shell
        duration = float(np.random.uniform(3.0, 45.0))
        src_pkts = int(np.random.randint(40, 300))
        dst_pkts = int(np.random.randint(50, 450))
        src_bytes = int(src_pkts * np.random.randint(250, 1400) + np.random.randint(5000, 35000))
        dst_bytes = int(dst_pkts * np.random.randint(300, 1500) + np.random.randint(8000, 50000))
        
        records.append({
            "src_ip": src_ip,
            "dst_ip": dst_ip,
            "proto": proto,
            "service": service,
            "state": state,
            "duration": round(duration, 4),
            "src_bytes": src_bytes,
            "dst_bytes": dst_bytes,
            "src_pkts": src_pkts,
            "dst_pkts": dst_pkts,
            "label": "Lateral Movement",
            "label_id": 2
        })

    df = pd.DataFrame(records)
    # Shuffle
    df = df.sample(frac=1, random_state=42).reset_index(drop=True)
    return df

def train_and_export():
    df = generate_network_dataset(num_samples=30000)
    
    # Save full dataset
    raw_path = os.path.join(DATA_DIR, "network_traffic_subset.csv")
    df.to_csv(raw_path, index=False)
    print(f"[+] Saved raw training dataset to {raw_path} ({len(df)} rows)")
    
    # Save a held-out test CSV (500 rows) for live simulation & upload testing
    test_sim = df.sample(n=600, random_state=99).copy()
    test_sim_path = os.path.join(DATA_DIR, "held_out_test.csv")
    test_sim.to_csv(test_sim_path, index=False)
    print(f"[+] Saved held-out test CSV for simulator: {test_sim_path}")

    # Feature lists
    cat_cols = ["proto", "service", "state"]
    num_cols = ["duration", "src_bytes", "dst_bytes", "src_pkts", "dst_pkts"]
    
    # Encode categorical features
    encoders = {}
    for col in cat_cols:
        le = LabelEncoder()
        df[f"{col}_enc"] = le.fit_transform(df[col])
        encoders[col] = {
            "classes": [str(c) for c in le.classes_],
            "mapping": {str(cls_): int(idx) for idx, cls_ in enumerate(le.classes_)}
        }
    
    encoded_feature_names = num_cols + [f"{col}_enc" for col in cat_cols]
    X_raw = df[encoded_feature_names].values
    y = df["label_id"].values
    
    # Scale features
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X_raw)
    
    # --- PHASE 2 STEP A: K-MEANS CLUSTERING ---
    print("\n[*] Training K-Means Clustering (n_clusters=3)...")
    kmeans = KMeans(n_clusters=3, random_state=42, n_init=10)
    cluster_labels = kmeans.fit_predict(X_scaled)
    
    # Calculate distance to cluster centroids as an anomaly/lateral movement indicator
    centroids = kmeans.cluster_centers_
    distances = np.linalg.norm(X_scaled - centroids[cluster_labels], axis=1)
    
    # Enhanced feature matrix
    X_enhanced = np.hstack([
        X_scaled,
        cluster_labels.reshape(-1, 1),
        distances.reshape(-1, 1)
    ])
    
    # Train / Test split
    X_train, X_test, y_train, y_test = train_test_split(
        X_enhanced, y, test_size=0.2, random_state=42, stratify=y
    )
    
    # --- PHASE 2 STEP B: RANDOM FOREST CLASSIFIER ---
    print("[*] Training Random Forest Classifier on enhanced features...")
    rf_model = RandomForestClassifier(
        n_estimators=100,
        max_depth=16,
        random_state=42,
        n_jobs=-1
    )
    rf_model.fit(X_train, y_train)
    
    # --- EVALUATION ---
    y_pred = rf_model.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    target_names = ["Normal", "Suspicious", "Lateral Movement"]
    
    print("\n" + "=" * 50)
    print("      HYBRID ML PIPELINE EVALUATION REPORT")
    print("=" * 50)
    print(f"Overall Accuracy: {acc * 100:.2f}%\n")
    print(classification_report(y_test, y_pred, target_names=target_names))
    print("Confusion Matrix:")
    print(confusion_matrix(y_test, y_pred))
    print("=" * 50)
    
    # Save fitted objects
    joblib.dump(scaler, os.path.join(MODELS_DIR, "scaler.pkl"))
    joblib.dump(kmeans, os.path.join(MODELS_DIR, "kmeans.pkl"))
    joblib.dump(rf_model, os.path.join(MODELS_DIR, "rf_model.pkl"))
    
    metadata = {
        "num_cols": num_cols,
        "cat_cols": cat_cols,
        "encoders": encoders,
        "target_names": target_names,
        "accuracy": float(acc),
        "cluster_centers": centroids.tolist()
    }
    with open(os.path.join(MODELS_DIR, "metadata.json"), "w") as f:
        json.dump(metadata, f, indent=2)
        
    print(f"[+] All models and encoders successfully exported to {MODELS_DIR}/")

if __name__ == "__main__":
    train_and_export()
