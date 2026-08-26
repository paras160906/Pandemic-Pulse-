import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { PredictionRecord } from '../api';

interface PredictionChartProps {
  data: PredictionRecord[];
  metric?: 'cases' | 'deaths';
}

export const PredictionChart: React.FC<PredictionChartProps> = ({ data, metric = 'cases' }) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-[#3D5A73] font-mono text-xs">
        No Prophet prediction telemetry calculated for this horizon.
      </div>
    );
  }

  const formattedData = data.map((d) => ({
    date: d.date,
    country_name: d.country_name,
    predicted: metric === 'cases' ? d.predicted_cases : d.predicted_deaths,
    lower: metric === 'cases' ? Math.max(0, d.cases_bounds.lower) : Math.max(0, d.deaths_bounds.lower),
    upper: metric === 'cases' ? d.cases_bounds.upper : d.deaths_bounds.upper,
    confidence: d.confidence
  }));

  return (
    <div className="w-full h-80 bg-[#0B1D33] p-2 border border-[#3D5A73]/20">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={formattedData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="predictionGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={metric === 'cases' ? "#3D5A73" : "#8B2635"} stopOpacity={0.4}/>
              <stop offset="95%" stopColor={metric === 'cases' ? "#3D5A73" : "#8B2635"} stopOpacity={0.05}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="2 2" stroke="#132B47" />
          <XAxis dataKey="date" stroke="#3D5A73" tick={{ fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
          <YAxis stroke="#3D5A73" tick={{ fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
          <Tooltip
            contentStyle={{ backgroundColor: '#0F243D', borderColor: 'rgba(61, 90, 115, 0.4)', color: '#F7F8F6', fontSize: '11px', fontFamily: 'IBM Plex Mono' }}
            formatter={(value: any, name: string) => [
              typeof value === 'number' ? value.toLocaleString() : value,
              name
            ]}
          />
          <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'IBM Plex Mono' }} />
          
          <Area
            type="monotone"
            dataKey="upper"
            name="95% Upper Confidence Bound"
            stroke="transparent"
            fill="url(#predictionGrad)"
          />
          
          <Line
            type="monotone"
            dataKey="predicted"
            name={metric === 'cases' ? 'Prophet Case Forecast' : 'Prophet Mortality Forecast'}
            stroke={metric === 'cases' ? "#3D5A73" : "#8B2635"}
            strokeWidth={2}
            dot={{ r: 3, fill: metric === 'cases' ? "#3D5A73" : "#8B2635" }}
          />

          <Line
            type="monotone"
            dataKey="lower"
            name="95% Lower Confidence Bound"
            stroke="#3D5A73"
            strokeDasharray="3 3"
            strokeWidth={1}
            dot={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};
