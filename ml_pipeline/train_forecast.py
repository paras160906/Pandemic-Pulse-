import os
import sys
import datetime
import pandas as pd
import numpy as np
from sqlalchemy.orm import Session
from sqlalchemy import text

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from backend.database.connection import engine
from backend.database.models import Country, DiseaseData, Prediction

def forecast_country_cases(country_id: int, country_name: str, db_session: Session, horizons=[7, 30]):
    """
    Fits Facebook Prophet (or robust time-series fallback) for a country's confirmed cases,
    forecasts 7 and 30 days ahead, and writes to predictions table.
    """
    # Fetch historical confirmed cases and deaths time series
    records = db_session.query(DiseaseData).filter_by(country_id=country_id).order_by(DiseaseData.date.asc()).all()
    if not records or len(records) < 14:
        return 0
        
    df = pd.DataFrame([{
        'ds': r.date,
        'y_cases': r.confirmed,
        'y_deaths': r.deaths,
        'daily_cases': r.daily_new_cases
    } for r in records])
    
    df['ds'] = pd.to_datetime(df['ds'])
    last_date = df['ds'].max()
    
    # Try fitting Prophet
    use_prophet = False
    try:
        from prophet import Prophet
        use_prophet = True
    except Exception:
        use_prophet = False
        
    predictions_to_insert = []
    max_horizon = max(horizons)
    future_dates = [last_date + datetime.timedelta(days=i) for i in range(1, max_horizon + 1)]
    
    if use_prophet:
        try:
            # Prophet for Cases
            df_cases = df[['ds', 'y_cases']].rename(columns={'y_cases': 'y'})
            m_cases = Prophet(daily_seasonality=True, weekly_seasonality=True, yearly_seasonality=False)
            m_cases.fit(df_cases)
            
            future_cases_df = m_cases.make_future_dataframe(periods=max_horizon)
            forecast_cases = m_cases.predict(future_cases_df).tail(max_horizon)
            
            # Prophet for Deaths
            df_deaths = df[['ds', 'y_deaths']].rename(columns={'y_deaths': 'y'})
            m_deaths = Prophet(daily_seasonality=True, weekly_seasonality=True, yearly_seasonality=False)
            m_deaths.fit(df_deaths)
            
            future_deaths_df = m_deaths.make_future_dataframe(periods=max_horizon)
            forecast_deaths = m_deaths.predict(future_deaths_df).tail(max_horizon)
            
            for idx, f_date in enumerate(future_dates):
                pred_c_val = max(0, int(forecast_cases.iloc[idx]['yhat']))
                pred_c_lower = max(0, int(forecast_cases.iloc[idx]['yhat_lower']))
                pred_c_upper = max(pred_c_val, int(forecast_cases.iloc[idx]['yhat_upper']))
                
                pred_d_val = max(0, int(forecast_deaths.iloc[idx]['yhat']))
                pred_d_lower = max(0, int(forecast_deaths.iloc[idx]['yhat_lower']))
                pred_d_upper = max(pred_d_val, int(forecast_deaths.iloc[idx]['yhat_upper']))
                
                # Confidence score based on relative interval width
                interval_width = (pred_c_upper - pred_c_lower) / max(1, pred_c_val)
                conf = max(50.0, min(99.0, round(100.0 - interval_width * 10.0, 1)))
                
                predictions_to_insert.append({
                    "country_id": country_id,
                    "date": f_date.date(),
                    "predicted_cases": pred_c_val,
                    "predicted_deaths": pred_d_val,
                    "confidence": conf,
                    "predicted_cases_lower": pred_c_lower,
                    "predicted_cases_upper": pred_c_upper,
                    "predicted_deaths_lower": pred_d_lower,
                    "predicted_deaths_upper": pred_d_upper
                })
        except Exception as prophet_err:
            print(f"[ML FORECAST WARN] Prophet error for {country_name}: {prophet_err}. Using exponential trend fallback.")
            use_prophet = False

    if not use_prophet:
        # Fallback: Trend Holt-linear forecast
        recent_cases = df['y_cases'].values[-14:]
        recent_deaths = df['y_deaths'].values[-14:]
        
        last_c = recent_cases[-1]
        last_d = recent_deaths[-1]
        
        case_growth = np.mean(np.diff(recent_cases)) if len(recent_cases) > 1 else 0
        death_growth = np.mean(np.diff(recent_deaths)) if len(recent_deaths) > 1 else 0
        
        case_growth = max(0, case_growth)
        death_growth = max(0, death_growth)
        
        for i, f_date in enumerate(future_dates, start=1):
            pred_c = int(last_c + case_growth * i)
            pred_d = int(last_d + death_growth * i)
            c_margin = int(pred_c * 0.08 * np.sqrt(i))
            d_margin = int(pred_d * 0.08 * np.sqrt(i))
            
            predictions_to_insert.append({
                "country_id": country_id,
                "date": f_date.date(),
                "predicted_cases": pred_c,
                "predicted_deaths": pred_d,
                "confidence": round(95.0 - (i * 0.4), 1),
                "predicted_cases_lower": max(0, pred_c - c_margin),
                "predicted_cases_upper": pred_c + c_margin,
                "predicted_deaths_lower": max(0, pred_d - d_margin),
                "predicted_deaths_upper": pred_d + d_margin
            })

    # Clear existing future predictions for country
    db_session.query(Prediction).filter_by(country_id=country_id).delete()
    db_session.bulk_insert_mappings(Prediction, predictions_to_insert)
    db_session.commit()
    return len(predictions_to_insert)

def train_all_forecasts(db_engine=engine):
    """
    Iterates through all countries in DB and generates 7 and 30 day predictions.
    """
    print("[ML FORECAST] Starting time series forecasting for all countries...")
    with Session(db_engine) as session:
        countries = session.query(Country).all()
        total_preds = 0
        for idx, c in enumerate(countries, 1):
            count = forecast_country_cases(c.country_id, c.country_name, session)
            total_preds += count
            print(f"[ML FORECAST] ({idx}/{len(countries)}) Generated {count} predictions for {c.country_name}", end="\r")
        print(f"\n[ML FORECAST] Complete! Successfully generated {total_preds} predictions in DB.")

if __name__ == "__main__":
    train_all_forecasts()
