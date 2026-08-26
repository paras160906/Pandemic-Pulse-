# Pandemic Pulse — Project Defense & Q&A Preparation Notes

This document provides comprehensive technical defense notes and architectural justifications for oral defense examinations and viva evaluations.

---

## 1. Data Pipeline & PySpark Architecture

### Q: Why use PySpark instead of Pandas for data processing?
**Answer**:
- **Scalability & In-Memory Computation**: OWID dataset contains ~450k+ records across hundreds of countries. PySpark operates on distributed Resilient Distributed Datasets (RDDs) and DataFrames, allowing data to be processed in parallel across multiple worker nodes or CPU cores without memory bottleneck constraints.
- **Window Functions**: PySpark Window operations (`partitionBy('country_name').orderBy('date').rowsBetween(-6, 0)`) optimize the computation of rolling 7-day averages and daily differentials across millions of timeseries records efficiently without loading the whole dataset into single-thread memory.

### Q: How are null values and data anomalies handled in the ETL process?
**Answer**:
- **Aggregation Filtering**: Non-country entities (e.g., `OWID_WLD`, `OWID_EUR`, income brackets) are filtered out via `continent IS NOT NULL AND iso_code NOT LIKE 'OWID_%'`.
- **Entity Deduplication**: Duplicate entries on `(country_name, date)` are dropped using PySpark `dropDuplicates()`.
- **Metric Imputation**: Missing cumulative counts (`confirmed`, `deaths`, `vaccinations`) default to 0. Population missing entries default to 1 to eliminate division-by-zero errors when computing per-capita metrics.

---

## 2. Machine Learning & Forecasting

### Q: Why use Facebook Prophet for time series forecasting over ARIMA or LSTM?
**Answer**:
- **Robustness to Missing Dates & Outliers**: Epidemiological datasets frequently suffer from reporting delays (e.g. weekend reporting drops). Prophet uses a decomposable time series model with additive trend, weekly seasonality, and holiday effects that gracefully handles non-periodic spikes and missing reporting dates.
- **Automated Confidence Intervals**: Prophet natively outputs `yhat_lower` and `yhat_upper` uncertainty bounds required for public health planning.
- **Computational Efficiency**: Training individual Prophet models per country executes significantly faster than deep learning (LSTM/GRU) architectures while maintaining superior interpretability.

### Q: What features feed into the RandomForest Risk Classifier?
**Answer**:
- `active_cases_per_capita` (Disease burden relative to population)
- `case_growth_rate_7d` (Velocity/acceleration of outbreak)
- `vaccination_pct` (Population immunity level)
- `hospital_beds_per_1000` (Healthcare infrastructure resilience)
- `testing_rate_per_capita` (Diagnostic capacity)
- `mortality_rate` (Severity of current strains)

---

## 3. Database Schema & Indexing

### Q: How is database query performance optimized for time series lookups?
**Answer**:
- Unique compound indexes on `(date, country_id)` in `disease_data` and `predictions` prevent duplicate record inserts and optimize time-window range scans (`WHERE country_id = X AND date BETWEEN Y AND Z`).
- Foreign key constraints with `ON DELETE CASCADE` preserve relational integrity between `countries` and dependent epidemiological time series.

---

## 4. Scalability & Future Enhancements

### Q: How would this architecture scale to streaming data (e.g., 10M events/sec)?
**Answer**:
1. **Ingestion**: Integrate Apache Kafka topics for real-time telemetry from hospital EHR systems.
2. **Stream Processing**: Upgrade PySpark script to PySpark Structured Streaming with watermarking for late-arriving events.
3. **Database Caching**: Deploy Redis cluster in front of PostgreSQL for sub-millisecond API caching of `/global-summary` and `/risk-score` endpoints.
