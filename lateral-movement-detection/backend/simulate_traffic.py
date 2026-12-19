import os
import time
import random
import requests
import pandas as pd

API_URL = os.getenv("API_URL", "http://localhost:8080/api/predict")
CSV_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "ml_pipeline", "data", "held_out_test.csv")

def run_simulation(interval=2.5):
    print("=" * 60)
    print("      LIVE NETWORK TRAFFIC TELEMETRY SIMULATOR")
    print(f" Target Endpoint: {API_URL}")
    print(f" Reading dataset: {CSV_PATH}")
    print(f" Transmission Frequency: Every {interval} seconds")
    print(" Press Ctrl+C to terminate the simulator stream.")
    print("=" * 60)

    if not os.path.exists(CSV_PATH):
        print(f"[!] Error: Test dataset {CSV_PATH} not found. Please train models first.")
        return

    df = pd.read_csv(CSV_PATH)
    print(f"[+] Loaded {len(df)} held-out traffic records.")

    sent_count = 0
    try:
        while True:
            # Pick a sample record randomly or sequentially
            row = df.sample(n=1).iloc[0]
            
            payload = {
                "src_ip": str(row["src_ip"]),
                "dst_ip": str(row["dst_ip"]),
                "proto": str(row["proto"]),
                "service": str(row["service"]),
                "state": str(row["state"]),
                "duration": float(row["duration"]),
                "src_bytes": int(row["src_bytes"]),
                "dst_bytes": int(row["dst_bytes"]),
                "src_pkts": int(row["src_pkts"]),
                "dst_pkts": int(row["dst_pkts"])
            }

            try:
                res = requests.post(API_URL, json=payload, timeout=5)
                if res.status_code == 200:
                    data = res.json()
                    pred = data["prediction"]
                    risk = data["risk_level"]
                    cluster = data["cluster_id"]
                    
                    # Formatted logging
                    prefix = "[NORMAL]    "
                    if risk == "High Risk":
                        prefix = "[LATERAL-HIT]"
                    elif risk == "Medium Risk":
                        prefix = "[SUSPICIOUS] "

                    print(f"{prefix} Sent: {payload['src_ip']} -> {payload['dst_ip']} ({payload['proto'].upper()}/{payload['service'].upper()}) | Pred: {pred} ({risk}) | Cluster: {cluster}")
                    sent_count += 1
                else:
                    print(f"[!] Server returned status {res.status_code}: {res.text}")
            except requests.exceptions.ConnectionError:
                print(f"[!] Connection refused. Ensure FastAPI backend is running on {API_URL}")
            except Exception as e:
                print(f"[!] Simulation send error: {e}")

            time.sleep(interval)
            
    except KeyboardInterrupt:
        print(f"\n[+] Simulator halted. Total records streamed: {sent_count}")

if __name__ == "__main__":
    run_simulation(interval=2.0)
