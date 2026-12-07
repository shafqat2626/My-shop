import React, { useState } from 'react';
import { MapPin, Navigation } from 'lucide-react';
import { LocationValue } from '../../types/database';

interface LocationFieldProps {
  value?: LocationValue | string;
  onChange: (val: LocationValue) => void;
}

export const LocationField: React.FC<LocationFieldProps> = ({ value, onChange }) => {
  const parsed: LocationValue =
    typeof value === 'object' && value !== null && 'lat' in value
      ? value
      : { lat: 0, lng: 0, label: '' };

  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const captureGps = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported in this browser.');
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
          label: parsed.label || 'Current GPS',
        });
        setLocating(false);
      },
      (err) => {
        setError(err.message || 'Location permission denied.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <input
          type="number"
          step="0.0001"
          placeholder="Latitude"
          value={parsed.lat || ''}
          onChange={(e) =>
            onChange({ ...parsed, lat: Number(e.target.value) || 0 })
          }
          className="px-3 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
        />
        <input
          type="number"
          step="0.0001"
          placeholder="Longitude"
          value={parsed.lng || ''}
          onChange={(e) =>
            onChange({ ...parsed, lng: Number(e.target.value) || 0 })
          }
          className="px-3 py-2 text-sm font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
        />
        <input
          type="text"
          placeholder="Location label"
          value={parsed.label || ''}
          onChange={(e) => onChange({ ...parsed, label: e.target.value })}
          className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={captureGps}
          disabled={locating}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-teal-900/60 transition-colors"
        >
          <Navigation className="w-3.5 h-3.5" />
          {locating ? 'Locating...' : 'Capture GPS'}
        </button>
        {(parsed.lat !== 0 || parsed.lng !== 0) && (
          <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-teal-600" />
            {parsed.lat.toFixed(4)}, {parsed.lng.toFixed(4)}
          </span>
        )}
      </div>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
};
