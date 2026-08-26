from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from backend.database.connection import get_db
from backend.services.health_service import HealthService

router = APIRouter()

@router.get("/countries", summary="List all countries")
def list_countries(db: Session = Depends(get_db)):
    return HealthService.get_all_countries(db)

@router.get("/country/{country_id}", summary="Full country detail")
def get_country_detail(country_id: int, db: Session = Depends(get_db)):
    detail = HealthService.get_country_detail(db, country_id)
    if not detail:
        raise HTTPException(status_code=404, detail=f"Country with ID {country_id} not found")
    return detail

@router.get("/global-summary", summary="Aggregate global KPIs")
def get_global_summary(db: Session = Depends(get_db)):
    return HealthService.get_global_summary(db)

@router.get("/predictions", summary="Predictions and forecast confidence intervals")
def get_predictions(
    country_id: Optional[int] = Query(None, description="Filter prediction by country ID"),
    horizon: int = Query(7, description="Forecast horizon (7 or 30 days)"),
    db: Session = Depends(get_db)
):
    return HealthService.get_predictions(db, country_id, horizon)

@router.get("/risk-score", summary="Current risk classification")
def get_risk_score(
    country_id: int = Query(..., description="Country ID to evaluate risk for"),
    db: Session = Depends(get_db)
):
    risk = HealthService.get_risk_score(db, country_id)
    if not risk:
        raise HTTPException(status_code=404, detail=f"Country with ID {country_id} not found")
    return risk

@router.get("/compare", summary="Side-by-side comparison for 2+ countries")
def compare_countries(
    country_ids: str = Query(..., description="Comma-separated country IDs, e.g. 1,2"),
    db: Session = Depends(get_db)
):
    try:
        id_list = [int(x.strip()) for x in country_ids.split(",") if x.strip()]
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid country_ids parameter. Must be comma-separated integers.")
        
    if len(id_list) < 1:
        raise HTTPException(status_code=400, detail="At least 1 country_id must be provided for comparison.")

    return HealthService.get_comparison(db, id_list)

@router.get("/timeline", summary="Disease metrics timeline with granularity toggle")
def get_timeline(
    country_id: int = Query(..., description="Country ID"),
    granularity: str = Query("daily", description="Granularity: daily, weekly, or monthly"),
    db: Session = Depends(get_db)
):
    if granularity not in ["daily", "weekly", "monthly"]:
        raise HTTPException(status_code=400, detail="Granularity must be one of: daily, weekly, monthly")
    return HealthService.get_timeline(db, country_id, granularity)

@router.get("/vaccination", summary="Vaccination metrics and timeline")
def get_vaccination(
    country_id: int = Query(..., description="Country ID"),
    db: Session = Depends(get_db)
):
    return HealthService.get_vaccination_data(db, country_id)

@router.get("/hospital-capacity", summary="Hospital capacity metrics and strain level")
def get_hospital_capacity(
    country_id: int = Query(..., description="Country ID"),
    db: Session = Depends(get_db)
):
    return HealthService.get_hospital_capacity(db, country_id)

@router.get("/simulate-live-pulse", summary="Trigger live telemetry ingestion update")
def simulate_live_pulse(db: Session = Depends(get_db)):
    return HealthService.simulate_live_pulse(db)

