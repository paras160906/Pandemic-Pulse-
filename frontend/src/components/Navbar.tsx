import React from 'react';
import { NavLink } from 'react-router-dom';
import { Activity, Globe, TrendingUp, Sparkles, GitCompare, RefreshCw } from 'lucide-react';

export const Navbar: React.FC = () => {
  const navItems = [
    { to: '/', label: 'Overview', icon: Globe },
    { to: '/country', label: 'Country Analysis', icon: Activity },
    { to: '/trends', label: 'Trend Analysis', icon: TrendingUp },
    { to: '/predictions', label: 'Predictions', icon: Sparkles },
    { to: '/compare', label: 'Compare', icon: GitCompare },
  ];

  return (
    <header className="bg-[#0B1D33] text-[#F7F8F6] sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
        
        {/* Brand header */}
        <div className="flex items-center space-x-3">
          <div className="w-6 h-6 bg-[#3D5A73]/30 flex items-center justify-center rounded-sm">
            <Activity className="w-3.5 h-3.5 text-[#F7F8F6]" />
          </div>
          <div>
            <span className="font-serif text-lg font-bold text-[#F7F8F6]">
              Pandemic Pulse
            </span>
          </div>
        </div>

        {/* Normal case navigation items */}
        <nav className="hidden md:flex items-center space-x-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center space-x-1.5 px-3 py-1.5 text-xs font-normal transition-colors rounded-sm ${
                    isActive
                      ? 'bg-[#3D5A73]/40 text-[#F7F8F6] font-medium'
                      : 'text-[#F7F8F6]/70 hover:text-[#F7F8F6] hover:bg-[#3D5A73]/20'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Plain Refresh Button */}
        <button
          onClick={() => window.location.reload()}
          className="flex items-center space-x-1.5 bg-[#3D5A73]/30 hover:bg-[#3D5A73]/50 text-[#F7F8F6] px-2.5 py-1 rounded-sm text-xs font-normal transition"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Refresh Data</span>
        </button>

      </div>
    </header>
  );
};

export default Navbar;
