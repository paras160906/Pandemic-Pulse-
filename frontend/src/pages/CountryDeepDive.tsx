import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, CountryDetail, CountrySummary, TimelineRecord } from '../api';
import { CaseTrendChart } from '../charts/CaseTrendChart';
import { Activity, ShieldAlert, ArrowLeft } from 'lucide-react';

export const CountryDeepDive: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const countryId = id ? parseInt(id, 10) : 1;

  const [countriesList, setCountriesList] = useState<CountrySummary[]>([]);
  const [detail, setDetail] = useState<CountryDetail | null>(null);
  const [timeline, setTimeline] = useState<TimelineRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'cases' | 'deaths' | 'rolling' | 'vaccination'>('cases');

  useEffect(() => {
    api.getCountries().then(setCountriesList).catch(console.error);
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.getCountryDetail(countryId),
      api.getTimeline(countryId, 'daily')
    ])
      .then(([detailRes, timelineRes]) => {
        setDetail(detailRes);
        setTimeline(timelineRes);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load country detail:', err);
        setLoading(false);
      });
  }, [countryId]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-2 text-xs text-[#64748B]">
        <div className="w-6 h-6 border-2 border-[#0B1D33] border-t-transparent animate-spin" />
        <p>Loading country data...</p>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="max-w-lg mx-auto my-12 p-6 bg-[#FFFFFF] border border-[#CBD5E1] text-center space-y-3">
        <ShieldAlert className="w-8 h-8 text-[#8B2635] mx-auto" />
        <h2 className="font-serif text-lg font-bold text-[#0B1D33]">Country data unavailable</h2>
        <p className="text-xs text-[#64748B]">No data reported for this country.</p>
        <button
          onClick={() => navigate('/')}
          className="px-3 py-1 bg-[#0B1D33] text-white text-xs hover:bg-[#0B1D33]/90 transition"
        >
          Return to Overview
        </button>
      </div>
    );
  }

  const riskScore = detail.risk_classification?.risk_score || 'Low';
  const riskColor =
    riskScore === 'Critical' ? '#8B2635' :
    riskScore === 'High' ? '#B5541F' :
    riskScore === 'Medium' ? '#C9A227' : '#2E7D5B';

  const riskPercent =
    riskScore === 'Critical' ? 95 :
    riskScore === 'High' ? 75 :
    riskScore === 'Medium' ? 45 : 18;

  return (
    <div className="space-y-10 pb-16">
      {/* Back button & Header Banner */}
      <div className="space-y-4 border-b border-[#CBD5E1] pb-6">
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center space-x-1.5 text-xs text-[#64748B] hover:text-[#0B1D33] transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Global Overview</span>
        </button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <span className="text-[10px] uppercase tracking-widest font-semibold text-[#64748B] block mb-1">
              COUNTRY ANALYSIS
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#0B1D33] tracking-tight">
              {detail.country_name}
            </h1>
            <span className="text-xs font-sans text-[#64748B]">
              Region: {detail.region || 'Global'}
            </span>
          </div>

          {/* Prominent Radial Risk Gauge Arc in Header */}
          <div className="bg-[#FFFFFF] border border-[#CBD5E1] p-3 flex items-center space-x-4 shadow-sm rounded-sm">
            <div className="relative w-16 h-16 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-[#E2E8F0]"
                  strokeWidth="3.5"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  strokeWidth="3.5"
                  strokeDasharray={`${riskPercent}, 100`}
                  stroke={riskColor}
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <span className="absolute font-mono text-xs font-bold" style={{ color: riskColor }}>
                {riskPercent}%
              </span>
            </div>

            <div>
              <span className="text-[10px] uppercase font-mono text-[#64748B] block">Epidemic Risk Score</span>
              <span className="font-serif text-lg font-bold" style={{ color: riskColor }}>
                {riskScore} Severity
              </span>
            </div>
          </div>

          <div>
            <select
              value={countryId}
              onChange={(e) => navigate(`/country/${e.target.value}`)}
              className="bg-[#FFFFFF] border border-[#CBD5E1] px-3 py-1.5 text-xs text-[#0B1D33] focus:outline-none w-64"
            >
              {countriesList.map((c) => (
                <option key={c.country_id} value={c.country_id}>{c.country_name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Plain Horizontal Metric Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 py-1">
        <div className="pr-4 border-r border-[#CBD5E1]">
          <span className="text-xs text-[#475569] block">Population</span>
          <p className="text-2xl font-bold font-mono text-[#0B1D33] mt-0.5">
            {detail.population ? (detail.population / 1e6).toFixed(2) + 'M' : 'N/A'}
          </p>
        </div>

        <div className="px-4 border-r border-[#CBD5E1]">
          <span className="text-xs text-[#475569] block">Confirmed cases</span>
          <p className="text-2xl font-bold font-mono text-[#0B1D33] mt-0.5">
            {detail.metrics.confirmed.toLocaleString()}
          </p>
          <span className="text-[11px] font-mono text-[#64748B]">
            + {detail.metrics.daily_new_cases.toLocaleString()} daily
          </span>
        </div>

        <div className="px-4 border-r border-[#CBD5E1]">
          <span className="text-xs text-[#475569] block">Deaths</span>
          <p className="text-2xl font-bold font-mono text-[#8B2635] mt-0.5">
            {detail.metrics.deaths.toLocaleString()}
          </p>
          <span className="text-[11px] font-mono text-[#8B2635]">
            CFR: {detail.metrics.mortality_rate}%
          </span>
        </div>

        <div className="px-4 border-r border-[#CBD5E1]">
          <span className="text-xs text-[#475569] block">Vaccinated</span>
          <p className="text-2xl font-bold font-mono text-[#2E7D5B] mt-0.5">
            {detail.metrics.vaccination_pct}%
          </p>
          <span className="text-[11px] font-mono text-[#64748B]">
            {detail.metrics.vaccinated.toLocaleString()} doses
          </span>
        </div>

        <div className="pl-4">
          <span className="text-xs text-[#475569] block">Risk rating</span>
          <p className="text-2xl font-bold font-serif mt-0.5" style={{ color: riskColor }}>
            {riskScore}
          </p>
        </div>
      </div>

      {/* Trajectory Chart */}
      <div className="bg-[#FFFFFF] border border-[#CBD5E1] p-6 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E2E8F0] pb-3">
          <h2 className="font-serif text-xl font-bold text-[#0B1D33]">
            Historical Trajectory
          </h2>

          <div className="flex items-center space-x-1 bg-[#F8FAFC] p-1 border border-[#E2E8F0] text-xs">
            {(['cases', 'deaths', 'rolling', 'vaccination'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1 capitalize transition-colors ${
                  activeTab === tab
                    ? 'bg-[#0B1D33] text-white font-medium'
                    : 'text-[#64748B] hover:text-[#0B1D33]'
                }`}
              >
                {tab === 'rolling' ? '7-Day Rolling' : tab}
              </button>
            ))}
          </div>
        </div>

        <CaseTrendChart data={timeline} metric={activeTab} />
      </div>

      {/* Hospital Capacity & Risk Drivers Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-[#FFFFFF] border border-[#CBD5E1] p-6 space-y-4 shadow-sm">
          <h2 className="font-serif text-xl font-bold text-[#0B1D33]">
            Hospital Capacity
          </h2>
          {detail.hospital ? (
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-[#F8FAFC] p-3 border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Hospital beds</span>
                <p className="text-xl font-bold font-mono text-[#0B1D33] mt-1">{detail.hospital.hospital_beds} / 1k</p>
              </div>
              <div className="bg-[#F8FAFC] p-3 border border-[#E2E8F0]">
                <span className="text-[#64748B] block">ICU beds</span>
                <p className="text-xl font-bold font-mono text-[#0B1D33] mt-1">{detail.hospital.icu_beds} / 1k</p>
              </div>
              <div className="bg-[#F8FAFC] p-3 border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Doctors</span>
                <p className="text-xl font-bold font-mono text-[#0B1D33] mt-1">{detail.hospital.doctors_per_1000} / 1k</p>
              </div>
              <div className="bg-[#F8FAFC] p-3 border border-[#E2E8F0]">
                <span className="text-[#64748B] block">Healthcare index</span>
                <p className="text-xl font-bold font-mono text-[#0B1D33] mt-1">{detail.hospital.healthcare_index} / 100</p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#64748B] p-4 bg-[#F8FAFC] border border-[#E2E8F0]">
              No hospital capacity metrics reported for this country.
            </p>
          )}
        </div>

        <div className="bg-[#FFFFFF] border border-[#CBD5E1] p-6 space-y-4 shadow-sm">
          <h2 className="font-serif text-xl font-bold text-[#0B1D33]">
            Risk Classification Drivers
          </h2>
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 bg-[#F8FAFC] border border-[#E2E8F0]">
              <span className="text-[#64748B]">7-Day case growth velocity</span>
              <span className="font-mono font-bold text-[#0B1D33]">{detail.metrics.cases_rolling_7d.toLocaleString()} cases/day</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-[#F8FAFC] border border-[#E2E8F0]">
              <span className="text-[#64748B]">Active cases</span>
              <span className="font-mono font-bold text-[#B5541F]">{detail.metrics.active.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-[#F8FAFC] border border-[#E2E8F0]">
              <span className="text-[#64748B]">Vaccinated</span>
              <span className="font-mono font-bold text-[#2E7D5B]">{detail.metrics.vaccination_pct}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
