import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";

const BASE_API =
  typeof window !== "undefined" &&
  window.location.hostname === "localhost" &&
  window.location.port !== "3005"
    ? "http://localhost:3005/api"
    : "/api";

export default function MetroManager({ isSuperAdmin = false }) {
  const [cities, setCities] = useState([]);
  const [selectedCityId, setSelectedCityId] = useState("");
  const [bookings, setBookings] = useState([]);
  const [bookingCityFilter, setBookingCityFilter] = useState("All");
  const [bookingStatusFilter, setBookingStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);

  const [cityForm, setCityForm] = useState({ name: "", shortName: "", operatingHours: "06:00 AM - 11:00 PM" });
  const [stationForm, setStationForm] = useState({ name: "", line: "", platform: 1, isInterchange: false });
  const [editingStationId, setEditingStationId] = useState(null);
  const [fareForm, setFareForm] = useState({
    originId: "",
    destId: "",
    singleFare: 30,
    returnFare: 57,
    originPlatform: 1,
    requiresChange: false,
    interchangeStation: "",
    switchToLine: "",
    switchToPlatform: 1,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const requests = [fetch(`${BASE_API}/metro/cities`, { cache: "no-store" })];
      if (isSuperAdmin) {
        const params = new URLSearchParams();
        if (bookingCityFilter !== "All") params.set("city", bookingCityFilter);
        if (bookingStatusFilter !== "All") params.set("status", bookingStatusFilter);
        requests.push(fetch(`${BASE_API}/superadmin/metro/bookings?${params.toString()}`, { cache: "no-store" }));
      }
      const responses = await Promise.all(requests);
      const cityData = await responses[0].json();
      const list = Array.isArray(cityData.cities) ? cityData.cities : [];
      setCities(list);
      if (!selectedCityId && list.length > 0) {
        setSelectedCityId(list[0].id);
      }
      if (isSuperAdmin && responses[1]) {
        const bookData = await responses[1].json();
        setBookings(Array.isArray(bookData.bookings) ? bookData.bookings : []);
      }
    } catch {
      toast.error("Failed to load Metro data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [isSuperAdmin, bookingCityFilter, bookingStatusFilter]);

  const selectedCity = cities.find((c) => c.id === selectedCityId) || cities[0] || null;
  const isLocked = false;

  const handleAddCity = async (e) => {
    e.preventDefault();
    if (!cityForm.name.trim()) {
      toast.error("Enter Metro city name.");
      return;
    }
    const res = await fetch(`${BASE_API}/admin/metro/cities`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cityForm),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      toast.error(data.message || "Failed to add city.");
      return;
    }
    toast.success(`City ${data.city.name} added.`);
    setCityForm({ name: "", shortName: "", operatingHours: "06:00 AM - 11:00 PM" });
    setSelectedCityId(data.city.id);
    loadData();
  };

  const handleToggleMode = async (cityId, nextMode) => {
    const res = await fetch(`${BASE_API}/superadmin/metro/cities/${encodeURIComponent(cityId)}/mode`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dataSource: nextMode }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      toast.error(data.message || "Failed to toggle city mode.");
      return;
    }
    toast.success(`${cityId} switched to ${nextMode}`);
    loadData();
  };

  const handleSaveStation = async (e) => {
    e.preventDefault();
    if (!selectedCity) return;
    if (isLocked) {
      toast.error("City editing is locked.");
      return;
    }
    const url = editingStationId
      ? `${BASE_API}/admin/metro/stations/${encodeURIComponent(editingStationId)}`
      : `${BASE_API}/admin/metro/stations`;
    const res = await fetch(url, {
      method: editingStationId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...stationForm, cityId: selectedCity.id }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      toast.error(data.message || "Failed to save station.");
      return;
    }
    toast.success(editingStationId ? "Station updated!" : "Station added!");
    setEditingStationId(null);
    setStationForm({ name: "", line: "", platform: 1, isInterchange: false });
    loadData();
  };

  const handleDeleteStation = async (stationId) => {
    if (isLocked) {
      toast.error("City editing is locked.");
      return;
    }
    const res = await fetch(`${BASE_API}/admin/metro/stations/${encodeURIComponent(stationId)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      toast.error(data.message || "Failed to delete station.");
      return;
    }
    toast.success("Station deleted.");
    loadData();
  };

  const handleSaveFare = async (e) => {
    e.preventDefault();
    if (!selectedCity || isLocked) return;
    if (!fareForm.originId || !fareForm.destId || fareForm.originId === fareForm.destId) {
      toast.error("Select distinct Origin and Destination stations.");
      return;
    }
    const res = await fetch(`${BASE_API}/admin/metro/fares`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cityId: selectedCity.id,
        originId: fareForm.originId,
        destId: fareForm.destId,
        singleFare: Number(fareForm.singleFare) || 20,
        returnFare: Number(fareForm.returnFare) || 38,
        originPlatform: Number(fareForm.originPlatform) || 1,
        requiresChange: fareForm.requiresChange,
        interchange: fareForm.requiresChange
          ? {
              stationName: fareForm.interchangeStation || "Interchange",
              switchToLine: fareForm.switchToLine || "Connecting Line",
              switchToPlatform: Number(fareForm.switchToPlatform) || 1,
            }
          : null,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      toast.error(data.message || "Failed to save fare rule.");
      return;
    }
    toast.success("Fare & route rule saved!");
    loadData();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-[#3E130E]">
            {isSuperAdmin ? "Super Admin — Metro System & Bookings" : "Admin — Metro Stations & Fares"}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {isSuperAdmin
              ? "Manage city access and view read-only Metro QR ticket bookings."
              : "Manage cities, stations, platform numbers, fares, and interchanges."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedCity?.id || ""}
            onChange={(e) => setSelectedCityId(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm font-semibold"
          >
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Super Admin: Read-Only Bookings */}
      {isSuperAdmin && (
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[#3E130E]">
                All Metro Bookings (Read-Only) ({bookings.length})
              </h2>
              <div className="flex items-center gap-2">
                <select
                  value={bookingCityFilter}
                  onChange={(e) => setBookingCityFilter(e.target.value)}
                  className="border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs"
                >
                  <option value="All">All Cities</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <select
                  value={bookingStatusFilter}
                  onChange={(e) => setBookingStatusFilter(e.target.value)}
                  className="border border-gray-300 rounded-lg px-2.5 py-1.5 text-xs"
                >
                  <option value="All">All Status</option>
                  <option value="CONFIRMED">CONFIRMED</option>
                  <option value="PAYMENT_PENDING">PAYMENT_PENDING</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-100 text-gray-700 border-b">
                    <th className="p-2.5">Ticket ID</th>
                    <th className="p-2.5">City</th>
                    <th className="p-2.5">Route</th>
                    <th className="p-2.5">User</th>
                    <th className="p-2.5">Pax / Type</th>
                    <th className="p-2.5">Fare</th>
                    <th className="p-2.5">Status</th>
                    <th className="p-2.5">Booked At</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-6 text-center text-gray-500">
                        No metro bookings found.
                      </td>
                    </tr>
                  ) : (
                    bookings.map((b) => (
                      <tr key={b.ticketId} className="border-b hover:bg-gray-50">
                        <td className="p-2.5 font-mono font-semibold">{b.ticketId}</td>
                        <td className="p-2.5">{b.cityName}</td>
                        <td className="p-2.5">{b.route?.origin?.name} → {b.route?.destination?.name}</td>
                        <td className="p-2.5">{b.userName || b.userId} ({b.mobile || "N/A"})</td>
                        <td className="p-2.5">{b.passengers} • {b.journeyType}</td>
                        <td className="p-2.5 font-bold">₹{b.totalFare}</td>
                        <td className="p-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            b.status === "CONFIRMED" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                          }`}>
                            {b.status}
                          </span>
                        </td>
                        <td className="p-2.5 text-gray-500">{b.bookedAt}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Admin: GOV_API Lock Notice */}
      {selectedCity && isLocked && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 p-4 rounded-xl text-sm font-medium">
          <strong>{selectedCity.name}</strong> is currently locked for editing. Unlock it in Super Admin to edit stations, fares, and platforms.
        </div>
      )}

      {/* Admin: Add New City */}
      {!isSuperAdmin && (
        <form onSubmit={handleAddCity} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-[#3E130E]">Add New Metro City</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder="City Metro Name (e.g., Kochi Metro)"
              value={cityForm.name}
              onChange={(e) => setCityForm((p) => ({ ...p, name: e.target.value }))}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Short Code (e.g., KMRL)"
              value={cityForm.shortName}
              onChange={(e) => setCityForm((p) => ({ ...p, shortName: e.target.value }))}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Operating Hours"
              value={cityForm.operatingHours}
              onChange={(e) => setCityForm((p) => ({ ...p, operatingHours: e.target.value }))}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="bg-[#5C1414] hover:bg-[#3E130E] text-white font-bold rounded-lg px-4 py-2 text-sm cursor-pointer"
            >
              + Add Metro City
            </button>
          </div>
        </form>
      )}

      {/* Stations Management */}
      {selectedCity && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-[#3E130E]">
              {selectedCity.name} — Stations ({(selectedCity.stations || []).length})
            </h2>

            {!isSuperAdmin && (
              <form onSubmit={handleSaveStation} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="Station Name"
                  disabled={isLocked}
                  value={stationForm.name}
                  onChange={(e) => setStationForm((p) => ({ ...p, name: e.target.value }))}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm disabled:bg-gray-100"
                />
                <input
                  type="text"
                  placeholder="Line (e.g., Blue Line)"
                  disabled={isLocked}
                  value={stationForm.line}
                  onChange={(e) => setStationForm((p) => ({ ...p, line: e.target.value }))}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm disabled:bg-gray-100"
                />
                <input
                  type="number"
                  min={1}
                  placeholder="Platform No."
                  disabled={isLocked}
                  value={stationForm.platform}
                  onChange={(e) => setStationForm((p) => ({ ...p, platform: Number(e.target.value) || 1 }))}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm disabled:bg-gray-100"
                />
                <label className="flex items-center gap-2 text-xs font-semibold text-gray-700 px-2">
                  <input
                    type="checkbox"
                    disabled={isLocked}
                    checked={stationForm.isInterchange}
                    onChange={(e) => setStationForm((p) => ({ ...p, isInterchange: e.target.checked }))}
                  />
                  Interchange Station
                </label>
                <button
                  type="submit"
                  disabled={isLocked}
                  className="sm:col-span-2 bg-[#5C1414] text-white font-bold rounded-lg py-2 text-sm disabled:opacity-40 cursor-pointer"
                >
                  {editingStationId ? "Update Station" : "+ Add Station"}
                </button>
              </form>
            )}

            <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
              {loading ? (
                <p className="text-xs text-gray-500 py-4">Loading...</p>
              ) : (
                (selectedCity.stations || []).map((s) => (
                  <div key={s.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-gray-900">{s.name}</div>
                      <div className="text-gray-500">
                        {s.line} • Platform {s.platform} {s.isInterchange ? "• Interchange" : ""}
                      </div>
                    </div>
                    {!isSuperAdmin && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isLocked}
                          onClick={() => {
                            setEditingStationId(s.id);
                            setStationForm({
                              name: s.name,
                              line: s.line,
                              platform: s.platform,
                              isInterchange: Boolean(s.isInterchange),
                            });
                          }}
                          className="px-2 py-1 rounded bg-gray-100 text-gray-800 disabled:opacity-40 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={isLocked}
                          onClick={() => handleDeleteStation(s.id)}
                          className="px-2 py-1 rounded bg-red-100 text-red-700 disabled:opacity-40 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Fares & Interchange Mapping */}
          {!isSuperAdmin && (
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-[#3E130E]">Fare & Interchange Route Mapping</h2>
              <form onSubmit={handleSaveFare} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    disabled={isLocked}
                    value={fareForm.originId}
                    onChange={(e) => setFareForm((p) => ({ ...p, originId: e.target.value }))}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm disabled:bg-gray-100"
                  >
                    <option value="">Origin Station</option>
                    {(selectedCity.stations || []).map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                  <select
                    disabled={isLocked}
                    value={fareForm.destId}
                    onChange={(e) => setFareForm((p) => ({ ...p, destId: e.target.value }))}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm disabled:bg-gray-100"
                  >
                    <option value="">Destination Station</option>
                    {(selectedCity.stations || []).map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    placeholder="One Way Fare (₹)"
                    disabled={isLocked}
                    value={fareForm.singleFare}
                    onChange={(e) => setFareForm((p) => ({ ...p, singleFare: Number(e.target.value) }))}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm disabled:bg-gray-100"
                  />
                  <input
                    type="number"
                    placeholder="Return Fare (₹)"
                    disabled={isLocked}
                    value={fareForm.returnFare}
                    onChange={(e) => setFareForm((p) => ({ ...p, returnFare: Number(e.target.value) }))}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm disabled:bg-gray-100"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                  <input
                    type="checkbox"
                    disabled={isLocked}
                    checked={fareForm.requiresChange}
                    onChange={(e) => setFareForm((p) => ({ ...p, requiresChange: e.target.checked }))}
                  />
                  Requires Line Interchange
                </label>

                {fareForm.requiresChange && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Change Station"
                      disabled={isLocked}
                      value={fareForm.interchangeStation}
                      onChange={(e) => setFareForm((p) => ({ ...p, interchangeStation: e.target.value }))}
                      className="border border-gray-300 rounded-lg px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Switch To Line"
                      disabled={isLocked}
                      value={fareForm.switchToLine}
                      onChange={(e) => setFareForm((p) => ({ ...p, switchToLine: e.target.value }))}
                      className="border border-gray-300 rounded-lg px-3 py-2 text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      placeholder="New Platform"
                      disabled={isLocked}
                      value={fareForm.switchToPlatform}
                      onChange={(e) => setFareForm((p) => ({ ...p, switchToPlatform: Number(e.target.value) || 1 }))}
                      className="border border-gray-300 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLocked}
                  className="w-full bg-[#5C1414] text-white font-bold rounded-lg py-2 text-sm disabled:opacity-40 cursor-pointer"
                >
                  Save Fare & Interchange Rule
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
