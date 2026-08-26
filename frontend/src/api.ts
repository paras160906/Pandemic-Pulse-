const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export interface CountrySummary {
  country_id: number;
  country_name: string;
  population: number;
  gdp: number;
  latitude: number;
  longitude: number;
  region: string;
  latest_confirmed: number;
  latest_deaths: number;
  latest_vaccination_pct: number;
}

export interface CountryDetail {
  country_id: number;
  country_name: string;
  population: number;
  gdp: number;
  latitude: number;
  longitude: number;
  region: string;
  metrics: {
    date: string;
    confirmed: number;
    deaths: number;
    recovered: number;
    active: number;
    tests: number;
    vaccinated: number;
    boosters: number;
    daily_new_cases: number;
    daily_new_deaths: number;
    cases_rolling_7d: number;
    deaths_rolling_7d: number;
    mortality_rate: number;
    recovery_rate: number;
    vaccination_pct: number;
  };
  hospital: {
    hospital_beds: number;
    icu_beds: number;
    doctors_per_1000: number;
    healthcare_index: number;
  };
  risk_classification: {
    risk_score: "Low" | "Medium" | "High" | "Critical";
    confidence: number;
  };
}

export interface GlobalSummary {
  total_cases: number;
  total_deaths: number;
  total_recovered: number;
  total_vaccinated: number;
  total_population: number;
  global_mortality_rate: number;
  global_vaccination_pct: number;
  risk_distribution: Record<string, number>;
  countries: Array<{
    country_id: number;
    country_name: string;
    latitude: number;
    longitude: number;
    confirmed: number;
    deaths: number;
    risk_score: string;
    vaccination_pct: number;
  }>;
}

export interface PredictionRecord {
  prediction_id: number;
  country_id: number;
  country_name: string;
  date: string;
  predicted_cases: number;
  predicted_deaths: number;
  confidence: number;
  cases_bounds: {
    lower: number;
    upper: number;
  };
  deaths_bounds: {
    lower: number;
    upper: number;
  };
}

export interface TimelineRecord {
  date: string;
  confirmed: number;
  deaths: number;
  recovered: number;
  active: number;
  daily_new_cases: number;
  daily_new_deaths: number;
  cases_rolling_7d: number;
  deaths_rolling_7d: number;
  vaccination_pct: number;
}

export interface VaccinationData {
  country_id: number;
  country_name: string;
  population: number;
  total_vaccinated: number;
  total_boosters: number;
  vaccination_pct: number;
  timeline: Array<{
    date: string;
    vaccinated: number;
    boosters: number;
    vaccination_pct: number;
  }>;
}

export interface HospitalCapacityData {
  country_id: number;
  country_name: string;
  hospital_beds_per_1000: number;
  icu_beds_per_1000: number;
  doctors_per_1000: number;
  healthcare_index: number;
  active_cases: number;
  estimated_bed_occupancy_pct: number;
  estimated_icu_occupancy_pct: number;
  strain_level: "Normal" | "High" | "Critical";
}

async function fetchJson<T>(endpoint: string): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${endpoint}`);
  if (!res.ok) {
    throw new Error(`API Error ${res.status}: ${res.statusText}`);
  }
  return res.json();
}

export const api = {
  getCountries: () => fetchJson<CountrySummary[]>("/countries"),
  getCountryDetail: (id: number) => fetchJson<CountryDetail>(`/country/${id}`),
  getGlobalSummary: () => fetchJson<GlobalSummary>("/global-summary"),
  getPredictions: (countryId?: number, horizon: number = 7) => 
    fetchJson<PredictionRecord[]>(`/predictions?${countryId ? `country_id=${countryId}&` : ''}horizon=${horizon}`),
  getRiskScore: (countryId: number) => fetchJson<{ risk_score: string; confidence: number }>(`/risk-score?country_id=${countryId}`),
  getComparison: (countryIds: number[]) => fetchJson<CountryDetail[]>(`/compare?country_ids=${countryIds.join(",")}`),
  getTimeline: (countryId: number, granularity: "daily" | "weekly" | "monthly" = "daily") => 
    fetchJson<TimelineRecord[]>(`/timeline?country_id=${countryId}&granularity=${granularity}`),
  getVaccination: (countryId: number) => fetchJson<VaccinationData>(`/vaccination?country_id=${countryId}`),
  getHospitalCapacity: (countryId: number) => fetchJson<HospitalCapacityData>(`/hospital-capacity?country_id=${countryId}`)
};
