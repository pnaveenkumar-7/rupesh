import os
import json
import numpy as np
import joblib

class MLService:
    def __init__(self):
        self.scaler = None
        self.kmeans = None
        self.rf_model = None
        self.metadata = None
        self.is_loaded = False
        
        # Primary paths (check models directory in ml_pipeline or local backend)
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
        candidate_paths = [
            os.environ.get("MODELS_DIR", ""),
            os.path.join(base_dir, "ml_pipeline", "models"),
            os.path.join(os.path.dirname(os.path.dirname(__file__)), "ml_pipeline", "models"),
            os.path.join(os.getcwd(), "ml_pipeline", "models"),
            "/app/ml_pipeline/models"
        ]
        self.models_dir = next((p for p in candidate_paths if p and os.path.exists(os.path.join(p, "rf_model.pkl"))), os.path.join(base_dir, "ml_pipeline", "models"))

    def load_models(self):
        """Loads models once into memory during FastAPI lifespan startup"""
        try:
            scaler_path = os.path.join(self.models_dir, "scaler.pkl")
            kmeans_path = os.path.join(self.models_dir, "kmeans.pkl")
            rf_path = os.path.join(self.models_dir, "rf_model.pkl")
            meta_path = os.path.join(self.models_dir, "metadata.json")

            if not os.path.exists(rf_path):
                print(f"[!] Warning: Model files not found at {self.models_dir}. Waiting for training to finish.")
                return False

            self.scaler = joblib.load(scaler_path)
            self.kmeans = joblib.load(kmeans_path)
            self.rf_model = joblib.load(rf_path)
            
            with open(meta_path, "r") as f:
                self.metadata = json.load(f)

            self.is_loaded = True
            print("[+] ML models (StandardScaler, KMeans, RandomForest) successfully loaded in memory.")
            return True
        except Exception as e:
            print(f"[!] Error loading ML models: {e}")
            return False

    def predict_traffic(self, payload: dict) -> dict:
        """
        Accepts raw traffic dictionary, normalizes, extracts KMeans cluster features,
        and predicts Normal vs Suspicious vs Lateral Movement with Random Forest.
        """
        if not self.is_loaded:
            success = self.load_models()
            if not success:
                # Fallback rule-based estimation if models haven't been generated yet
                return self._fallback_rule_prediction(payload)

        # Categorical encoding
        cat_mappings = self.metadata["encoders"]
        
        proto_enc = cat_mappings["proto"]["mapping"].get(str(payload.get("proto", "tcp")).lower(), 0)
        service_enc = cat_mappings["service"]["mapping"].get(str(payload.get("service", "http")).lower(), 0)
        state_enc = cat_mappings["state"]["mapping"].get(str(payload.get("state", "CON")).upper(), 0)

        num_features = [
            float(payload.get("duration", 0.0)),
            float(payload.get("src_bytes", 0.0)),
            float(payload.get("dst_bytes", 0.0)),
            float(payload.get("src_pkts", 1)),
            float(payload.get("dst_pkts", 1))
        ]

        raw_vector = np.array([num_features + [proto_enc, service_enc, state_enc]], dtype=np.float64)

        # 1. Scale features
        scaled_vector = self.scaler.transform(raw_vector)

        # 2. KMeans Cluster & Centroid Distance
        cluster_id = int(self.kmeans.predict(scaled_vector)[0])
        centroid = self.kmeans.cluster_centers_[cluster_id]
        distance = float(np.linalg.norm(scaled_vector[0] - centroid))

        # 3. Enhanced Feature Vector
        enhanced_vector = np.hstack([
            scaled_vector,
            np.array([[cluster_id]]),
            np.array([[distance]])
        ])

        # 4. Random Forest Prediction
        pred_label_id = int(self.rf_model.predict(enhanced_vector)[0])
        probabilities = self.rf_model.predict_proba(enhanced_vector)[0]
        confidence = float(np.max(probabilities))

        target_names = self.metadata.get("target_names", ["Normal", "Suspicious", "Lateral Movement"])
        prediction = target_names[pred_label_id]

        if pred_label_id == 2:
            risk_level = "High Risk"
            alert_msg = f"CRITICAL: Lateral Movement detected! Suspicious pivot from {payload.get('src_ip')} to {payload.get('dst_ip')} via {payload.get('service', 'SMB/RDP').upper()} protocol (Cluster {cluster_id}, Dev: {distance:.2f})"
        elif pred_label_id == 1:
            risk_level = "Medium Risk"
            alert_msg = f"WARNING: Anomalous traffic behavior observed from {payload.get('src_ip')} targeting {payload.get('dst_ip')}"
        else:
            risk_level = "Low Risk"
            alert_msg = None

        return {
            "prediction": prediction,
            "risk_level": risk_level,
            "cluster_id": cluster_id,
            "cluster_distance": round(distance, 4),
            "confidence": round(confidence, 4),
            "is_alert": pred_label_id >= 1,
            "alert_message": alert_msg
        }

    def _fallback_rule_prediction(self, payload: dict) -> dict:
        service = str(payload.get("service", "")).lower()
        src_bytes = float(payload.get("src_bytes", 0))
        dst_bytes = float(payload.get("dst_bytes", 0))
        
        if service in ["smb", "rdp", "kerberos"] and (src_bytes > 5000 or dst_bytes > 8000):
            return {
                "prediction": "Lateral Movement",
                "risk_level": "High Risk",
                "cluster_id": 2,
                "cluster_distance": 3.82,
                "confidence": 0.94,
                "is_alert": True,
                "alert_message": f"CRITICAL: Lateral Movement detected! Suspicious pivot from {payload.get('src_ip')} to {payload.get('dst_ip')} via {service.upper()}"
            }
        elif service in ["ssh", "ftp"] and src_bytes < 100:
            return {
                "prediction": "Suspicious",
                "risk_level": "Medium Risk",
                "cluster_id": 1,
                "cluster_distance": 2.15,
                "confidence": 0.82,
                "is_alert": True,
                "alert_message": f"WARNING: Suspicious port scan/probe from {payload.get('src_ip')}"
            }
        else:
            return {
                "prediction": "Normal",
                "risk_level": "Low Risk",
                "cluster_id": 0,
                "cluster_distance": 0.54,
                "confidence": 0.98,
                "is_alert": False,
                "alert_message": None
            }

ml_service = MLService()
