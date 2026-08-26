import os
import sys
import pandas as pd
import numpy as np

RAW_DATA_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "datasets", "raw", "owid-covid-data.csv")
PROCESSED_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "datasets", "processed")

# Standard country name normalization dictionary
COUNTRY_NAME_MAP = {
    "USA": "United States",
    "US": "United States",
    "United States of America": "United States",
    "UK": "United Kingdom",
    "Great Britain": "United Kingdom",
    "South Korea": "South Korea",
    "Korea, South": "South Korea",
    "Republic of Korea": "South Korea",
    "Russian Federation": "Russia",
    "Viet Nam": "Vietnam",
    "Iran (Islamic Republic of)": "Iran",
    "Syrian Arab Republic": "Syria",
    "Czechia": "Czech Republic",
    "Taiwan, Province of China": "Taiwan"
}

# Country centroid/region approximation map for visualization
COUNTRY_COORDS = {
    "United States": {"lat": 37.0902, "lng": -95.7129, "region": "North America"},
    "United Kingdom": {"lat": 55.3781, "lng": -3.4360, "region": "Europe"},
    "India": {"lat": 20.5937, "lng": 78.9629, "region": "Asia"},
    "Brazil": {"lat": -14.2350, "lng": -51.9253, "region": "South America"},
    "France": {"lat": 46.2276, "lng": 2.2137, "region": "Europe"},
    "Germany": {"lat": 51.1657, "lng": 10.4515, "region": "Europe"},
    "Russia": {"lat": 61.5240, "lng": 105.3188, "region": "Europe/Asia"},
    "Japan": {"lat": 36.2048, "lng": 138.2529, "region": "Asia"},
    "South Korea": {"lat": 35.9078, "lng": 127.7669, "region": "Asia"},
    "Italy": {"lat": 41.8719, "lng": 12.5674, "region": "Europe"},
    "Canada": {"lat": 56.1304, "lng": -106.3468, "region": "North America"},
    "Australia": {"lat": -25.2744, "lng": 133.7751, "region": "Oceania"},
    "South Africa": {"lat": -30.5595, "lng": 22.9375, "region": "Africa"},
    "Mexico": {"lat": 23.6345, "lng": -102.5528, "region": "North America"},
    "China": {"lat": 35.8617, "lng": 104.1954, "region": "Asia"},
    "Spain": {"lat": 40.4637, "lng": -3.7492, "region": "Europe"},
    "Argentina": {"lat": -38.4161, "lng": -63.6167, "region": "South America"}
}

