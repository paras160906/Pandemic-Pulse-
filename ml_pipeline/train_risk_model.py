import os
import sys
import pickle
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sqlalchemy.orm import Session

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from backend.database.connection import engine
from backend.database.models import Country, DiseaseData, Hospital

MODEL_OUTPUT_DIR = os.path.join(PROJECT_ROOT, "backend", "ml")
MODEL_FILE_PATH = os.path.join(MODEL_OUTPUT_DIR, "risk_model.pkl")

def get_latest_country_features(db_engine=engine):
    """
    Extracts features per country from DB for training and scoring the risk classification model.
    Features:
    - active_cases_per_capita
    - vaccination_pct
    - hospital_beds_per_1000
    - testing_rate_per_capita
    - case_growth_rate_7d
    - mortality_rate
    """
    with Session(db_engine) as session:
        countries = session.query(Country).all()
        feature_rows = []
        
        for c in countries:
            # Latest disease record
            latest_record = session.query(DiseaseData).filter_by(country_id=c.country_id).order_by(DiseaseData.date.desc()).first()
            if not latest_record or not c.population or c.population <= 0:
                continue
                
            pop = float(c.population)
            active_per_capita = float(latest_record.active) / pop
            vac_pct = float(latest_record.vaccination_pct)
            
            hosp = c.hospital_data
            beds_per_1000 = float(hosp.hospital_beds) if hosp else 2.5
            
            test_rate = float(latest_record.tests) / pop if latest_record.tests else 0.0
            case_growth = (float(latest_record.cases_rolling_7d) / pop) * 100000.0
            mortality = float(latest_record.mortality_rate)
            
            feature_rows.append({
                "country_id": c.country_id,
                "country_name": c.country_name,
                "active_cases_per_capita": active_per_capita,
                "vaccination_pct": vac_pct,
                "hospital_beds_per_1000": beds_per_1000,
                "testing_rate_per_capita": test_rate,
                "case_growth_rate_7d": case_growth,
                "mortality_rate": mortality
            })
            
    return pd.DataFrame(feature_rows)

def train_and_save_risk_model():
    """
    Trains a RandomForestClassifier to predict epidemic risk levels:
    Low, Medium, High, Critical
    """
    os.makedirs(MODEL_OUTPUT_DIR, exist_ok=True)
    df = get_latest_country_features()
    
    if df.empty:
        print("[ML RISK WARN] No data found in DB. Creating baseline risk model with synthetic training set...")
        # Synthetic bootstrapping for cold-start training
        np.random.seed(42)
        n_samples = 500
        df = pd.DataFrame({
            "active_cases_per_capita": np.random.uniform(0.0, 0.05, n_samples),
            "vaccination_pct": np.random.uniform(0.0, 95.0, n_samples),
            "hospital_beds_per_1000": np.random.uniform(0.5, 10.0, n_samples),
            "testing_rate_per_capita": np.random.uniform(0.0, 2.0, n_samples),
            "case_growth_rate_7d": np.random.uniform(0.0, 100.0, n_samples),
            "mortality_rate": np.random.uniform(0.1, 5.0, n_samples)
        })

    # Heuristic score for ground-truth labeling rule
    # Higher active cases & growth rate increases risk; high vaccination & beds decreases risk
    risk_score = (
        (df['active_cases_per_capita'] * 1000) * 0.35 +
        (df['case_growth_rate_7d'] / 10.0) * 0.35 +
        (df['mortality_rate']) * 0.15 -
        (df['vaccination_pct'] / 20.0) * 0.1 -
        (df['hospital_beds_per_1000']) * 0.05
    )
    
    def assign_label(score):
        if score < 1.0:
            return "Low"
        elif score < 3.0:
            return "Medium"
        elif score < 6.0:
            return "High"
        else:
            return "Critical"

    labels = risk_score.apply(assign_label)
    
    feature_cols = [
        "active_cases_per_capita",
        "vaccination_pct",
        "hospital_beds_per_1000",
        "testing_rate_per_capita",
        "case_growth_rate_7d",
        "mortality_rate"
    ]
    
    X = df[feature_cols].fillna(0.0)
    y = labels
    
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    
    rf = RandomForestClassifier(n_estimators=100, random_state=42)
    rf.fit(X_scaled, y)
    
    artifact = {
        "model": rf,
        "scaler": scaler,
        "feature_names": feature_cols,
        "classes": list(rf.classes_)
    }
    
    with open(MODEL_FILE_PATH, "wb") as f:
        pickle.dump(artifact, f)
        
    print(f"[ML RISK] RandomForest risk model trained and saved to {MODEL_FILE_PATH}")
    print(f"[ML RISK] Classes: {rf.classes_}")

if __name__ == "__main__":
    train_and_save_risk_model()
