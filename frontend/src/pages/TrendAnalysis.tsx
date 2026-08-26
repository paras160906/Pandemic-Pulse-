import React, { useEffect, useState } from 'react';
import { api, CountrySummary, TimelineRecord } from '../api';
import { CaseTrendChart } from '../charts/CaseTrendChart';

export const TrendAnalysis: React.FC = () => {
  const [countries, setCountries] = useState<CountrySummary[]>([]);
  const [selectedCountryId, setSelectedCountryId] = useState<number>(1);
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [metric, setMetric] = useState<'cases' | 'deaths' | 'rolling' | 'vaccination'>('cases');
  const [timeline, setTimeline] = useState<TimelineRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    api.getCountries()
      .then((res) => {
        setCountries(res);
        if (res.length > 0) setSelectedCountryId(res[0].country_id);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (!selectedCountryId) return;
    setLoading(true);
    api.getTimeline(selectedCountryId, granularity)
      .then((res) => {
        setTimeline(res);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load timeline:', err);
        setLoading(false);
      });
  }, [selectedCountryId, granularity]);

  const selectedCountryName = countries.find((c) => c.country_id === selectedCountryId)?.country_name || 'Country';

  return (
    <div className="space-y-8 pb-12">
      <div className="border-b border-[#CBD5E1] pb-4">
        <span className="text-[10px] uppercase tracking-widest font-semibold text-[#64748B] block mb-1">
          LONGITUDINAL DATA
        </span>
        <h1 className="font-serif text-3xl font-bold text-[#0B1D33] tracking-tight">
          Trend Analysis
        </h1>
      </div>

      <div className="bg-[#FFFFFF] border border-[#CBD5E1] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs">
        <div>
          <label className="text-xs text-[#64748B] block mb-1">Country</label>
          <select
            value={selectedCountryId}
            onChange={(e) => setSelectedCountryId(parseInt(e.target.value, 10))}
            className="bg-[#FFFFFF] border border-[#CBD5E1] px-3 py-1.5 text-[#0B1D33] focus:outline-none w-64"
          >
            {countries.map((c) => (
              <option key={c.country_id} value={c.country_id}>{c.country_name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-[#64748B] block mb-1">Granularity</label>
          <div className="flex items-center space-x-1 bg-[#F8FAFC] p-1 border border-[#E2E8F0]">
            {(['daily', 'weekly', 'monthly'] as const).map((g) => (
              <button
                key={g}
                onClick={() => setGranularity(g)}
                className={`px-3 py-1 capitalize transition-colors ${
                  granularity === g
                    ? 'bg-[#FFFFFF] text-[#0B1D33] font-medium border border-[#CBD5E1]'
                    : 'text-[#64748B] hover:text-[#0B1D33]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs text-[#64748B] block mb-1">Metric</label>
          <div className="flex items-center space-x-1 bg-[#F8FAFC] p-1 border border-[#E2E8F0]">
            {(['cases', 'deaths', 'rolling', 'vaccination'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMetric(m)}
                className={`px-3 py-1 capitalize transition-colors ${
                  metric === m
                    ? 'bg-[#0B1D33] text-white font-medium'
                    : 'text-[#64748B] hover:text-[#0B1D33]'
                }`}
              >
                {m === 'rolling' ? '7-Day Rolling' : m}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-[#FFFFFF] border border-[#CBD5E1] p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <h2 className="font-serif text-lg font-bold text-[#0B1D33]">
            {selectedCountryName} — {metric} ({granularity})
          </h2>
          <span className="font-mono text-xs text-[#64748B]">Data points: {timeline.length}</span>
        </div>

        {loading ? (
          <div className="h-72 flex flex-col items-center justify-center text-xs text-[#64748B]">
            <div className="w-6 h-6 border-2 border-[#0B1D33] border-t-transparent animate-spin mb-2" />
            <p>Loading timeline...</p>
          </div>
        ) : (
          <CaseTrendChart data={timeline} metric={metric} />
        )}
      </div>
    </div>
  );
};
