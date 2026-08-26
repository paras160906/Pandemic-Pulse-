# 🫀 Pandemic Pulse — Real-Time Epidemiological Analytics & Predictive Platform

[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![PySpark](https://img.shields.io/badge/PySpark-E25A1C?style=for-the-badge&logo=apachespark&logoColor=white)](https://spark.apache.org/)
[![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-F7931E?style=for-the-badge&logo=scikit-learn&logoColor=white)](https://scikit-learn.org/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)

**Pandemic Pulse** is an enterprise-grade Big Data analytics and Machine Learning platform engineered for real-time global public health monitoring, epidemiological forecasting, and automated risk classification.

By ingesting and processing large-scale pandemic telemetry using PySpark window transformations, Pandemic Pulse generates actionable epidemiological intelligence, early outbreak detection scores, and time-series forecasts with uncertainty bounds.

---

## 🌟 Key Features

- **⚡ Distributed ETL Pipeline (PySpark)**: Cleans, standardizes ISO entities, deduplicates time series, and calculates 7-day rolling window averages across ~450k+ raw epidemiological records.
- **🤖 RandomForest Epidemiological Risk Classifier**: Evaluates multi-variate metrics (active cases per capita, 7-day case growth velocity, vaccination rates, testing rate, hospital bed capacity) to assign dynamic risk scores (`Low`, `Medium`, `High`, `Critical`).
- **📈 Prophet Time Series Forecasting**: Computes 7-day and 30-day epidemic growth predictions with upper and lower confidence intervals (`yhat_lower`, `yhat_upper`).
- **🗺️ Interactive Geographic Risk Map**: Leaflet choropleth world map visualizing real-time epidemiological threat levels per country.
- **📊 Interactive Data Visualization**: Dynamic trend analysis dashboard built with Recharts, enabling daily/weekly/monthly granularity toggles and multi-country side-by-side comparison.
- **🚀 High-Performance REST API (FastAPI)**: Asynchronous FastAPI endpoints delivering filtered epidemiological stats, predictions, global summaries, and risk indexes.
- **🐳 Full Containerization**: One-command development and production startup via Docker Compose orchestrating PostgreSQL, FastAPI, and Vite/React.

---

## 🏗️ Architecture & Data Flow

```mermaid
flowchart TD
    subgraph Data Layer
        OWID["OWID COVID-19 Dataset (~450k records)"]
    end

    subgraph Pipeline Layer
        E["etl/extract.py (Download & Streaming)"]
        S["etl/transform_spark.py (PySpark Cleaning & 7-Day Rolling Avg)"]
        L["etl/load.py (Relational Ingestion)"]
    end

    subgraph ML Engine
        RF["ml_pipeline/train_risk_model.py (RandomForest Classifier)"]
        P["ml_pipeline/train_forecast.py (Prophet 7/30-Day Forecast)"]
    end

    subgraph Storage & API
        PG[("PostgreSQL Database")]
        FA["FastAPI Web Server"]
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
    FA <-->|REST API / JSON| FE
```

---

## 🛠️ Technology Stack

| Layer | Technology / Tools |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Leaflet Maps, Recharts, Lucide Icons |
| **Backend API** | Python 3.10, FastAPI, Uvicorn, SQLAlchemy, Pydantic |
| **Data Processing (ETL)** | Apache Spark (PySpark), PyArrow, Pandas, Parquet |
| **Machine Learning** | Scikit-Learn (RandomForest), Facebook Prophet, Joblib |
| **Storage & Database** | PostgreSQL 15, SQLite (Local Dev fallback) |
| **DevOps & Infrastructure** | Docker, Docker Compose |

---

## 📁 Repository Structure

```
Pandemic-Pulse/
├── backend/                  # FastAPI Web Server & ML Inference Engine
│   ├── api/                  # REST API Endpoints & Route Handlers
│   ├── database/             # SQLAlchemy Connection & Schema Models
│   ├── ml/                   # Model Ingestion & Inference Services
│   ├── services/             # Core Business Logic & Health Analytics
│   ├── Dockerfile            # Container configuration for Backend
│   └── main.py               # FastAPI App Entrypoint
├── etl/                      # Distributed Data Pipeline
│   ├── extract.py            # Stream dataset downloader
│   ├── transform_spark.py    # PySpark window aggregation & data cleaning
│   └── load.py               # Parquet to PostgreSQL batch loader
├── ml_pipeline/              # Machine Learning Training Scripts
│   ├── train_risk_model.py   # RandomForest Classifier training pipeline
│   └── train_forecast.py     # Prophet time series forecasting engine
├── frontend/                 # React + TypeScript Visual Dashboard
│   ├── src/
│   │   ├── charts/           # Recharts trend & forecast components
│   │   ├── components/       # Layout Navigation & Cards
│   │   ├── maps/             # Leaflet World Risk Choropleth Map
│   │   └── pages/            # App Views (Overview, Predictions, Compare)
│   ├── package.json
│   └── Dockerfile
├── docs/                     # Technical Architecture & Defense Documentation
│   ├── architecture.md       # Detailed system design specs
│   └── report_defense_notes.md# Viva/Q&A preparation notes
├── docker-compose.yml        # Docker Multi-container Orchestration
├── requirements.txt          # Python Dependency Manifest
└── README.md                 # Project Overview & Setup Guide
```

---

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed on your machine:
- [Docker](https://www.docker.com/get-started/) and [Docker Compose](https://docs.docker.com/compose/install/)
- **OR** for manual setup:
  - Python 3.10+
  - Node.js 18+
  - PostgreSQL 15+ (optional if using local SQLite)

---

### Option 1: Quick Start with Docker Compose (Recommended)

1. **Clone the Repository**
   ```bash
   git clone https://github.com/paras160906/Pandemic-Pulse-.git
   cd Pandemic-Pulse-
   ```

2. **Configure Environment Variables**
   ```bash
   cp .env.example .env
   ```

3. **Build & Run All Services**
   ```bash
   docker-compose up --build
   ```

4. **Access the Applications**
   - 🌐 **Frontend Dashboard**: `http://localhost:3000`
   - ⚙️ **Backend REST API**: `http://localhost:8000`
   - 📖 **Interactive API Documentation (Swagger)**: `http://localhost:8000/docs`

---

### Option 2: Manual Development Setup

#### 1. Setup Backend & Virtual Environment

```bash
# Create and activate virtual environment
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start FastAPI server
uvicorn backend.main:app --reload --port 8000
```

#### 2. Run ETL Pipeline & Train Models

```bash
# 1. Download raw OWID dataset
python etl/extract.py

# 2. Transform dataset via PySpark
python etl/transform_spark.py

# 3. Load Parquet files into database
python etl/load.py

# 4. Train Risk Classification Model
python ml_pipeline/train_risk_model.py

# 5. Generate Prophet Forecasts
python ml_pipeline/train_forecast.py
```

#### 3. Setup & Start Frontend

```bash
cd frontend

# Install Node packages
npm install

# Start Vite dev server
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 📡 REST API Documentation

The FastAPI service exposes 9 interactive endpoints:

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `GET /countries` | `GET` | Retrieve list of all tracked countries with latest stats |
| `GET /country/{id}` | `GET` | Get detailed epidemiological metrics for a specific country |
| `GET /global-summary` | `GET` | Aggregated worldwide total cases, deaths, recovery & risk rates |
| `GET /predictions` | `GET` | 7-day and 30-day Prophet time-series forecasts with confidence intervals |
| `GET /risk-score` | `GET` | Real-time epidemiological risk scores (`Low`, `Medium`, `High`, `Critical`) |
| `GET /compare` | `GET` | Side-by-side metric comparison across multiple countries |
| `GET /timeline` | `GET` | Historical pandemic trajectory timeline for custom date ranges |
| `GET /vaccination` | `GET` | Global and national vaccination progress percentages |
| `GET /hospital-capacity` | `GET` | Healthcare capacity and hospital bed utilization metrics |

---

## 🔬 Machine Learning Details

### 1. Risk Classification Model
- **Algorithm**: `RandomForestClassifier` (100 estimators, max depth 10)
- **Target Variable**: `risk_category` (`0: Low`, `1: Medium`, `2: High`, `3: Critical`)
- **Input Features**:
  - `active_cases_per_capita`
  - `case_growth_rate_7d` (7-day acceleration velocity)
  - `vaccination_pct` (Population immunity)
  - `hospital_beds_per_1000` (Healthcare capacity)
  - `testing_rate_per_capita` (Diagnostic capacity)
  - `mortality_rate` (Strain severity)

### 2. Time Series Forecasting
- **Engine**: Facebook Prophet
- **Seasonality**: Additive weekly seasonality with trend changepoints
- **Outputs**: `yhat` (expected projection), `yhat_lower` (5% confidence bound), `yhat_upper` (95% confidence bound) for 7-day and 30-day horizons.

---

## 📜 Defense & Architecture Notes

Detailed oral defense notes, data pipeline Q&As, and architectural decision rationales are available under the [`docs/`](docs/) directory:
- 📖 [System Architecture Overview](docs/architecture.md)
- 🎓 [Project Defense & Viva Preparation Notes](docs/report_defense_notes.md)

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

---

<p align="center">
  Crafted with ❤️ for public health monitoring and predictive epidemiology.
</p>
