"use client";

import React, { useEffect, useState } from "react";

export default function IndiaFuelPricesWidget() {
  const [states, setStates] = useState<string[]>([]);
  const [selectedState, setSelectedState] = useState("");
  const [districts, setDistricts] = useState<string[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [priceData, setPriceData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadStates = async () => {
      try {
        const res = await fetch("/api/fuel-india?path=/states");
        if (!res.ok) throw new Error("Failed to load states");
        const data = await res.json();
        const list = Array.isArray(data?.states)
          ? data.states
          : Array.isArray(data)
          ? data
          : [];
        setStates(list);
      } catch {
        setError("Unable to load states from India Fuel Price API.");
      }
    };
    loadStates();
  }, []);

  const handleStateChange = async (state: string) => {
    setSelectedState(state);
    setSelectedDistrict("");
    setDistricts([]);
    setPriceData(null);
    setError("");
    if (!state) return;

    setLoading(true);
    try {
      const [distRes, priceRes] = await Promise.all([
        fetch(`/api/fuel-india?path=/${encodeURIComponent(state)}/districts`),
        fetch(`/api/fuel-india?path=/price/${encodeURIComponent(state)}`),
      ]);
      if (distRes.ok) {
        const distData = await distRes.json();
        const list = Array.isArray(distData?.districts)
          ? distData.districts
          : Array.isArray(distData)
          ? distData
          : [];
        setDistricts(list);
      }
      if (priceRes.ok) {
        const pData = await priceRes.json();
        setPriceData(pData);
      }
    } catch {
      setError("Failed to fetch districts or state fuel prices.");
    } finally {
      setLoading(false);
    }
  };

  const handleDistrictChange = async (district: string) => {
    setSelectedDistrict(district);
    setError("");
    if (!selectedState) return;

    setLoading(true);
    try {
      const path = district
        ? `/price/${encodeURIComponent(selectedState)}/${encodeURIComponent(district)}`
        : `/price/${encodeURIComponent(selectedState)}`;
      const res = await fetch(`/api/fuel-india?path=${encodeURIComponent(path)}`);
      if (!res.ok) throw new Error("Failed to fetch fuel prices");
      const data = await res.json();
      setPriceData(data);
    } catch {
      setError("Failed to fetch district fuel prices.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm mb-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Live India Fuel Prices (State &amp; District)
          </h3>
          <p className="text-xs text-slate-500">
            Powered by fuelprice-api-india
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedState}
            onChange={(e) => handleStateChange(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
          >
            <option value="">Select State</option>
            {states.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            value={selectedDistrict}
            onChange={(e) => handleDistrictChange(e.target.value)}
            disabled={!selectedState || districts.length === 0}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          >
            <option value="">All Districts</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      {loading && (
        <div className="text-xs text-slate-500">Loading live fuel prices...</div>
      )}

      {!loading && priceData && (
        <pre className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-3 overflow-x-auto max-h-60 text-slate-800">
          {JSON.stringify(priceData, null, 2)}
        </pre>
      )}
    </div>
  );
}
