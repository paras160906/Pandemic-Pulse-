import React, { useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';

interface CountryMapPoint {
  country_id: number;
  country_name: string;
  latitude: number;
  longitude: number;
  confirmed: number;
  deaths: number;
  risk_score: string;
  vaccination_pct: number;
}

interface WorldRiskMapProps {
  countries: CountryMapPoint[];
  selectedCountryId?: number | null;
  onSelectCountry?: (country: CountryMapPoint) => void;
}

// Controller component to programmatically pan/zoom map when selected country changes
const MapFlyToController: React.FC<{ selectedCountry?: CountryMapPoint | null }> = ({ selectedCountry }) => {
  const map = useMap();
  useEffect(() => {
    if (selectedCountry && selectedCountry.latitude && selectedCountry.longitude) {
      map.flyTo([selectedCountry.latitude, selectedCountry.longitude], 4, {
        duration: 1.2
      });
    }
  }, [selectedCountry, map]);
  return null;
};

export const WorldRiskMap: React.FC<WorldRiskMapProps> = ({
  countries,
  selectedCountryId,
  onSelectCountry
}) => {
  const selectedCountry = countries.find((c) => c.country_id === selectedCountryId);

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'Critical': return '#8B2635'; // Deep red
      case 'High': return '#B5541F';     // Burnt orange
      case 'Medium': return '#C9A227';   // Amber
      case 'Low': default: return '#2E7D5B'; // Muted green
    }
  };

  return (
    <div className="w-full h-[520px] border border-[#CBD5E1] relative shadow-sm">
      <MapContainer
        center={[20, 10]}
        zoom={2.5}
        minZoom={2.5}
        maxBounds={[[-90, -180], [90, 180]]}
        maxBoundsViscosity={1.0}
        scrollWheelZoom={true}
        style={{ width: '100%', height: '100%' }}
      >
        <MapFlyToController selectedCountry={selectedCountry} />

        <TileLayer
          attribution='&copy; <a href="https://carto.com/">CartoDB</a> Dark Matter'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          noWrap={true}
          bounds={[[-90, -180], [90, 180]]}
        />

        {countries.map((c) => {
          const lat = c.latitude || 0;
          const lng = c.longitude || 0;
          if (lat === 0 && lng === 0) return null;

          const color = getRiskColor(c.risk_score);
          const isSelected = selectedCountryId === c.country_id;

          return (
            <CircleMarker
              key={c.country_id}
              center={[lat, lng]}
              radius={isSelected ? 12 : (c.risk_score === 'Critical' ? 9 : (c.risk_score === 'High' ? 7 : 5))}
              pathOptions={{
                color: isSelected ? '#FFFFFF' : color,
                fillColor: color,
                fillOpacity: isSelected ? 1.0 : 0.8,
                weight: isSelected ? 2.5 : 1
              }}
              eventHandlers={{
                click: () => onSelectCountry && onSelectCountry(c)
              }}
            >
              <Popup>
                <div className="p-1 space-y-1 font-sans text-xs">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-1 gap-4">
                    <span className="font-serif font-bold text-[#0B1D33]">{c.country_name}</span>
                    <span
                      className="text-[10px] px-1.5 py-0.5 font-bold text-white uppercase rounded-sm"
                      style={{ backgroundColor: color }}
                    >
                      {c.risk_score} Risk
                    </span>
                  </div>
                  <div className="text-xs text-[#1E293B] space-y-0.5 pt-1">
                    <p><span className="text-[#64748B]">Confirmed cases:</span> <span className="font-mono">{c.confirmed.toLocaleString()}</span></p>
                    <p><span className="text-[#64748B]">Deaths:</span> <span className="font-mono text-[#8B2635]">{c.deaths.toLocaleString()}</span></p>
                    <p><span className="text-[#64748B]">Vaccinated:</span> <span className="font-mono text-[#2E7D5B]">{c.vaccination_pct}%</span></p>
                  </div>
                  <button
                    onClick={() => onSelectCountry && onSelectCountry(c)}
                    className="w-full mt-1.5 py-1 bg-[#0B1D33] text-white text-[10px] font-medium hover:bg-[#0B1D33]/90 transition rounded-sm"
                  >
                    Inspect Country &rarr;
                  </button>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      {/* Map Legend */}
      <div className="absolute bottom-4 right-4 z-[1000] bg-[#FFFFFF] border border-[#CBD5E1] p-2.5 text-xs space-y-1 shadow-md">
        <span className="font-bold text-[#0B1D33] block text-[10px] uppercase border-b border-[#E2E8F0] pb-1">
          Risk level
        </span>
        <div className="flex items-center space-x-2"><span className="w-2.5 h-2.5 bg-[#8B2635] inline-block"/><span>Critical</span></div>
        <div className="flex items-center space-x-2"><span className="w-2.5 h-2.5 bg-[#B5541F] inline-block"/><span>High</span></div>
        <div className="flex items-center space-x-2"><span className="w-2.5 h-2.5 bg-[#C9A227] inline-block"/><span>Medium</span></div>
        <div className="flex items-center space-x-2"><span className="w-2.5 h-2.5 bg-[#2E7D5B] inline-block"/><span>Low</span></div>
      </div>
    </div>
  );
};
