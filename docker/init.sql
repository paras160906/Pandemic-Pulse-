-- PostgreSQL Schema Initialization for Pandemic Pulse

CREATE TABLE IF NOT EXISTS countries (
    country_id SERIAL PRIMARY KEY,
    country_name TEXT UNIQUE NOT NULL,
    population BIGINT,
    gdp NUMERIC,
    latitude NUMERIC,
    longitude NUMERIC,
    region TEXT
);

CREATE TABLE IF NOT EXISTS disease_data (
    id SERIAL PRIMARY KEY,
    date DATE NOT NULL,
    country_id INT REFERENCES countries(country_id) ON DELETE CASCADE,
    confirmed BIGINT DEFAULT 0,
    recovered BIGINT DEFAULT 0,
    deaths BIGINT DEFAULT 0,
    active BIGINT DEFAULT 0,
    tests BIGINT DEFAULT 0,
    vaccinated BIGINT DEFAULT 0,
    boosters BIGINT DEFAULT 0,
    daily_new_cases BIGINT DEFAULT 0,
    daily_new_deaths BIGINT DEFAULT 0,
    cases_rolling_7d NUMERIC DEFAULT 0,
    deaths_rolling_7d NUMERIC DEFAULT 0,
    mortality_rate NUMERIC DEFAULT 0,
    recovery_rate NUMERIC DEFAULT 0,
    vaccination_pct NUMERIC DEFAULT 0,
    UNIQUE(date, country_id)
);

CREATE TABLE IF NOT EXISTS hospitals (
    country_id INT PRIMARY KEY REFERENCES countries(country_id) ON DELETE CASCADE,
    hospital_beds NUMERIC DEFAULT 0,
    icu_beds NUMERIC DEFAULT 0,
    doctors_per_1000 NUMERIC DEFAULT 0,
    healthcare_index NUMERIC DEFAULT 0
);

CREATE TABLE IF NOT EXISTS predictions (
    id SERIAL PRIMARY KEY,
    country_id INT REFERENCES countries(country_id) ON DELETE CASCADE,
    date DATE NOT NULL,
    predicted_cases BIGINT DEFAULT 0,
    predicted_deaths BIGINT DEFAULT 0,
    confidence NUMERIC DEFAULT 0,
    predicted_cases_lower BIGINT DEFAULT 0,
    predicted_cases_upper BIGINT DEFAULT 0,
    predicted_deaths_lower BIGINT DEFAULT 0,
    predicted_deaths_upper BIGINT DEFAULT 0,
    UNIQUE(date, country_id)
);
