import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { HomeOverview } from './pages/HomeOverview';
import { CountryDeepDive } from './pages/CountryDeepDive';
import { TrendAnalysis } from './pages/TrendAnalysis';
import { Predictions } from './pages/Predictions';
import { CompareCountries } from './pages/CompareCountries';
import { Activity } from 'lucide-react';

export const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950">
      {/* Navigation Header */}
      <Navbar />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Routes>
          <Route path="/" element={<HomeOverview />} />
          <Route path="/country" element={<CountryDeepDive />} />
          <Route path="/country/:id" element={<CountryDeepDive />} />
          <Route path="/trends" element={<TrendAnalysis />} />
          <Route path="/predictions" element={<Predictions />} />
          <Route path="/compare" element={<CompareCountries />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900/80 border-t border-slate-800 py-6 text-slate-400 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            <span className="font-bold text-slate-200">Pandemic Pulse Platform</span>
            <span>— Big Data Public Health Intelligence</span>
          </div>
          <p className="text-slate-500">
            Powered by PySpark, PostgreSQL, FastAPI, scikit-learn & Facebook Prophet
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
