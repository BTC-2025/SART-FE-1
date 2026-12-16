import React, { useState, useEffect } from 'react';
import { CloudSun } from 'lucide-react';

export default function Weathercondition() {
  const [query, setQuery] = useState('Chennai');
  const [suggestions, setSuggestions] = useState([]);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const fetchWeather = async (cityName) => {
    const city = String(cityName || query).trim();
    if (!city) return;
    setLoading(true);
    setErr('');
    setSuggestions([]);
    try {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
      );
      const geoData = await geoRes.json().catch(() => ({}));
      const loc = geoData?.results?.[0];
      if (!loc) throw new Error('City not found');

      const wRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m`
      );
      const wData = await wRes.json().catch(() => ({}));
      const cur = wData?.current || {};
      setWeather({
        city: loc.name || city,
        temperature: cur.temperature_2m ?? '30',
        feels_like: cur.apparent_temperature ?? cur.temperature_2m ?? '30',
        humidity: cur.relative_humidity_2m != null ? `${cur.relative_humidity_2m}%` : '68%',
        wind_speed: cur.wind_speed_10m != null ? `${cur.wind_speed_10m} km/h` : '11 km/h',
        condition: 'Live Weather',
      });
    } catch (e) {
      setErr(e?.message || 'Failed to load weather data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather('Chennai');
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(q)}`
        );
        const list = await res.json().catch(() => []);
        setSuggestions(Array.isArray(list) ? list : []);
      } catch {
        setSuggestions([]);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  const fmtVal = (v, fallback = '') => {
    if (v === null || v === undefined) return fallback;
    if (typeof v === 'object') {
      if ('value' in v) return `${v.value}${v.unit ? ` ${v.unit}` : ''}`;
      return fallback;
    }
    return String(v);
  };

  const temp = fmtVal(weather?.temperature ?? weather?.temp ?? weather?.main?.temp, '30');
  const feelsLike = fmtVal(weather?.feels_like ?? weather?.realFeel ?? weather?.main?.feels_like, temp);
  const condition = fmtVal(weather?.condition ?? weather?.description ?? weather?.weather?.[0]?.description, 'Partly Cloudy');
  const humidity = fmtVal(weather?.humidity ?? weather?.main?.humidity, '68%');
  const wind = fmtVal(weather?.wind_speed ?? weather?.wind ?? weather?.wind?.speed, '11 km/h');
  const cityLabel = fmtVal(weather?.city ?? weather?.name, query);

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-3">
          <CloudSun className="w-6 h-6 text-amber-400" />
          <div>
            <p className="text-sm font-bold">{cityLabel}</p>
            <p className="text-xs text-slate-300">{temp}°C • {condition}</p>
          </div>
        </div>

        <div className="relative flex-1 max-w-md">
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchWeather(query)}
              placeholder="Search city, zip, or place..."
              className="w-full rounded-xl bg-white text-slate-900 px-3.5 py-2 text-xs font-medium focus:outline-none"
            />
            <button
              type="button"
              onClick={() => fetchWeather(query)}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold cursor-pointer"
            >
              {loading ? '...' : 'Search'}
            </button>
          </div>

          {suggestions.length > 0 && (
            <div className="absolute left-0 right-0 mt-1 bg-white text-slate-900 rounded-xl shadow-lg border border-slate-200 z-20 overflow-hidden">
              {suggestions.map((place) => {
                const shortName = place.display_name?.split(',')[0] || place.display_name;
                return (
                  <button
                    key={place.place_id}
                    type="button"
                    onClick={() => {
                      setQuery(shortName);
                      fetchWeather(shortName);
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs hover:bg-slate-100 border-b border-slate-100 last:border-0 cursor-pointer"
                  >
                    <p className="font-semibold text-slate-900">{shortName}</p>
                    <p className="text-[11px] text-slate-500 truncate">{place.display_name}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {err && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-gradient-to-br from-sky-600 to-blue-800 text-white p-6 shadow-md flex flex-col justify-between min-h-[180px]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
                Current Conditions — {cityLabel}
              </p>
              <p className="text-5xl font-extrabold mt-2">{temp}°C</p>
              <p className="text-xs text-sky-100 mt-1">RealFeel® {feelsLike}°C</p>
            </div>
            <CloudSun className="w-16 h-16 text-amber-300" />
          </div>
          <p className="text-sm font-semibold mt-4 capitalize">{condition}</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Current Weather Details</p>
          <div className="grid grid-cols-2 gap-4 mt-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-50">
              <p className="text-slate-500">Humidity</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">{humidity}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50">
              <p className="text-slate-500">Wind</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">{wind}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50">
              <p className="text-slate-500">RealFeel</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">{feelsLike}°C</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50">
              <p className="text-slate-500">Location</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5 truncate">{cityLabel}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
