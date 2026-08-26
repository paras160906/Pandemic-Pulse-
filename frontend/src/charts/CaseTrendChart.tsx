import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { TimelineRecord } from '../api';

interface CaseTrendChartProps {
  data: TimelineRecord[];
  metric?: 'cases' | 'deaths' | 'rolling' | 'vaccination';
}

export const CaseTrendChart: React.FC<CaseTrendChartProps> = ({ data, metric = 'cases' }) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-[#64748B] text-xs">
        No trend data available for this selection.
      </div>
    );
  }

  return (
    <div className="w-full h-80 bg-[#FFFFFF] p-2 border border-[#E2E8F0]">
      <ResponsiveContainer width="100%" height="100%">
        {metric === 'rolling' ? (
          <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="2 2" stroke="#F1F5F9" />
            <XAxis dataKey="date" stroke="#64748B" tick={{ fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
            <YAxis stroke="#64748B" tick={{ fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
            <Tooltip
              contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#CBD5E1', color: '#0B1D33', fontSize: '11px', fontFamily: 'IBM Plex Mono' }}
            />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
            <Line type="monotone" dataKey="cases_rolling_7d" name="7-Day Rolling Average Cases" stroke="#0B1D33" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="deaths_rolling_7d" name="7-Day Rolling Average Deaths" stroke="#8B2635" strokeWidth={1.5} dot={false} />
          </LineChart>
        ) : metric === 'deaths' ? (
          <AreaChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="deathsGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8B2635" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#8B2635" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="2 2" stroke="#F1F5F9" />
            <XAxis dataKey="date" stroke="#64748B" tick={{ fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
            <YAxis stroke="#64748B" tick={{ fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
            <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#CBD5E1', color: '#0B1D33', fontSize: '11px', fontFamily: 'IBM Plex Mono' }} />
            <Area type="monotone" dataKey="deaths" name="Deaths" stroke="#8B2635" fillOpacity={1} fill="url(#deathsGrad)" />
          </AreaChart>
        ) : metric === 'vaccination' ? (
          <AreaChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="vaxGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2E7D5B" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#2E7D5B" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="2 2" stroke="#F1F5F9" />
            <XAxis dataKey="date" stroke="#64748B" tick={{ fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
            <YAxis stroke="#64748B" tick={{ fontSize: 10, fontFamily: 'IBM Plex Mono' }} unit="%" />
            <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#CBD5E1', color: '#0B1D33', fontSize: '11px', fontFamily: 'IBM Plex Mono' }} />
            <Area type="monotone" dataKey="vaccination_pct" name="Vaccinated %" stroke="#2E7D5B" fillOpacity={1} fill="url(#vaxGrad)" />
          </AreaChart>
        ) : (
          <AreaChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="casesGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0B1D33" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#0B1D33" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="2 2" stroke="#F1F5F9" />
            <XAxis dataKey="date" stroke="#64748B" tick={{ fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
            <YAxis stroke="#64748B" tick={{ fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
            <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#CBD5E1', color: '#0B1D33', fontSize: '11px', fontFamily: 'IBM Plex Mono' }} />
            <Area type="monotone" dataKey="confirmed" name="Confirmed Cases" stroke="#0B1D33" fillOpacity={1} fill="url(#casesGrad)" />
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
};
