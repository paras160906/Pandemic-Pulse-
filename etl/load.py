import os
import sys
import pandas as pd
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

# Add project root to sys.path to allow backend imports
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from backend.database.connection import engine, Base
from backend.database.models import Country, DiseaseData, Hospital
from etl.transform_spark import COUNTRY_COORDS

PROCESSED_DIR = os.path.join(PROJECT_ROOT, "datasets", "processed")
COUNTRIES_PARQUET = os.path.join(PROCESSED_DIR, "countries.parquet")
DISEASE_PARQUET = os.path.join(PROCESSED_DIR, "disease_data.parquet")

def load_data_to_db(db_engine=engine):
    """
    Reads processed Parquet datasets and loads them into PostgreSQL (or fallback DB).
    """
    print("[LOAD] Ensuring database tables are created...")
    Base.metadata.create_all(bind=db_engine)
    
    if not os.path.exists(COUNTRIES_PARQUET) or not os.path.exists(DISEASE_PARQUET):
        raise FileNotFoundError(f"Processed parquet files not found in {PROCESSED_DIR}. Run transform_spark.py first.")
        
    print(f"[LOAD] Reading {COUNTRIES_PARQUET}...")
    countries_df = pd.read_parquet(COUNTRIES_PARQUET)
    
    print(f"[LOAD] Reading {DISEASE_PARQUET}...")
    disease_df = pd.read_parquet(DISEASE_PARQUET)
    
    with Session(db_engine) as session:
        print("[LOAD] Ingestion Step 1: Loading Countries & Hospital metadata...")
        country_name_to_id = {}
        
        for idx, row in countries_df.iterrows():
            c_name = row['country_name']
            coord_info = COUNTRY_COORDS.get(c_name, {"lat": 0.0, "lng": 0.0, "region": row.get('continent', 'Global')})
            
            existing = session.query(Country).filter_by(country_name=c_name).first()
            if not existing:
                country_obj = Country(
                    country_name=c_name,
                    population=int(row['population']) if pd.notnull(row['population']) else 0,
                    gdp=float(row['gdp']) if pd.notnull(row['gdp']) else 0.0,
                    latitude=coord_info['lat'],
                    longitude=coord_info['lng'],
                    region=coord_info['region']
                )
                session.add(country_obj)
                session.flush()
                c_id = country_obj.country_id
            else:
                existing.population = int(row['population']) if pd.notnull(row['population']) else existing.population
                existing.gdp = float(row['gdp']) if pd.notnull(row['gdp']) else existing.gdp
                c_id = existing.country_id
                
            country_name_to_id[c_name] = c_id
            
            # Initial hospital metrics
            h_beds = float(row.get('hospital_beds', 2.5)) if pd.notnull(row.get('hospital_beds')) and row.get('hospital_beds', 0) > 0 else 2.5
            existing_hosp = session.query(Hospital).filter_by(country_id=c_id).first()
            if not existing_hosp:
                hosp = Hospital(
                    country_id=c_id,
                    hospital_beds=h_beds,
                    icu_beds=round(h_beds * 0.12, 2),
                    doctors_per_1000=round(h_beds * 0.85, 2),
                    healthcare_index=min(100.0, round(50.0 + h_beds * 6.5, 2))
                )
                session.add(hosp)

        session.commit()
        print(f"[LOAD] Loaded {len(country_name_to_id)} countries and hospital capacity records.")

        print("[LOAD] Ingestion Step 2: Loading Disease Data timeseries...")
        # Map country_name to country_id in disease_df
        disease_df['country_id'] = disease_df['country_name'].map(country_name_to_id)
        disease_df = disease_df.dropna(subset=['country_id'])
        disease_df['country_id'] = disease_df['country_id'].astype(int)

        # Clear existing disease records to prevent duplication during reload
        session.query(DiseaseData).delete()
        session.commit()

        # Prepare list of dicts for bulk insert
        records_to_insert = []
        for idx, row in disease_df.iterrows():
            records_to_insert.append({
                "country_id": int(row['country_id']),
                "date": pd.to_datetime(row['date']).date(),
                "confirmed": int(row['confirmed']) if pd.notnull(row['confirmed']) else 0,
                "recovered": int(row['recovered']) if pd.notnull(row['recovered']) else 0,
                "deaths": int(row['deaths']) if pd.notnull(row['deaths']) else 0,
                "active": int(row['active']) if pd.notnull(row['active']) else 0,
                "tests": int(row['tests']) if pd.notnull(row['tests']) else 0,
                "vaccinated": int(row['vaccinated']) if pd.notnull(row['vaccinated']) else 0,
                "boosters": int(row['boosters']) if pd.notnull(row['boosters']) else 0,
                "daily_new_cases": int(row['daily_new_cases']) if pd.notnull(row['daily_new_cases']) else 0,
                "daily_new_deaths": int(row['daily_new_deaths']) if pd.notnull(row['daily_new_deaths']) else 0,
                "cases_rolling_7d": float(row['cases_rolling_7d']) if pd.notnull(row['cases_rolling_7d']) else 0.0,
                "deaths_rolling_7d": float(row['deaths_rolling_7d']) if pd.notnull(row['deaths_rolling_7d']) else 0.0,
                "mortality_rate": float(row['mortality_rate']) if pd.notnull(row['mortality_rate']) else 0.0,
                "recovery_rate": float(row['recovery_rate']) if pd.notnull(row['recovery_rate']) else 0.0,
                "vaccination_pct": float(row['vaccination_pct']) if pd.notnull(row['vaccination_pct']) else 0.0,
            })
            
            if len(records_to_insert) >= 10000:
                session.bulk_insert_mappings(DiseaseData, records_to_insert)
                session.commit()
                records_to_insert = []
                print(f"[LOAD] Batch inserted 10,000 disease records...", end="\r")
                
        if records_to_insert:
            session.bulk_insert_mappings(DiseaseData, records_to_insert)
            session.commit()

        print(f"\n[LOAD] Success! Ingested total disease records into database.")

if __name__ == "__main__":
    load_data_to_db()