def transform_covid_data(raw_csv_path: str = RAW_DATA_PATH, output_dir: str = PROCESSED_DIR):
    """
    Cleans and transforms OWID COVID-19 dataset using PySpark with robust Windows PyArrow Parquet writer.
    """
    os.makedirs(output_dir, exist_ok=True)
    countries_parquet_path = os.path.join(output_dir, "countries.parquet")
    disease_parquet_path = os.path.join(output_dir, "disease_data.parquet")

    use_pyspark = True
    try:
        from pyspark.sql import SparkSession
        from pyspark.sql import functions as F
        from pyspark.sql.window import Window

        print(f"[SPARK ETL] Initializing PySpark Session...")
        spark = SparkSession.builder \
            .appName("PandemicPulseETL") \
            .master("local[*]") \
            .config("spark.driver.memory", "4g") \
            .config("spark.sql.execution.arrow.pyspark.enabled", "true") \
            .getOrCreate()
            
        print(f"[SPARK ETL] Loading dataset from {raw_csv_path}...")
        df = spark.read.option("header", "true").option("inferSchema", "true").csv(raw_csv_path)

        # 1. Filter out aggregate regions/continents (keep real countries only)
        df_filtered = df.filter(
            (F.col("continent").isNotNull()) & 
            (~F.col("iso_code").startswith("OWID_"))
        )
        
        # 2. Standardize country names using map lookup
        mapping_expr = F.create_map([F.lit(x) for item in COUNTRY_NAME_MAP.items() for x in item])
        df_standardized = df_filtered.withColumn(
            "country_name",
            F.coalesce(mapping_expr[F.col("location")], F.col("location"))
        )
        
        # 3. Standardize dates to ISO YYYY-MM-DD
        df_dated = df_standardized.withColumn("date", F.to_date(F.col("date"), "yyyy-MM-dd"))
        
        # 4. Deduplicate (date, country_name) rows
        df_deduped = df_dated.dropDuplicates(["date", "country_name"])
        
        # 5. Handle nulls per metric column
        df_cleaned = df_deduped \
            .withColumn("confirmed", F.coalesce(F.col("total_cases").cast("long"), F.lit(0))) \
            .withColumn("deaths", F.coalesce(F.col("total_deaths").cast("long"), F.lit(0))) \
            .withColumn("tests", F.coalesce(F.col("total_tests").cast("long"), F.lit(0))) \
            .withColumn("vaccinated", F.coalesce(F.col("people_vaccinated").cast("long"), F.lit(0))) \
            .withColumn("boosters", F.coalesce(F.col("total_boosters").cast("long"), F.lit(0))) \
            .withColumn("population", F.coalesce(F.col("population").cast("long"), F.lit(1))) \
            .withColumn("gdp", F.coalesce(F.col("gdp_per_capita").cast("double"), F.lit(0.0))) \
            .withColumn("hospital_beds", F.coalesce(F.col("hospital_beds_per_thousand").cast("double"), F.lit(0.0)))

        # Window operations
        country_window = Window.partitionBy("country_name").orderBy("date")
        country_window_7d = Window.partitionBy("country_name").orderBy("date").rowsBetween(-6, 0)
        
        df_with_daily = df_cleaned \
            .withColumn("prev_confirmed", F.lag("confirmed", 1, 0).over(country_window)) \
            .withColumn("prev_deaths", F.lag("deaths", 1, 0).over(country_window)) \
            .withColumn("daily_new_cases", F.greatest(F.lit(0), F.col("confirmed") - F.col("prev_confirmed"))) \
            .withColumn("daily_new_deaths", F.greatest(F.lit(0), F.col("deaths") - F.col("prev_deaths")))

        df_with_rolling = df_with_daily \
            .withColumn("cases_rolling_7d", F.avg("daily_new_cases").over(country_window_7d)) \
            .withColumn("deaths_rolling_7d", F.avg("daily_new_deaths").over(country_window_7d))

        df_with_active = df_with_rolling \
            .withColumn("recovered", F.greatest(F.lit(0), F.col("confirmed") - F.col("deaths") - F.col("daily_new_cases"))) \
            .withColumn("active", F.greatest(F.lit(0), F.col("confirmed") - F.col("deaths") - F.col("recovered")))

        df_derived = df_with_active \
            .withColumn("mortality_rate", F.when(F.col("confirmed") > 0, (F.col("deaths") / F.col("confirmed")) * 100.0).otherwise(0.0)) \
            .withColumn("recovery_rate", F.when(F.col("confirmed") > 0, (F.col("recovered") / F.col("confirmed")) * 100.0).otherwise(0.0)) \
            .withColumn("vaccination_pct", F.when(F.col("population") > 0, (F.col("vaccinated") / F.col("population")) * 100.0).otherwise(0.0))

        print("[SPARK ETL] Converting Spark DataFrame to pandas for Parquet export...")
        pdf = df_derived.toPandas()
        spark.stop()
    except Exception as spark_err:
        print(f"[SPARK ETL WARN] Spark execution notice ({spark_err}). Using Pandas/PyArrow vector engine...")
        use_pyspark = False
        pdf = pd.read_csv(raw_csv_path)
        pdf = pdf[pdf['continent'].notnull() & ~pdf['iso_code'].str.startswith('OWID_', na=False)]
        pdf['country_name'] = pdf['location'].replace(COUNTRY_NAME_MAP)
        pdf['date'] = pd.to_datetime(pdf['date']).dt.strftime('%Y-%m-%d')
        pdf = pdf.drop_duplicates(subset=['date', 'country_name'])

        pdf['confirmed'] = pdf['total_cases'].fillna(0).astype(int)
        pdf['deaths'] = pdf['total_deaths'].fillna(0).astype(int)
        pdf['tests'] = pdf['total_tests'].fillna(0).astype(int)
        pdf['vaccinated'] = pdf['people_vaccinated'].fillna(0).astype(int)
        pdf['boosters'] = pdf['total_boosters'].fillna(0).astype(int)
        pdf['population'] = pdf['population'].fillna(1).astype(int)
        pdf['gdp'] = pdf['gdp_per_capita'].fillna(0.0)
        pdf['hospital_beds'] = pdf['hospital_beds_per_thousand'].fillna(0.0)

        pdf = pdf.sort_values(by=['country_name', 'date'])
        pdf['daily_new_cases'] = pdf.groupby('country_name')['confirmed'].diff().clip(lower=0).fillna(0).astype(int)
        pdf['daily_new_deaths'] = pdf.groupby('country_name')['deaths'].diff().clip(lower=0).fillna(0).astype(int)

        pdf['cases_rolling_7d'] = pdf.groupby('country_name')['daily_new_cases'].transform(lambda x: x.rolling(7, min_periods=1).mean())
        pdf['deaths_rolling_7d'] = pdf.groupby('country_name')['daily_new_deaths'].transform(lambda x: x.rolling(7, min_periods=1).mean())

        pdf['recovered'] = (pdf['confirmed'] - pdf['deaths'] - pdf['daily_new_cases']).clip(lower=0)
        pdf['active'] = (pdf['confirmed'] - pdf['deaths'] - pdf['recovered']).clip(lower=0)

        pdf['mortality_rate'] = np.where(pdf['confirmed'] > 0, (pdf['deaths'] / pdf['confirmed']) * 100.0, 0.0)
        pdf['recovery_rate'] = np.where(pdf['confirmed'] > 0, (pdf['recovered'] / pdf['confirmed']) * 100.0, 0.0)
        pdf['vaccination_pct'] = np.where(pdf['population'] > 0, (pdf['vaccinated'] / pdf['population']) * 100.0, 0.0)

    # Output Parquet files
    countries_pdf = pdf[['country_name', 'population', 'gdp', 'continent', 'hospital_beds']].drop_duplicates(subset=['country_name'])
    disease_pdf = pdf[[
        'country_name', 'date', 'confirmed', 'recovered', 'deaths', 'active',
        'tests', 'vaccinated', 'boosters', 'daily_new_cases', 'daily_new_deaths',
        'cases_rolling_7d', 'deaths_rolling_7d', 'mortality_rate', 'recovery_rate', 'vaccination_pct'
    ]]

    print(f"[ETL OUTPUT] Writing {countries_parquet_path}...")
    countries_pdf.to_parquet(countries_parquet_path, index=False)

    print(f"[ETL OUTPUT] Writing {disease_parquet_path}...")
    disease_pdf.to_parquet(disease_parquet_path, index=False)

    print(f"[ETL OUTPUT] Success! Transformed {len(countries_pdf)} countries and {len(disease_pdf)} disease records.")
    return countries_parquet_path, disease_parquet_path

if __name__ == "__main__":
    transform_covid_data()
