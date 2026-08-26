import datetime
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, asc
import pandas as pd
import numpy as np

from backend.database.models import Country, DiseaseData, Hospital, Prediction
from backend.ml.risk_model_service import risk_service

class HealthService:
    @staticmethod
    def get_all_countries(db: Session):
        countries = db.query(Country).all()

        subq = db.query(
            DiseaseData.country_id,
            func.max(DiseaseData.date).label("max_date")
        ).group_by(DiseaseData.country_id).subquery()

        latest_records = db.query(DiseaseData).join(
            subq, (DiseaseData.country_id == subq.c.country_id) & (DiseaseData.date == subq.c.max_date)
        ).all()
        latest_map = {r.country_id: r for r in latest_records}

        vax_records = db.query(
            DiseaseData.country_id,
            func.max(DiseaseData.vaccination_pct).label("max_vax_pct")
        ).group_by(DiseaseData.country_id).all()
        vax_map = {r.country_id: (r.max_vax_pct or 0.0) for r in vax_records}

        result = []
        for c in countries:
            latest = latest_map.get(c.country_id)
            vax_pct = vax_map.get(c.country_id, 0.0)
            result.append({
                "country_id": c.country_id,
                "country_name": c.country_name,
                "population": c.population,
                "gdp": c.gdp,
                "latitude": c.latitude,
                "longitude": c.longitude,
                "region": c.region,
                "latest_confirmed": latest.confirmed if latest else 0,
                "latest_deaths": latest.deaths if latest else 0,
                "latest_vaccination_pct": round(vax_pct, 2),
            })
        return result

    @staticmethod
    def get_country_detail(db: Session, country_id: int):
        country = db.query(Country).filter_by(country_id=country_id).first()
        if not country:
            return None

        latest_disease = db.query(DiseaseData).filter_by(country_id=country_id).order_by(DiseaseData.date.desc()).first()
        hospital = db.query(Hospital).filter_by(country_id=country_id).first()

        vax_record = db.query(
            func.max(DiseaseData.vaccination_pct).label("max_vax_pct"),
            func.max(DiseaseData.vaccinated).label("max_vax_count")
        ).filter_by(country_id=country_id).first()

        vax_pct = vax_record.max_vax_pct if (vax_record and vax_record.max_vax_pct) else (latest_disease.vaccination_pct if latest_disease else 0.0)
        vax_cnt = vax_record.max_vax_count if (vax_record and vax_record.max_vax_count) else (latest_disease.vaccinated if latest_disease else 0)

        # Risk score calculation
        risk_info = HealthService.get_risk_score(db, country_id)

        return {
            "country_id": country.country_id,
            "country_name": country.country_name,
            "population": country.population,
            "gdp": country.gdp,
            "latitude": country.latitude,
            "longitude": country.longitude,
            "region": country.region,
            "metrics": {
                "date": str(latest_disease.date) if latest_disease else None,
                "confirmed": latest_disease.confirmed if latest_disease else 0,
                "deaths": latest_disease.deaths if latest_disease else 0,
                "recovered": latest_disease.recovered if latest_disease else 0,
                "active": latest_disease.active if latest_disease else 0,
                "tests": latest_disease.tests if latest_disease else 0,
                "vaccinated": vax_cnt,
                "boosters": latest_disease.boosters if latest_disease else 0,
                "daily_new_cases": latest_disease.daily_new_cases if latest_disease else 0,
                "daily_new_deaths": latest_disease.daily_new_deaths if latest_disease else 0,
                "cases_rolling_7d": round(latest_disease.cases_rolling_7d, 1) if latest_disease else 0.0,
                "deaths_rolling_7d": round(latest_disease.deaths_rolling_7d, 1) if latest_disease else 0.0,
                "mortality_rate": round(latest_disease.mortality_rate, 2) if latest_disease else 0.0,
                "recovery_rate": round(latest_disease.recovery_rate, 2) if latest_disease else 0.0,
                "vaccination_pct": round(vax_pct, 2),
            },
            "hospital": {
                "hospital_beds": hospital.hospital_beds if hospital else 2.5,
                "icu_beds": hospital.icu_beds if hospital else 0.3,
                "doctors_per_1000": hospital.doctors_per_1000 if hospital else 2.1,
                "healthcare_index": hospital.healthcare_index if hospital else 65.0,
            },
            "risk_classification": risk_info
        }

    @staticmethod
    def get_global_summary(db: Session):
        countries = db.query(Country).all()
        if not countries:
            return {
                "total_cases": 0, "total_deaths": 0, "total_recovered": 0, "total_vaccinated": 0,
                "total_population": 0, "global_mortality_rate": 0.0, "global_vaccination_pct": 0.0,
                "risk_distribution": {"Low": 0, "Medium": 0, "High": 0, "Critical": 0}, "countries": []
            }

        # Subquery to get latest date per country
        subq = db.query(
            DiseaseData.country_id,
            func.max(DiseaseData.date).label("max_date")
        ).group_by(DiseaseData.country_id).subquery()

        # Join to fetch all latest records in a single query
        latest_records = db.query(DiseaseData).join(
            subq, (DiseaseData.country_id == subq.c.country_id) & (DiseaseData.date == subq.c.max_date)
        ).all()

        latest_map = {r.country_id: r for r in latest_records}

        # Subquery for max cumulative vaccination per country
        vax_records = db.query(
            DiseaseData.country_id,
            func.max(DiseaseData.vaccination_pct).label("max_vax_pct"),
            func.max(DiseaseData.vaccinated).label("max_vax_count")
        ).group_by(DiseaseData.country_id).all()

        vax_map = {r.country_id: r for r in vax_records}

        # Query all hospital records in 1 query
        hospitals = db.query(Hospital).all()
        hosp_map = {h.country_id: h for h in hospitals}

        total_cases = 0
        total_deaths = 0
        total_recovered = 0
        total_vaccinated = 0
        total_population = 0

        features_list = []
        c_list = []

        for c in countries:
            pop = float(c.population) if c.population and c.population > 0 else 1.0
            if c.population:
                total_population += c.population

            latest = latest_map.get(c.country_id)
            hosp = hosp_map.get(c.country_id)

            vax_info = vax_map.get(c.country_id)
            vax_pct = vax_info.max_vax_pct if (vax_info and vax_info.max_vax_pct) else (latest.vaccination_pct if latest else 0.0)
            vax_count = vax_info.max_vax_count if (vax_info and vax_info.max_vax_count) else (latest.vaccinated if latest else 0)

            if latest:
                total_cases += latest.confirmed
                total_deaths += latest.deaths
                total_recovered += latest.recovered

            total_vaccinated += vax_count

            f = {
                "active_cases_per_capita": (float(latest.active) / pop) if latest else 0.0,
                "vaccination_pct": float(vax_pct),
                "hospital_beds_per_1000": float(hosp.hospital_beds) if hosp else 2.5,
                "testing_rate_per_capita": (float(latest.tests) / pop) if (latest and latest.tests) else 0.0,
                "case_growth_rate_7d": ((float(latest.cases_rolling_7d) / pop) * 100000.0) if latest else 0.0,
                "mortality_rate": float(latest.mortality_rate) if latest else 0.0
            }
            features_list.append(f)
            c_list.append((c, latest, vax_pct, vax_count))

        # Vectorized batch prediction for all 237 countries
        batch_risks = risk_service.predict_risk_batch(features_list)

        risk_counts = {"Low": 0, "Medium": 0, "High": 0, "Critical": 0}
        country_summaries = []

        for i, (c, latest, vax_pct, vax_count) in enumerate(c_list):
            risk_label = batch_risks[i].get("risk_score", "Low")
            risk_counts[risk_label] = risk_counts.get(risk_label, 0) + 1
            country_summaries.append({
                "country_id": c.country_id,
                "country_name": c.country_name,
                "latitude": c.latitude,
                "longitude": c.longitude,
                "confirmed": latest.confirmed if latest else 0,
                "deaths": latest.deaths if latest else 0,
                "risk_score": risk_label,
                "vaccination_pct": round(vax_pct, 1)
            })

        global_mortality = round((total_deaths / total_cases * 100.0), 2) if total_cases > 0 else 0.0
        global_vax_pct = round((total_vaccinated / total_population * 100.0), 2) if total_population > 0 else 0.0

        return {
            "total_cases": total_cases,
            "total_deaths": total_deaths,
            "total_recovered": total_recovered,
            "total_vaccinated": total_vaccinated,
            "total_population": total_population,
            "global_mortality_rate": global_mortality,
            "global_vaccination_pct": global_vax_pct,
            "risk_distribution": risk_counts,
            "countries": country_summaries
        }

    @staticmethod
    def get_predictions(db: Session, country_id: Optional[int] = None, horizon: int = 7):
        query = db.query(Prediction)
        if country_id:
            query = query.filter_by(country_id=country_id)

        # Sort by date
        preds = query.order_by(Prediction.date.asc()).limit(horizon * 5 if not country_id else horizon).all()
        
        result = []
        for p in preds:
            c = db.query(Country).filter_by(country_id=p.country_id).first()
            result.append({
                "prediction_id": p.id,
                "country_id": p.country_id,
                "country_name": c.country_name if c else "Unknown",
                "date": str(p.date),
                "predicted_cases": p.predicted_cases,
                "predicted_deaths": p.predicted_deaths,
                "confidence": p.confidence,
                "cases_bounds": {
                    "lower": p.predicted_cases_lower,
                    "upper": p.predicted_cases_upper
                },
                "deaths_bounds": {
                    "lower": p.predicted_deaths_lower,
                    "upper": p.predicted_deaths_upper
                }
            })
        return result

    @staticmethod
    def get_risk_score(db: Session, country_id: int):
        c = db.query(Country).filter_by(country_id=country_id).first()
        if not c:
            return None

        latest = db.query(DiseaseData).filter_by(country_id=country_id).order_by(DiseaseData.date.desc()).first()
        hosp = db.query(Hospital).filter_by(country_id=country_id).first()

        if not latest or not c.population or c.population <= 0:
            return {"country_id": country_id, "country_name": c.country_name, "risk_score": "Low", "confidence": 70.0}

        pop = float(c.population)
        features = {
            "active_cases_per_capita": float(latest.active) / pop,
            "vaccination_pct": float(latest.vaccination_pct),
            "hospital_beds_per_1000": float(hosp.hospital_beds) if hosp else 2.5,
            "testing_rate_per_capita": float(latest.tests) / pop if latest.tests else 0.0,
            "case_growth_rate_7d": (float(latest.cases_rolling_7d) / pop) * 100000.0,
            "mortality_rate": float(latest.mortality_rate)
        }

        res = risk_service.predict_risk(features)
        res["country_id"] = country_id
        res["country_name"] = c.country_name
        return res

    @staticmethod
    def get_comparison(db: Session, country_ids: List[int]):
        results = []
        for c_id in country_ids:
            detail = HealthService.get_country_detail(db, c_id)
            if detail:
                results.append(detail)
        return results

    @staticmethod
    def get_timeline(db: Session, country_id: int, granularity: str = "daily"):
        records = db.query(DiseaseData).filter_by(country_id=country_id).order_by(DiseaseData.date.asc()).all()
        if not records:
            return []

        data = [{
            "date": str(r.date),
            "confirmed": r.confirmed,
            "deaths": r.deaths,
            "recovered": r.recovered,
            "active": r.active,
            "daily_new_cases": r.daily_new_cases,
            "daily_new_deaths": r.daily_new_deaths,
            "cases_rolling_7d": round(r.cases_rolling_7d, 1),
            "deaths_rolling_7d": round(r.deaths_rolling_7d, 1),
            "vaccination_pct": round(r.vaccination_pct, 2)
        } for r in records]

        if granularity == "weekly" and len(data) > 7:
            df = pd.DataFrame(data)
            df['date'] = pd.to_datetime(df['date'])
            df.set_index('date', inplace=True)
            resampled = df.resample('W').last().reset_index()
            resampled['date'] = resampled['date'].dt.strftime('%Y-%m-%d')
            return resampled.to_dict(orient='records')
        elif granularity == "monthly" and len(data) > 30:
            df = pd.DataFrame(data)
            df['date'] = pd.to_datetime(df['date'])
            df.set_index('date', inplace=True)
            resampled = df.resample('ME').last().reset_index()
            resampled['date'] = resampled['date'].dt.strftime('%Y-%m-%d')
            return resampled.to_dict(orient='records')

        return data

    @staticmethod
    def get_vaccination_data(db: Session, country_id: int):
        c = db.query(Country).filter_by(country_id=country_id).first()
        records = db.query(DiseaseData).filter_by(country_id=country_id).order_by(DiseaseData.date.asc()).all()
        
        timeline = [{
            "date": str(r.date),
            "vaccinated": r.vaccinated,
            "boosters": r.boosters,
            "vaccination_pct": round(r.vaccination_pct, 2)
        } for r in records if r.vaccinated > 0]

        latest = records[-1] if records else None

        return {
            "country_id": country_id,
            "country_name": c.country_name if c else "Unknown",
            "population": c.population if c else 0,
            "total_vaccinated": latest.vaccinated if latest else 0,
            "total_boosters": latest.boosters if latest else 0,
            "vaccination_pct": round(latest.vaccination_pct, 2) if latest else 0.0,
            "timeline": timeline
        }

    @staticmethod
    def get_hospital_capacity(db: Session, country_id: int):
        c = db.query(Country).filter_by(country_id=country_id).first()
        hosp = db.query(Hospital).filter_by(country_id=country_id).first()
        latest = db.query(DiseaseData).filter_by(country_id=country_id).order_by(DiseaseData.date.desc()).first()

        active = latest.active if latest else 0
        pop = c.population if c and c.population else 1
        active_per_100k = (active / pop) * 100000.0

        beds = hosp.hospital_beds if hosp else 2.5
        icu = hosp.icu_beds if hosp else 0.3
        
        # Estimated ICU occupancy percentage based on active cases
        estimated_icu_occupancy = min(98.5, round(25.0 + (active_per_100k * 0.45) / max(0.1, icu), 1))
        estimated_bed_occupancy = min(95.0, round(40.0 + (active_per_100k * 0.35) / max(0.1, beds), 1))

        return {
            "country_id": country_id,
            "country_name": c.country_name if c else "Unknown",
            "hospital_beds_per_1000": beds,
            "icu_beds_per_1000": icu,
            "doctors_per_1000": hosp.doctors_per_1000 if hosp else 2.1,
            "healthcare_index": hosp.healthcare_index if hosp else 65.0,
            "active_cases": active,
            "estimated_bed_occupancy_pct": estimated_bed_occupancy,
            "estimated_icu_occupancy_pct": estimated_icu_occupancy,
            "strain_level": "Critical" if estimated_icu_occupancy > 85 else ("High" if estimated_icu_occupancy > 70 else "Normal")
        }

    @staticmethod
    def simulate_live_pulse(db: Session):
        """Simulate real-time streaming telemetry updates from global health monitoring stations."""
        import random
        countries = db.query(Country).all()
        if not countries:
            return {"status": "error", "message": "No countries found"}

        selected = random.sample(countries, min(5, len(countries)))
        updated_info = []

        for c in selected:
            latest = db.query(DiseaseData).filter_by(country_id=c.country_id).order_by(DiseaseData.date.desc()).first()
            if latest:
                vax_delta = random.randint(1500, 8000)
                case_delta = random.randint(50, 400)
                latest.vaccinated += vax_delta
                latest.confirmed += case_delta
                if c.population and c.population > 0:
                    latest.vaccination_pct = min(100.0, round((latest.vaccinated / float(c.population)) * 100.0, 2))
                updated_info.append({
                    "country_name": c.country_name,
                    "vax_added": vax_delta,
                    "cases_added": case_delta,
                    "new_vaccination_pct": latest.vaccination_pct
                })

        db.commit()
        return {
            "status": "success",
            "message": "Live telemetry ingested successfully",
            "timestamp": datetime.datetime.utcnow().isoformat(),
            "updates": updated_info
        }

