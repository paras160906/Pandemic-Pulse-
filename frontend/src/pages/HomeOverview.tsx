import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, GlobalSummary, CountrySummary } from '../api';
import { WorldRiskMap } from '../maps/WorldRiskMap';
import { AlertTriangle, Search, ArrowRight, X, ChevronUp, ChevronDown } from 'lucide-react';

type SortField = 'country_name' | 'risk_score' | 'confirmed' | 'deaths' | 'vaccination_pct';

export const HomeOverview: React.FC = () => {
  const [data, setData] = useState<GlobalSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedRiskFilter, setSelectedRiskFilter] = useState<string>('ALL');

  // Interactive sorting state
  const [sortField, setSortField] = useState<SortField>('confirmed');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Interactive selected country state for in-page side drawer inspection & map flyTo
  const [selectedCountry, setSelectedCountry] = useState<CountrySummary | null>(null);

  const navigate = useNavigate();

  useEffect(() => {
    api.getGlobalSummary()
      .then((res) => {
        setData(res);
        setLoading(false);
        if (res.countries.length > 0) {
          setSelectedCountry(res.countries[0]);
        }
      })
      .catch((err) => {
        console.error('Failed to load global summary:', err);
        setError(err.message || 'Failed to fetch epidemiological data');
        setLoading(false);
      });
  }, []);

  const handleKPIClick = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const handleSortHeaderClick = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const handleCountrySelect = (c: CountrySummary) => {
    setSelectedCountry(c);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-2 text-xs text-[#64748B]">
        <div className="w-6 h-6 border-2 border-[#0B1D33] border-t-transparent animate-spin" />
        <p>Loading data...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto my-12 p-6 bg-[#FFFFFF] border border-[#8B2635]/40 text-center space-y-3">
        <AlertTriangle className="w-6 h-6 text-[#8B2635] mx-auto" />
        <h2 className="font-serif text-base font-bold text-[#0B1D33]">Unable to load data</h2>
        <p className="text-xs text-[#64748B]">{error || 'Connection failed.'}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-3 py-1 bg-[#0B1D33] text-white text-xs hover:bg-[#0B1D33]/90 transition"
        >
          Retry
        </button>
      </div>
    );
  }

  const criticalCount = data.risk_distribution['Critical'] || 0;
  const highCount = data.risk_distribution['High'] || 0;

  // Filter & sort logic
  const riskRank: Record<string, number> = { Critical: 4, High: 3, Medium: 2, Low: 1 };

  const filteredCountries = data.countries
    .filter((c) => {
      const matchesSearch = c.country_name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesRisk = selectedRiskFilter === 'ALL' || c.risk_score === selectedRiskFilter;
      return matchesSearch && matchesRisk;
    })
    .sort((a, b) => {
      let valA: number | string = a[sortField];
      let valB: number | string = b[sortField];

      if (sortField === 'risk_score') {
        valA = riskRank[a.risk_score] || 0;
        valB = riskRank[b.risk_score] || 0;
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortOrder === 'asc' ? <ChevronUp className="w-3 h-3 inline ml-1" /> : <ChevronDown className="w-3 h-3 inline ml-1" />;
  };

  return (
    <div className="space-y-10 pb-16">
      {/* Header Banner — Asymmetric layout without repetitive boxes */}
      <div className="border-b border-[#CBD5E1] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase tracking-widest font-semibold text-[#64748B] block mb-1">
            GLOBAL SURVEILLANCE
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#0B1D33] tracking-tight">
            Global Overview
          </h1>
          <p className="text-sm text-[#475569] mt-1 max-w-xl">
            Real-time public health surveillance monitoring <span className="font-mono font-bold text-[#0B1D33]">{data.countries.length}</span> nations worldwide.
          </p>
        </div>

        <div className="text-xs text-[#64748B] font-mono">
          <span className="inline-block w-2 h-2 rounded-full bg-[#2E7D5B] mr-1.5 animate-pulse" />
          Live Telemetry Active
        </div>
      </div>

      {/* Clickable Sorting KPI Strip — NO borders/fills, click re-sorts table & map */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 py-1">
        {/* Confirmed Cases */}
        <div
          onClick={() => handleKPIClick('confirmed')}
          className={`pr-4 border-r border-[#CBD5E1] cursor-pointer transition group ${
            sortField === 'confirmed' ? 'border-b-2 border-b-[#0B1D33] pb-1' : ''
          }`}
        >
          <span className="text-xs text-[#475569] block group-hover:text-[#0B1D33] transition">
            Confirmed cases {sortField === 'confirmed' && (sortOrder === 'desc' ? '▼' : '▲')}
          </span>
          <p className="text-2xl font-bold font-mono text-[#0B1D33] mt-0.5">
            {data.total_cases.toLocaleString()}
          </p>
          <span className="text-[11px] text-[#64748B]">Click to sort by cases</span>
        </div>

        {/* Deaths */}
        <div
          onClick={() => handleKPIClick('deaths')}
          className={`px-4 border-r border-[#CBD5E1] cursor-pointer transition group ${
            sortField === 'deaths' ? 'border-b-2 border-b-[#8B2635] pb-1' : ''
          }`}
        >
          <span className="text-xs text-[#475569] block group-hover:text-[#8B2635] transition">
            Deaths {sortField === 'deaths' && (sortOrder === 'desc' ? '▼' : '▲')}
          </span>
          <p className="text-2xl font-bold font-mono text-[#8B2635] mt-0.5">
            {data.total_deaths.toLocaleString()}
          </p>
          <span className="text-[11px] text-[#64748B]">CFR: <span className="font-mono">{data.global_mortality_rate}%</span></span>
        </div>

        {/* Vaccinated */}
        <div
          onClick={() => handleKPIClick('vaccination_pct')}
          className={`px-4 border-r border-[#CBD5E1] cursor-pointer transition group ${
            sortField === 'vaccination_pct' ? 'border-b-2 border-b-[#2E7D5B] pb-1' : ''
          }`}
        >
          <span className="text-xs text-[#475569] block group-hover:text-[#2E7D5B] transition">
            Vaccinated {sortField === 'vaccination_pct' && (sortOrder === 'desc' ? '▼' : '▲')}
          </span>
          <p className="text-2xl font-bold font-mono text-[#2E7D5B] mt-0.5">
            {data.global_vaccination_pct}%
          </p>
          <span className="text-[11px] font-mono text-[#64748B]">{data.total_vaccinated.toLocaleString()} doses</span>
        </div>

        {/* Critical Risk */}
        <div
          onClick={() => handleKPIClick('risk_score')}
          className={`px-4 border-r border-[#CBD5E1] cursor-pointer transition group ${
            sortField === 'risk_score' ? 'border-b-2 border-b-[#B5541F] pb-1' : ''
          }`}
        >
          <span className="text-xs text-[#475569] block group-hover:text-[#B5541F] transition">
            Critical risk {sortField === 'risk_score' && (sortOrder === 'desc' ? '▼' : '▲')}
          </span>
          <p className="text-2xl font-bold font-mono text-[#B5541F] mt-0.5">
            {criticalCount + highCount}
          </p>
          <span className="text-[11px] text-[#64748B]">{criticalCount} critical, {highCount} high</span>
        </div>

        {/* Population */}
        <div className="pl-4">
          <span className="text-xs text-[#475569] block">Population</span>
          <p className="text-2xl font-bold font-mono text-[#0B1D33] mt-0.5">
            {(data.total_population / 1e9).toFixed(2)}B
          </p>
          <span className="text-[11px] text-[#64748B]">Monitored sample</span>
        </div>
      </div>

      {/* Dominant Asymmetric Centerpiece Map & In-Page Inspection Drawer Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Dominant Map (Cols 1-8 on desktop) */}
        <div className="lg:col-span-8 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold text-[#0B1D33]">
              Global Risk Map
            </h2>
            <span className="text-xs text-[#64748B]">Click country marker to inspect live panel</span>
          </div>
          <WorldRiskMap
            countries={data.countries}
            selectedCountryId={selectedCountry?.country_id}
            onSelectCountry={handleCountrySelect}
          />
        </div>

        {/* Interactive Side Inspection Drawer (Cols 9-12 on desktop) */}
        <div className="lg:col-span-4 bg-[#FFFFFF] border border-[#CBD5E1] p-5 space-y-4 shadow-sm">
          {selectedCountry ? (
            <>
              <div className="flex items-start justify-between border-b border-[#E2E8F0] pb-3">
                <div>
                  <span className="text-[10px] uppercase font-mono text-[#64748B] tracking-wider block">
                    Selected Jurisdiction
                  </span>
                  <h3 className="font-serif font-bold text-2xl text-[#0B1D33]">
                    {selectedCountry.country_name}
                  </h3>
                </div>
                <span
                  className={`px-2 py-0.5 text-xs font-bold border rounded-sm ${
                    selectedCountry.risk_score === 'Critical' ? 'bg-[#8B2635]/10 text-[#8B2635] border-[#8B2635]/30' :
                    selectedCountry.risk_score === 'High' ? 'bg-[#B5541F]/10 text-[#B5541F] border-[#B5541F]/30' :
                    selectedCountry.risk_score === 'Medium' ? 'bg-[#C9A227]/10 text-[#C9A227] border-[#C9A227]/30' :
                    'bg-[#2E7D5B]/10 text-[#2E7D5B] border-[#2E7D5B]/30'
                  }`}
                >
                  {selectedCountry.risk_score} Risk
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5">
                  <span className="text-[#64748B] block">Confirmed cases</span>
                  <p className="text-xl font-bold font-mono text-[#0B1D33]">{selectedCountry.confirmed.toLocaleString()}</p>
                </div>

                <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5">
                  <span className="text-[#64748B] block">Mortality</span>
                  <p className="text-xl font-bold font-mono text-[#8B2635]">{selectedCountry.deaths.toLocaleString()}</p>
                  <span className="text-[11px] font-mono text-[#8B2635]">
                    CFR: {((selectedCountry.deaths / (selectedCountry.confirmed || 1)) * 100).toFixed(2)}%
                  </span>
                </div>

                <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] space-y-0.5">
                  <span className="text-[#64748B] block">Vaccination coverage</span>
                  <p className="text-xl font-bold font-mono text-[#2E7D5B]">{selectedCountry.vaccination_pct}%</p>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => navigate(`/country/${selectedCountry.country_id}`)}
                  className="w-full py-2 bg-[#0B1D33] text-white text-xs font-medium hover:bg-[#0B1D33]/90 transition flex items-center justify-center space-x-2"
                >
                  <span>Open Full Deep-Dive Analysis</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-xs text-[#64748B]">
              Select a country on the map or table to inspect live metrics.
            </div>
          )}
        </div>
      </div>

      {/* Interactive Directory Table Section with Sortable Headers & Map Pan Sync */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#CBD5E1] pb-3">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#0B1D33]">
              Countries
            </h2>
            <span className="text-xs text-[#64748B]">Click row to pan map & inspect details</span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-2" />
              <input
                type="text"
                placeholder="Search country..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-sm pl-8 pr-3 py-1 text-xs text-[#0B1D33] focus:outline-none focus:border-[#0B1D33] w-48 sm:w-64"
              />
            </div>

            <select
              value={selectedRiskFilter}
              onChange={(e) => setSelectedRiskFilter(e.target.value)}
              className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-sm px-2.5 py-1 text-xs text-[#0B1D33] focus:outline-none"
            >
              <option value="ALL">All risk levels</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        {/* Clean table with sortable column headers & active row highlighting */}
        <div className="bg-[#FFFFFF] border border-[#CBD5E1] shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F1F5F9] text-[#475569] font-medium border-b border-[#CBD5E1] text-xs select-none">
                <tr>
                  <th
                    onClick={() => handleSortHeaderClick('country_name')}
                    className="py-2.5 px-3 cursor-pointer hover:text-[#0B1D33]"
                  >
                    Country {getSortIcon('country_name')}
                  </th>
                  <th
                    onClick={() => handleSortHeaderClick('risk_score')}
                    className="py-2.5 px-3 cursor-pointer hover:text-[#0B1D33]"
                  >
                    Risk level {getSortIcon('risk_score')}
                  </th>
                  <th
                    onClick={() => handleSortHeaderClick('confirmed')}
                    className="py-2.5 px-3 cursor-pointer hover:text-[#0B1D33]"
                  >
                    Confirmed cases {getSortIcon('confirmed')}
                  </th>
                  <th
                    onClick={() => handleSortHeaderClick('deaths')}
                    className="py-2.5 px-3 cursor-pointer hover:text-[#0B1D33]"
                  >
                    Deaths {getSortIcon('deaths')}
                  </th>
                  <th
                    onClick={() => handleSortHeaderClick('vaccination_pct')}
                    className="py-2.5 px-3 cursor-pointer hover:text-[#0B1D33]"
                  >
                    Vaccinated {getSortIcon('vaccination_pct')}
                  </th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredCountries.slice(0, 15).map((c) => {
                  const isSelected = selectedCountry?.country_id === c.country_id;
                  const riskStyle =
                    c.risk_score === 'Critical' ? 'bg-[#8B2635]/10 text-[#8B2635] border-[#8B2635]/30' :
                    c.risk_score === 'High' ? 'bg-[#B5541F]/10 text-[#B5541F] border-[#B5541F]/30' :
                    c.risk_score === 'Medium' ? 'bg-[#C9A227]/10 text-[#C9A227] border-[#C9A227]/30' :
                    'bg-[#2E7D5B]/10 text-[#2E7D5B] border-[#2E7D5B]/30';

                  return (
                    <tr
                      key={c.country_id}
                      onClick={() => handleCountrySelect(c)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#3D5A73]/15 font-semibold' : 'hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-serif font-bold text-[#0B1D33]">
                        {c.country_name}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 text-[10px] font-bold border rounded-sm ${riskStyle}`}>
                          {c.risk_score}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[#0B1D33]">
                        {c.confirmed.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[#8B2635]">
                        {c.deaths.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[#2E7D5B]">
                        {c.vaccination_pct}%
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/country/${c.country_id}`);
                          }}
                          className="p-1 text-[#64748B] hover:text-[#0B1D33] transition"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredCountries.length > 15 && (
            <div className="p-2.5 bg-[#F8FAFC] text-center text-xs text-[#64748B] border-t border-[#CBD5E1]">
              Showing top 15 of {filteredCountries.length} countries. Click column headers to re-sort.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
