import os
import pickle
import pandas as pd
import numpy as np

MODEL_PATH = os.path.join(os.path.dirname(__file__), "risk_model.pkl")

class RiskModelService:
    def __init__(self, model_path=MODEL_PATH):
        self.model_path = model_path
        self.model = None
        self.scaler = None
        self.feature_names = []
        self._load_model()
        
    def _load_model(self):
        if os.path.exists(self.model_path):
            try:
                with open(self.model_path, "rb") as f:
                    artifact = pickle.load(f)
                    self.model = artifact.get("model")
                    self.scaler = artifact.get("scaler")
                    self.feature_names = artifact.get("feature_names", [])
                print(f"[ML SERVICE] Loaded risk model from {self.model_path}")
            except Exception as e:
                print(f"[ML SERVICE ERROR] Could not load risk model: {e}")
                
    def predict_risk(self, country_features: dict) -> dict:
        """
        Input dictionary:
        {
          "active_cases_per_capita": float,
          "vaccination_pct": float,
          "hospital_beds_per_1000": float,
          "testing_rate_per_capita": float,
          "case_growth_rate_7d": float,
          "mortality_rate": float
        }
        Returns: {"risk_score": label, "confidence": score, "factors": dict}
        """
        if self.model is None or self.scaler is None:
            self._load_model()
            
        if self.model is None:
            # Rule-based fallback calculation
            active = country_features.get("active_cases_per_capita", 0.0)
            growth = country_features.get("case_growth_rate_7d", 0.0)
            score = (active * 1000) + (growth / 5.0)
            if score < 1.0:
                label = "Low"
            elif score < 3.0:
                label = "Medium"
            elif score < 6.0:
                label = "High"
            else:
                label = "Critical"
            return {"risk_score": label, "confidence": 85.0, "source": "heuristic_fallback"}
            
        df = pd.DataFrame([country_features])[self.feature_names].fillna(0.0)
        scaled_features = self.scaler.transform(df)
        
        prediction = self.model.predict(scaled_features)[0]
        probabilities = self.model.predict_proba(scaled_features)[0]
        confidence = float(np.max(probabilities) * 100.0)
        
        return {
            "risk_score": prediction,
            "confidence": round(confidence, 1),
            "source": "random_forest_model"
        }

    def predict_risk_batch(self, features_list: list[dict]) -> list[dict]:
        """Vectorized batch prediction for multiple countries."""
        if not features_list:
            return []
        if self.model is None or self.scaler is None:
            self._load_model()

        if self.model is None:
            return [self.predict_risk(f) for f in features_list]

        df = pd.DataFrame(features_list)
        for col in self.feature_names:
            if col not in df.columns:
                df[col] = 0.0
        df = df[self.feature_names].fillna(0.0)

        scaled_features = self.scaler.transform(df)
        predictions = self.model.predict(scaled_features)
        probs = self.model.predict_proba(scaled_features)

        results = []
        for i in range(len(features_list)):
            conf = float(np.max(probs[i]) * 100.0)
            results.append({
                "risk_score": str(predictions[i]),
                "confidence": round(conf, 1),
                "source": "random_forest_model"
            })
        return results

risk_service = RiskModelService()

