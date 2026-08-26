import React, { useEffect, useState } from 'react';
import { api, CountryDetail, CountrySummary } from '../api';
import { Trash2 } from 'lucide-react';

export const CompareCountries: React.FC = () => {
  const [countriesList, setCountriesList] = useState<CountrySummary[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([1, 2]);
  const [comparedData, setComparedData] = useState<CountryDetail[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    api.getCountries()
      .then((res) => {
        setCountriesList(res);
        if (res.length >= 2) setSelectedIds([res[0].country_id, res[1].country_id]);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (selectedIds.length === 0) {
      setComparedData([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    api.getComparison(selectedIds)
      .then((res) => {
        setComparedData(res);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to compare countries:', err);
        setLoading(false);
      });
  }, [selectedIds]);

  const addCountry = (id: number) => {
    if (!selectedIds.includes(id) && selectedIds.length < 4) {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const removeCountry = (id: number) => {
    if (selectedIds.length > 1) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="border-b border-[#CBD5E1] pb-4">
        <span className="text-[10px] uppercase tracking-widest font-semibold text-[#64748B] block mb-1">
          COMPARATIVE BENCHMARKING
        </span>
        <h1 className="font-serif text-3xl font-bold text-[#0B1D33] tracking-tight">
          Compare Countries
        </h1>
        <p className="text-sm text-[#475569] mt-1">
          Side-by-side metric comparison for up to 4 countries.
        </p>
      </div>

      <div className="bg-[#FFFFFF] border border-[#CBD5E1] p-4 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-[#475569]">
            Selected ({selectedIds.length}/4 max)
          </span>
          {selectedIds.length < 4 && (
            <select
              onChange={(e) => {
                if (e.target.value) addCountry(parseInt(e.target.value, 10));
                e.target.value = '';
              }}
              className="bg-[#FFFFFF] border border-[#CBD5E1] px-3 py-1 text-xs text-[#0B1D33] focus:outline-none"
            >
              <option value="">+ Add country</option>
              {countriesList
                .filter((c) => !selectedIds.includes(c.country_id))
                .map((c) => (
                  <option key={c.country_id} value={c.country_id}>
                    {c.country_name}
                  </option>
                ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {selectedIds.map((id) => {
            const countryName = countriesList.find((c) => c.country_id === id)?.country_name || `ID ${id}`;
            return (
              <div
                key={id}
                className="flex items-center space-x-2 bg-[#F8FAFC] border border-[#CBD5E1] px-2.5 py-1 text-xs text-[#0B1D33]"
              >
                <span>{countryName}</span>
                {selectedIds.length > 1 && (
                  <button
                    onClick={() => removeCountry(id)}
                    className="text-[#64748B] hover:text-[#8B2635] transition"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="h-64 flex flex-col items-center justify-center text-xs text-[#64748B]">
          <div className="w-6 h-6 border-2 border-[#0B1D33] border-t-transparent animate-spin mb-2" />
          <p>Assembling comparison matrix...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {comparedData.map((item) => {
            const riskBadgeClass =
              item.risk_classification?.risk_score === 'Critical' ? 'bg-[#8B2635]/10 text-[#8B2635] border-[#8B2635]/30' :
              item.risk_classification?.risk_score === 'High' ? 'bg-[#B5541F]/10 text-[#B5541F] border-[#B5541F]/30' :
              item.risk_classification?.risk_score === 'Medium' ? 'bg-[#C9A227]/10 text-[#C9A227] border-[#C9A227]/30' :
              'bg-[#2E7D5B]/10 text-[#2E7D5B] border-[#2E7D5B]/30';

            return (
              <div
                key={item.country_id}
                className="bg-[#FFFFFF] border border-[#CBD5E1] p-4 space-y-4 flex flex-col justify-between"
              >
                <div className="border-b border-[#E2E8F0] pb-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif font-bold text-lg text-[#0B1D33]">{item.country_name}</h3>
                    <span className={`px-2 py-0.5 text-[10px] font-bold border rounded-sm ${riskBadgeClass}`}>
                      {item.risk_classification?.risk_score}
                    </span>
                  </div>
                  <span className="text-xs text-[#64748B] block">
                    Region: {item.region || 'Global'}
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="p-2 bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
                    <span className="text-[#64748B]">Population</span>
                    <span className="font-mono font-bold text-[#0B1D33]">{item.population ? (item.population / 1e6).toFixed(2) + 'M' : 'N/A'}</span>
                  </div>
                  <div className="p-2 bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
                    <span className="text-[#64748B]">Confirmed cases</span>
                    <span className="font-mono font-bold text-[#0B1D33]">{item.metrics.confirmed.toLocaleString()}</span>
                  </div>
                  <div className="p-2 bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
                    <span className="text-[#64748B]">Deaths</span>
                    <span className="font-mono font-bold text-[#8B2635]">{item.metrics.deaths.toLocaleString()}</span>
                  </div>
                  <div className="p-2 bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
                    <span className="text-[#64748B]">CFR</span>
                    <span className="font-mono font-bold text-[#8B2635]">{item.metrics.mortality_rate}%</span>
                  </div>
                  <div className="p-2 bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
                    <span className="text-[#64748B]">Vaccinated</span>
                    <span className="font-mono font-bold text-[#2E7D5B]">{item.metrics.vaccination_pct}%</span>
                  </div>
                  <div className="p-2 bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between">
                    <span className="text-[#64748B]">Hospital beds / 1k</span>
                    <span className="font-mono font-bold text-[#0B1D33]">{item.hospital?.hospital_beds || 2.5}</span>
                  </div>
                </div>

                <div>
                  <a
                    href={`/country/${item.country_id}`}
                    className="block text-center py-1.5 bg-[#F8FAFC] border border-[#CBD5E1] text-[#0B1D33] text-xs font-medium hover:bg-[#E2E8F0] transition"
                  >
                    View Country Analysis &rarr;
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
