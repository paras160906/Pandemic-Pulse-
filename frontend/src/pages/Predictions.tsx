import React, { useEffect, useState } from 'react';
import { api, CountrySummary, PredictionRecord } from '../api';
import { PredictionChart } from '../charts/PredictionChart';

export const Predictions: React.FC = () => {
  const [countries, setCountries] = useState<CountrySummary[]>([]);
  const [selectedCountryId, setSelectedCountryId] = useState<number | undefined>(1);
  const [horizon, setHorizon] = useState<number>(7);
  const [metric, setMetric] = useState<'cases' | 'deaths'>('cases');
  const [predictions, setPredictions] = useState<PredictionRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    api.getCountries().then(setCountries).catch(console.error);
  }, []);

  useEffect(() => {
    setLoading(true);
    api.getPredictions(selectedCountryId, horizon)
      .then((res) => {
        setPredictions(res);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to fetch predictions:', err);
        setLoading(false);
      });
  }, [selectedCountryId, horizon]);

  const selectedCountryName = selectedCountryId
    ? countries.find((c) => c.country_id === selectedCountryId)?.country_name || 'Country'
    : 'All countries';

  return (
    <div className="space-y-8 pb-12">
      <div className="border-b border-[#CBD5E1] pb-4">
        <span className="text-[10px] uppercase tracking-widest font-semibold text-[#64748B] block mb-1">
          FORECASTING MODEL
        </span>
        <h1 className="font-serif text-3xl font-bold text-[#0B1D33] tracking-tight">
          Predictions
        </h1>
        <p className="text-sm text-[#475569] mt-1">
          Prophet time series forecasts with 95% confidence intervals.
        </p>
      </div>

      <div className="bg-[#FFFFFF] border border-[#CBD5E1] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
        <div>
          <label className="text-xs text-[#64748B] block mb-1">Country</label>
          <select
            value={selectedCountryId || ''}
            onChange={(e) => setSelectedCountryId(e.target.value ? parseInt(e.target.value, 10) : undefined)}
            className="bg-[#FFFFFF] border border-[#CBD5E1] px-3 py-1.5 text-[#0B1D33] focus:outline-none w-64"
          >
            {countries.map((c) => (
              <option key={c.country_id} value={c.country_id}>{c.country_name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-[#64748B] block mb-1">Forecast horizon</label>
          <div className="flex items-center space-x-1 bg-[#F8FAFC] p-1 border border-[#E2E8F0]">
            {[7, 30].map((h) => (
              <button
                key={h}
                onClick={() => setHorizon(h)}
                className={`px-3 py-1 transition-colors ${
                  horizon === h ? 'bg-[#0B1D33] text-white font-medium' : 'text-[#64748B] hover:text-[#0B1D33]'
                }`}
              >
                {h} days
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs text-[#64748B] block mb-1">Metric</label>
          <div className="flex items-center space-x-1 bg-[#F8FAFC] p-1 border border-[#E2E8F0]">
            {(['cases', 'deaths'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMetric(m)}
                className={`px-3 py-1 capitalize transition-colors ${
                  metric === m ? 'bg-[#FFFFFF] text-[#0B1D33] font-medium border border-[#CBD5E1]' : 'text-[#64748B] hover:text-[#0B1D33]'
                }`}
              >
                Forecast {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-[#FFFFFF] border border-[#CBD5E1] p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <h2 className="font-serif text-lg font-bold text-[#0B1D33]">
            {selectedCountryName} — {metric === 'cases' ? 'Case Forecast' : 'Death Forecast'}
          </h2>
          <span className="text-xs text-[#64748B]">Shaded area = 95% confidence bounds</span>
        </div>

        {loading ? (
          <div className="h-72 flex flex-col items-center justify-center text-xs text-[#64748B]">
            <div className="w-6 h-6 border-2 border-[#0B1D33] border-t-transparent animate-spin mb-2" />
            <p>Evaluating forecast model...</p>
          </div>
        ) : (
          <PredictionChart data={predictions} metric={metric} />
        )}
      </div>
    </div>
  );
};
