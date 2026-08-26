# Pandemic Pulse — System Architecture

**Pandemic Pulse** is a Big Data analytics platform engineered for real-time global public health monitoring, predictive risk modeling, and epidemiological forecasting.

## Architecture Overview

```mermaid
flowchart TD
    subgraph Data Layer
        OWID["OWID COVID-19 Dataset (CSV ~450k rows)"]
    end

    subgraph Pipeline Layer
        E["etl/extract.py (Download)"]
        S["etl/transform_spark.py (PySpark Cleaning & 7-Day Rolling Avg)"]
        L["etl/load.py (Relational Ingestion)"]
    end

    subgraph ML Engine
        RF["ml_pipeline/train_risk_model.py (RandomForest Risk Classifier)"]
        P["ml_pipeline/train_forecast.py (Prophet 7/30-Day Forecast)"]
    end

    subgraph Storage
        PG[("PostgreSQL Database")]
    end

    subgraph Backend API
        FA["FastAPI Web Server (REST API)"]
    end

    subgraph Frontend Client
        FE["React + TypeScript + Tailwind CSS\n(Leaflet Maps & Recharts)"]
    end

    OWID --> E
    E --> S
    S -->|Parquet Datasets| L
    L --> PG
    PG --> RF
    PG --> P
    RF -->|risk_model.pkl| FA
    P -->|predictions table| PG
    PG <--> FA
    FA <-->|JSON REST APIs| FE
```

## Core Components

### 1. ETL Pipeline (`etl/`)
- **Extraction (`extract.py`)**: Downloads the Our World in Data dataset with stream chunking and progress reporting.
- **PySpark Transformation (`transform_spark.py`)**:
  - Drops regional/global aggregates to retain canonical ISO countries.
  - Standardizes country name variants using map lookups.
  - Standardizes dates to ISO-8601 (`YYYY-MM-DD`).
  - Employs PySpark Window functions (`partitionBy('country_name').orderBy('date')`) to compute daily diffs and 7-day rolling averages.
  - Computes mortality, recovery, and vaccination percentages.
- **Relational Ingestion (`load.py`)**: Converts Parquet files to relational tables (`countries`, `disease_data`, `hospitals`) via batch inserts.

### 2. Machine Learning Engine (`ml_pipeline/`)
- **RandomForest Risk Classifier (`train_risk_model.py`)**: Classifies epidemiological risk levels into `Low`, `Medium`, `High`, `Critical` based on active cases per capita, vaccination rates, hospital bed availability, and 7-day case growth acceleration.
- **Prophet Forecasting (`train_forecast.py`)**: Generates 7-day and 30-day time series forecasts with upper/lower confidence intervals for cases and mortality.

### 3. Backend API (`backend/`)
Built with FastAPI delivering 9 endpoints:
- `GET /countries`
- `GET /country/{id}`
- `GET /global-summary`
- `GET /predictions`
- `GET /risk-score`
- `GET /compare`
- `GET /timeline`
- `GET /vaccination`
- `GET /hospital-capacity`

### 4. Visual Dashboard (`frontend/`)
React + TypeScript app featuring:
- Interactive Leaflet choropleth world map colored by epidemiological risk.
- Recharts trend analysis with daily/weekly/monthly granularity toggles.
- Forecasting visualizations with confidence interval bands.
- Multi-country side-by-side comparative analysis.
