import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";

const INDIAN_STATES = [
  "Karnataka",
  "Telangana",
  "Tamil Nadu",
  "Andhra Pradesh",
  "Maharashtra",
  "Delhi",
  "Kerala",
  "Gujarat",
  "Rajasthan",
  "Uttar Pradesh",
  "West Bengal",
];

const API_URL =
  typeof window !== "undefined" &&
  window.location.hostname === "localhost" &&
  window.location.port !== "3005"
    ? "http://localhost:3005/api/bus-passes"
    : "/api/bus-passes";

function BusStickerQrSvg({ payload }) {
  const size = 21;
  const cells = useMemo(() => {
    let hash = 2166136261;
    const str = String(payload || "");
    for (let i = 0; i < str.length; i += 1) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const grid = [];
    for (let r = 0; r < size; r += 1) {
      const row = [];
      for (let c = 0; c < size; c += 1) {
        const inTopLeft = r < 7 && c < 7;
        const inTopRight = r < 7 && c >= size - 7;
        const inBottomLeft = r >= size - 7 && c < 7;
        if (inTopLeft || inTopRight || inBottomLeft) {
          const lr = r >= size - 7 ? r - (size - 7) : r;
          const lc = c >= size - 7 ? c - (size - 7) : c;
          const isBorder = lr === 0 || lr === 6 || lc === 0 || lc === 6;
          const isCenter = lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
          row.push(isBorder || isCenter);
        } else {
          hash ^= (r * 31 + c * 17) & 0xff;
          hash = Math.imul(hash, 16777619);
          row.push((hash >>> 24) % 2 === 0);
        }
      }
      grid.push(row);
    }
    return grid;
  }, [payload]);

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-24 h-24 border border-gray-200 rounded bg-white p-1">
      {cells.map((row, r) =>
        row.map((filled, c) =>
          filled ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#111827" /> : null
        )
      )}
    </svg>
  );
}

export default function BusPassesManager({ isSuperAdmin = false, initialTab = null, mode = "all" }) {
  const [activeTab, setActiveTab] = useState(() => {
    if (initialTab) return initialTab;
    if (mode === "busesOnly") return "buses";
    if (mode === "passesOnly") return "plans";
    if (typeof window !== "undefined") {
      return sessionStorage.getItem("sart_admin_buspass_tab") || "plans";
    }
    return "plans";
  });

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    } else if (mode === "busesOnly") {
      setActiveTab("buses");
    } else if (mode === "passesOnly") {
      setActiveTab("plans");
    }
  }, [initialTab, mode]);
  const [passes, setPasses] = useState([]);
  const [buses, setBuses] = useState([]);
  const [scanLogs, setScanLogs] = useState([]);
  const [bookedPasses, setBookedPasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterState, setFilterState] = useState("All");
  const [editingPassId, setEditingPassId] = useState(null);

  const changeTab = (tab) => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("sart_admin_buspass_tab", tab);
    }
  };

  const [busForm, setBusForm] = useState({
    busId: "",
    busNumber: "",
    state: "Karnataka",
    isLocal: true,
    isAC: false,
    isAirportBus: false,
  });
  const [savingBus, setSavingBus] = useState(false);

  const [form, setForm] = useState({
    state: "Karnataka",
    durationType: "Daily",
    busType: "Ordinary",
    name: "",
    price: "",
    exclusionNote: "",
  });
  const [saving, setSaving] = useState(false);

  // Local Government Buses & Super Admin Govt Bus APIs state
  const [localBuses, setLocalBuses] = useState([]);
  const [govtApis, setGovtApis] = useState([]);
  const [localBusForm, setLocalBusForm] = useState({
    busNumber: "",
    operatorName: "MTC",
    state: "Tamil Nadu",
    city: "Chennai",
    busClass: "Non-AC",
    routeFrom: "",
    routeTo: "",
    stops: "",
    timings: "06:00 AM, 07:00 AM, 08:00 AM",
    durationMinutes: "60",
    fare: "25",
  });
  const [govtApiForm, setGovtApiForm] = useState({
    state: "",
    operatorName: "",
    apiBaseUrl: "",
    apiKey: "",
    syncInterval: "15 mins",
  });
  const [syncingGovt, setSyncingGovt] = useState(false);

  const loadPasses = async () => {
    setLoading(true);
    try {
      const [passRes, busRes, logRes, bookRes, localRes, apiRes] = await Promise.all([
        fetch(API_URL, { cache: "no-store" }),
        fetch(`${API_URL}/buses`, { cache: "no-store" }),
        fetch(`${API_URL}/scan-logs`, { cache: "no-store" }),
        fetch(`${API_URL}/book?userId=all`, { cache: "no-store" }),
        fetch("/api/admin/local-buses", { cache: "no-store" }),
        fetch("/api/superadmin/govt-bus-apis", { cache: "no-store" }),
      ]);
      const [passData, busData, logData, bookData, localData, apiData] = await Promise.all([
        passRes.json(),
        busRes.json(),
        logRes.json(),
        bookRes.json(),
        localRes.json(),
        apiRes.json(),
      ]);
      setPasses(Array.isArray(passData.passes) ? passData.passes : []);
      setBuses(Array.isArray(busData.buses) ? busData.buses : []);
      setScanLogs(Array.isArray(logData.logs) ? logData.logs : []);
      setBookedPasses(Array.isArray(bookData.bookings) ? bookData.bookings : []);
      setLocalBuses(Array.isArray(localData.buses) ? localData.buses : []);
      setGovtApis(Array.isArray(apiData.apis) ? apiData.apis : []);
    } catch {
      toast.error("Failed to load bus pass data.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddLocalBus = async (e) => {
    e.preventDefault();
    if (!localBusForm.busNumber.trim() || !localBusForm.routeFrom.trim() || !localBusForm.routeTo.trim()) {
      toast.error("Bus Number, Route From, and Route To are required.");
      return;
    }
    try {
      const res = await fetch("/api/admin/local-buses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...localBusForm,
          portalRole: isSuperAdmin ? "SUPER_ADMIN" : "ADMIN",
          sourceType: "government",
          approvalStatus: "approved",
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(`Local Government Bus ${data.bus.busNumber} added`);
        setLocalBusForm({
          busNumber: "",
          operatorName: "MTC",
          state: "Tamil Nadu",
          city: "Chennai",
          busClass: "Non-AC",
          routeFrom: "",
          routeTo: "",
          stops: "",
          timings: "06:00 AM, 07:00 AM, 08:00 AM",
          durationMinutes: "60",
          fare: "25",
        });
        loadPasses();
      } else {
        toast.error(data.message || "Failed to add local bus.");
      }
    } catch {
      toast.error("Error adding local bus.");
    }
  };

  const handleSyncGovtBuses = async () => {
    setSyncingGovt(true);
    try {
      const res = await fetch("/api/admin/local-buses/sync", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(`Synced ${data.syncedCount} buses from ${data.activeApis} active Govt APIs.`);
        loadPasses();
      } else {
        toast.error("Sync failed.");
      }
    } catch {
      toast.error("Error syncing Govt Bus APIs.");
    } finally {
      setSyncingGovt(false);
    }
  };

  const handleLocalBusStatus = async (id, approvalStatus) => {
    try {
      const res = await fetch(`/api/admin/local-buses/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approvalStatus }),
      });
      if (res.ok) {
        toast.success(`Local bus marked ${approvalStatus}`);
        loadPasses();
      }
    } catch {
      toast.error("Failed to update local bus status.");
    }
  };

  const handleSaveGovtApi = async (e) => {
    e.preventDefault();
    if (!govtApiForm.state.trim() || !govtApiForm.operatorName.trim() || !govtApiForm.apiBaseUrl.trim()) {
      toast.error("State, Operator Name, and API Base URL are required.");
      return;
    }
    try {
      const res = await fetch("/api/superadmin/govt-bus-apis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(govtApiForm),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(`Saved Govt Bus API for ${data.api.state}`);
        setGovtApiForm({ state: "", operatorName: "", apiBaseUrl: "", apiKey: "", syncInterval: "15 mins" });
        loadPasses();
      } else {
        toast.error(data.message || "Failed to save Govt Bus API.");
      }
    } catch {
      toast.error("Error saving Govt Bus API.");
    }
  };

  const handleToggleGovtApi = async (id) => {
    try {
      const res = await fetch(`/api/superadmin/govt-bus-apis/${id}/toggle`, { method: "PUT" });
      if (res.ok) {
        toast.success("Government Bus API status updated.");
        loadPasses();
      }
    } catch {
      toast.error("Failed to toggle Govt Bus API.");
    }
  };

  const handleCreateBus = async (e) => {
    e.preventDefault();
    if (!busForm.busId.trim()) {
      toast.error("Please enter Bus ID.");
      return;
    }
    setSavingBus(true);
    try {
      const payload = {
        ...busForm,
        busNumber: busForm.busNumber.trim() || busForm.busId.trim(),
      };
      const res = await fetch(`${API_URL}/buses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.message || "Failed to register bus.");
        return;
      }
      toast.success(`Bus ${data.bus.busId} registered with QR sticker!`);
      setBusForm((p) => ({ ...p, busId: "", busNumber: "" }));
      loadPasses();
    } catch {
      toast.error("Failed to register bus.");
    } finally {
      setSavingBus(false);
    }
  };

  const handleToggleBus = async (busId) => {
    try {
      const res = await fetch(`${API_URL}/buses`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ busId }),
      });
      if (res.ok) {
        toast.success("Bus QR status updated.");
        loadPasses();
      }
    } catch {
      toast.error("Failed to update bus status.");
    }
  };

  const handleDeleteBus = async (busId) => {
    if (!window.confirm(`Delete bus QR ${busId}?`)) return;
    try {
      const res = await fetch(`${API_URL}/buses?busId=${encodeURIComponent(busId)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success(`Bus ${busId} deleted.`);
        loadPasses();
      } else {
        toast.error("Failed to delete bus.");
      }
    } catch {
      toast.error("Failed to delete bus.");
    }
  };

  const handleEditPass = (p) => {
    setEditingPassId(p._id);
    setForm({
      state: p.state || "Karnataka",
      durationType: p.durationType || "Daily",
      busType: p.busType || "Ordinary",
      name: p.name || "",
      price: String(p.price ?? ""),
      exclusionNote: p.exclusionNote || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeletePass = async (id, name) => {
    if (!window.confirm(`Delete bus pass "${name}"?`)) return;
    try {
      const res = await fetch(`${API_URL}/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Bus pass deleted.");
        if (editingPassId === id) {
          setEditingPassId(null);
          setForm({ state: "Karnataka", durationType: "Daily", busType: "Ordinary", name: "", price: "", exclusionNote: "" });
        }
        loadPasses();
      } else {
        toast.error("Failed to delete bus pass.");
      }
    } catch {
      toast.error("Failed to delete bus pass.");
    }
  };

  useEffect(() => {
    loadPasses();
  }, []);

  const handleCreatePass = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.price) {
      toast.error("Please enter Pass Name and Total Fare.");
      return;
    }
    setSaving(true);
    try {
      const isEdit = Boolean(editingPassId);
      const url = isEdit ? `${API_URL}/${encodeURIComponent(editingPassId)}` : API_URL;
      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          ...(isEdit
            ? {}
            : {
                createdBy: isSuperAdmin ? "superadmin" : "admin",
                autoApprove: isSuperAdmin,
              }),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.message || `Failed to ${isEdit ? "update" : "create"} bus pass.`);
        return;
      }
      toast.success(
        isEdit
          ? "Bus Pass updated!"
          : isSuperAdmin
            ? "Master Bus Pass created & published!"
            : "Bus Pass submitted to Super Admin for approval!"
      );
      setEditingPassId(null);
      setForm((p) => ({ ...p, name: "", price: "", exclusionNote: "" }));
      loadPasses();
    } catch {
      toast.error("Failed to create bus pass.");
    } finally {
      setSaving(false);
    }
  };

  const handleApproveReject = async (id, approvalStatus) => {
    let rejectionReason = "";
    if (approvalStatus === "Rejected") {
      rejectionReason = window.prompt("Enter rejection reason (optional):", "Check pricing or scope") || "Rejected by Super Admin";
    }
    try {
      const res = await fetch(`${API_URL}/${encodeURIComponent(id)}/approve`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approvalStatus, approvedBy: "superadmin", rejectionReason }),
      });
      if (res.ok) {
        toast.success(`Pass ${approvalStatus}!`);
        loadPasses();
      }
    } catch {
      toast.error("Action failed.");
    }
  };

  const handleToggle = async (id) => {
    try {
      const res = await fetch(`${API_URL}/${encodeURIComponent(id)}/toggle`, { method: "PATCH" });
      if (res.ok) {
        toast.success("Pass visibility updated.");
        loadPasses();
      }
    } catch {
      toast.error("Toggle failed.");
    }
  };

  const filteredPasses = useMemo(() => {
    return passes.filter((p) => {
      if (filterStatus !== "All" && p.approvalStatus !== filterStatus) return false;
      if (filterState !== "All" && p.state !== filterState) return false;
      return true;
    });
  }, [passes, filterStatus, filterState]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#52378A]">
            {isSuperAdmin ? "Super Admin — Pass for Buss (Approvals)" : "Admin — Pass for Buss"}
          </h1>
          <p className="text-sm text-gray-600">
            State-Wise Local Bus Passes (Daily, Weekly, Monthly • Ordinary Non-AC &amp; AC). Only Super Admin approved &amp; active passes appear on User side.
          </p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
        {[
          ...(mode !== "busesOnly"
            ? [
                { key: "plans", label: `Pass Plans (${passes.length})` },
                { key: "bookings", label: `Booked Pass Details (${bookedPasses.length})` },
              ]
            : []),
          ...(mode !== "passesOnly"
            ? [
                { key: "buses", label: `Buses & QR Stickers (${buses.length})` },
                { key: "localBuses", label: `Local Govt Buses (${localBuses.length})` },
                ...(isSuperAdmin ? [{ key: "govtApis", label: `Govt Bus APIs (${govtApis.length})` }] : []),
                { key: "logs", label: `Pass Scan Logs (${scanLogs.length})` },
              ]
            : []),
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => changeTab(t.key)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer transition ${
              activeTab === t.key
                ? "bg-[#52378A] text-white shadow-sm"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === "plans" && (
        <>

      {/* Create State-Wise Bus Pass Card */}
      <div className="kanchira-card">
        <h2 className="text-base font-bold text-[#52378A] mb-4">
          {isSuperAdmin ? "Create & Publish Master Bus Pass" : "Create State Local Bus Pass (Submit to Super Admin)"}
        </h2>
        <form onSubmit={handleCreatePass} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">State *</label>
            <select
              className="kanchira-input w-full"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
            >
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">Duration *</label>
            <select
              className="kanchira-input w-full"
              value={form.durationType}
              onChange={(e) => setForm({ ...form, durationType: e.target.value })}
            >
              <option value="Daily">Daily Pass (1 Day)</option>
              <option value="Weekly">Weekly Pass (7 Days)</option>
              <option value="Monthly">Monthly Pass (30 Days)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">Bus Type *</label>
            <select
              className="kanchira-input w-full"
              value={form.busType}
              onChange={(e) => setForm({ ...form, busType: e.target.value })}
            >
              <option value="Ordinary">Non-AC (Ordinary only)</option>
              <option value="AC">AC (All local buses incl. AC)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">Pass Name *</label>
            <input
              type="text"
              required
              className="kanchira-input w-full"
              placeholder="e.g., Vajra Gold Day Pass"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">Total Fare (₹) *</label>
            <input
              type="number"
              required
              min="1"
              step="0.5"
              className="kanchira-input w-full"
              placeholder="e.g., 175"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-gray-700 mb-1">Exclusion Note (Optional)</label>
            <input
              type="text"
              className="kanchira-input w-full"
              placeholder="e.g., No Airport Buses"
              value={form.exclusionNote}
              onChange={(e) => setForm({ ...form, exclusionNote: e.target.value })}
            />
          </div>

          <div className="col-span-2 sm:col-span-3 lg:col-span-6 flex items-center justify-between pt-2">
            <span className="text-xs text-gray-500">
              Scope locked to <strong>STATE_LOCAL_ONLY</strong> • Allowed:{" "}
              <strong>{form.busType === "AC" ? "Ordinary, Non-AC, AC" : "Ordinary, Non-AC"}</strong>
            </span>
            <div className="flex items-center gap-2">
              {editingPassId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingPassId(null);
                    setForm({ state: "Karnataka", durationType: "Daily", busType: "Ordinary", name: "", price: "", exclusionNote: "" });
                  }}
                  className="px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-700 text-sm font-semibold cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-lg bg-[#52378A] text-white text-sm font-semibold cursor-pointer"
              >
                {saving
                  ? "Saving..."
                  : editingPassId
                    ? "Update Bus Pass"
                    : isSuperAdmin
                      ? "Publish Master Pass"
                      : "Save & Send to Super Admin"}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Passes Queue & List */}
      <div className="kanchira-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2 flex-wrap">
            {["All", "Pending", "Approved", "Rejected"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer border ${
                  filterStatus === st
                    ? "bg-[#52378A] text-white border-[#52378A]"
                    : "bg-white text-gray-700 border-gray-300"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <select
            className="kanchira-input max-w-[200px]"
            value={filterState}
            onChange={(e) => setFilterState(e.target.value)}
          >
            <option value="All">All States</option>
            {INDIAN_STATES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="py-8 text-center text-gray-500 text-sm">Loading bus passes...</div>
        ) : filteredPasses.length === 0 ? (
          <div className="py-8 text-center text-gray-500 text-sm">No bus passes found for this filter.</div>
        ) : (
          <div className="border border-slate-200 rounded-xl overflow-x-auto bg-white">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 text-[11px] uppercase">
                  <th className="py-2.5 px-3">Pass Name</th>
                  <th className="py-2.5 px-3">State</th>
                  <th className="py-2.5 px-3">Duration</th>
                  <th className="py-2.5 px-3">Bus Type</th>
                  <th className="py-2.5 px-3">Fare</th>
                  <th className="py-2.5 px-3">Approval</th>
                  <th className="py-2.5 px-3">Active</th>
                  <th className="py-2.5 px-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredPasses.map((p) => (
                  <tr key={p._id} className="hover:bg-gray-50">
                    <td className="py-2.5 px-3 font-semibold text-gray-900">
                      <div>{p.name}</div>
                      {p.exclusionNote && <div className="text-xs text-amber-700 font-normal">{p.exclusionNote}</div>}
                    </td>
                    <td className="py-2.5 px-3">{p.state}</td>
                    <td className="py-2.5 px-3">{p.durationType} ({p.validityDays}d)</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${p.busType === "AC" ? "bg-sky-100 text-sky-800" : "bg-gray-100 text-gray-800"}`}>
                        {p.busType}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-bold">₹{Number(p.price).toFixed(1)}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          p.approvalStatus === "Approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : p.approvalStatus === "Rejected"
                              ? "bg-red-100 text-red-800"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {p.approvalStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`text-xs font-bold ${p.isActive ? "text-emerald-700" : "text-gray-400"}`}>
                        {p.isActive ? "Live" : "Hidden"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        {isSuperAdmin && p.approvalStatus !== "Approved" && (
                          <button
                            type="button"
                            onClick={() => handleApproveReject(p._id, "Approved")}
                            className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            Approve &amp; Publish
                          </button>
                        )}
                        {isSuperAdmin && p.approvalStatus === "Pending" && (
                          <button
                            type="button"
                            onClick={() => handleApproveReject(p._id, "Rejected")}
                            className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                        )}
                        {p.approvalStatus === "Approved" && (
                          <button
                            type="button"
                            onClick={() => handleToggle(p._id)}
                            className="px-2.5 py-1 rounded bg-gray-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            {p.isActive ? "Pause" : "Activate"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleEditPass(p)}
                          className="px-2.5 py-1 rounded bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePass(p._id, p.name)}
                          className="px-2.5 py-1 rounded bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
        </>
      )}

      {activeTab === "buses" && (
        <div className="space-y-6">
          <div className="kanchira-card">
            <h2 className="text-base font-bold text-[#52378A] mb-4">
              Register Local Bus &amp; Generate QR Sticker
            </h2>
            <form onSubmit={handleCreateBus} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Bus ID (Unique) *</label>
                <input
                  type="text"
                  className="kanchira-input w-full"
                  placeholder="e.g., KA-01-F-1234"
                  value={busForm.busId}
                  onChange={(e) => setBusForm({ ...busForm, busId: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">State *</label>
                <select
                  className="kanchira-input w-full"
                  value={busForm.state}
                  onChange={(e) => setBusForm({ ...busForm, state: e.target.value })}
                >
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2 flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={busForm.isLocal}
                    onChange={(e) => setBusForm({ ...busForm, isLocal: e.target.checked })}
                  />
                  Local Bus (isLocal)
                </label>
                <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={busForm.isAC}
                    onChange={(e) => setBusForm({ ...busForm, isAC: e.target.checked })}
                  />
                  AC Bus (isAC)
                </label>
                <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={busForm.isAirportBus}
                    onChange={(e) => setBusForm({ ...busForm, isAirportBus: e.target.checked })}
                  />
                  Airport Bus (isAirportBus)
                </label>
                <button
                  type="submit"
                  disabled={savingBus}
                  className="ml-auto px-5 py-2 rounded-lg bg-[#52378A] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  {savingBus ? "Generating..." : "Register Bus & Generate QR"}
                </button>
              </div>
            </form>
          </div>

          <div className="kanchira-card">
            <h2 className="text-base font-bold text-[#52378A] mb-4">Registered Bus QR Stickers</h2>
            {buses.length === 0 ? (
              <p className="text-sm text-gray-500">No buses registered yet. Add a bus above to generate its QR sticker.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {buses.map((b) => (
                  <div key={b._id} className="flex flex-col items-center text-center gap-3 rounded-xl border border-gray-200 p-4 bg-white max-w-[260px] w-full mx-auto">
                    <BusStickerQrSvg payload={b.qrPayload} />
                    <div className="w-full min-w-0">
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        <span className="font-bold text-gray-900 text-sm">{b.busId}</span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          Route {b.busNumber}
                        </span>
                        <span className={`rounded px-2 py-0.5 text-[11px] font-bold ${b.isAC ? "bg-indigo-100 text-indigo-700" : "bg-amber-100 text-amber-800"}`}>
                          {b.isAC ? "AC" : "Non-AC"}
                        </span>
                        {b.isAirportBus && (
                          <span className="rounded bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                            Airport Bus
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        {b.state} • {b.isLocal ? "Local Bus" : "Interstate/Express"}
                      </p>
                      <div className="mt-2.5 flex items-center justify-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(b.qrPayload);
                            toast.success("Bus QR JSON copied!");
                          }}
                          className="px-2.5 py-1 rounded bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          Copy QR Payload
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleBus(b.busId)}
                          className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                            b.isActive ? "bg-emerald-100 text-emerald-800" : "bg-gray-200 text-gray-700"
                          }`}
                        >
                          {b.isActive ? "Active (Pause)" : "Inactive (Activate)"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBus(b.busId)}
                          className="px-2.5 py-1 rounded bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "bookings" && (
        <div className="kanchira-card">
          <h2 className="text-base font-bold text-[#52378A] mb-4">
            User Booked Bus Pass Details ({bookedPasses.length})
          </h2>
          {bookedPasses.length === 0 ? (
            <p className="text-sm text-gray-500">No users have booked a bus pass yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-600">
                    <th className="py-2 pr-3">Photo</th>
                    <th className="py-2 pr-3">Passenger</th>
                    <th className="py-2 pr-3">Aadhaar</th>
                    <th className="py-2 pr-3">Pass &amp; State</th>
                    <th className="py-2 pr-3">Valid From → End Date</th>
                    <th className="py-2 pr-3">Fare</th>
                  </tr>
                </thead>
                <tbody>
                  {bookedPasses.map((b) => (
                    <tr key={b._id || b.bookingId} className="border-b border-gray-100">
                      <td className="py-2 pr-3">
                        {b.facePhoto ? (
                          <img src={b.facePhoto} alt={b.passengerName} className="w-10 h-10 rounded-full object-cover border" />
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="py-2 pr-3">
                        <div className="font-bold text-gray-900">{b.passengerName}</div>
                        <div className="text-gray-500">{b.phone} • ID: {b.userId}</div>
                      </td>
                      <td className="py-2 pr-3 font-mono">{b.aadhaarNumber || b.idNumber || "—"}</td>
                      <td className="py-2 pr-3">
                        <div className="font-semibold">{b.passName}</div>
                        <div className="text-gray-500">{b.state} • {b.durationType} • {b.busType}</div>
                      </td>
                      <td className="py-2 pr-3">
                        <div>{new Date(b.validFrom).toLocaleString()}</div>
                        <div className="text-emerald-700 font-semibold">→ {new Date(b.validUntil).toLocaleString()}</div>
                      </td>
                      <td className="py-2 pr-3 font-bold">₹{b.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "logs" && (
        <div className="kanchira-card">
          <h2 className="text-base font-bold text-[#52378A] mb-4">Pass Scan Audit Logs</h2>
          {scanLogs.length === 0 ? (
            <p className="text-sm text-gray-500">No QR scan logs recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-600">
                    <th className="py-2 pr-3">Time</th>
                    <th className="py-2 pr-3">Pass / Booking</th>
                    <th className="py-2 pr-3">Bus</th>
                    <th className="py-2 pr-3">State / Tier</th>
                    <th className="py-2 pr-3">Result</th>
                    <th className="py-2 pr-3">Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {scanLogs.map((log) => (
                    <tr key={log._id} className="border-b border-gray-100">
                      <td className="py-2 pr-3 whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</td>
                      <td className="py-2 pr-3 font-semibold">{log.bookingId || log.passId}</td>
                      <td className="py-2 pr-3">{log.busId} ({log.busNumber})</td>
                      <td className="py-2 pr-3">{log.state} • {log.isAC ? "AC" : "Non-AC"}</td>
                      <td className="py-2 pr-3">
                        <span className={`px-2 py-0.5 rounded-full font-bold ${log.result === "VALID" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                          {log.result}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-gray-700">{log.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: LOCAL GOVERNMENT BUSES (ADMIN & SUPER ADMIN) */}
      {activeTab === "localBuses" && (() => {
        const isStateLocked =
          !isSuperAdmin &&
          govtApis.some(
            (a) =>
              a.isActive &&
              String(a.state || "").trim().toLowerCase() ===
                localBusForm.state.trim().toLowerCase()
          );
        return (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#52378A]">Add Local Government Bus</h2>
                <p className="text-xs text-gray-500">
                  Only approved Government Local Buses appear in the User &ldquo;Local Buses&rdquo; tab and accept Local Bus Passes.
                </p>
              </div>
              <button
                type="button"
                disabled={syncingGovt}
                onClick={handleSyncGovtBuses}
                className="px-4 py-2 rounded-lg bg-[#2A1373] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {syncingGovt ? "Syncing..." : "Sync from Government APIs"}
              </button>
            </div>

            {isStateLocked && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800">
                Government Bus API is active for {localBusForm.state}. Manual Admin vehicle entry is locked until Super Admin pauses the API.
              </div>
            )}

            <form onSubmit={handleAddLocalBus} className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                type="text"
                placeholder="Bus Number (e.g. 21G, 47A)"
                value={localBusForm.busNumber}
                onChange={(e) => setLocalBusForm({ ...localBusForm, busNumber: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
                required
              />
              <input
                type="text"
                placeholder="Operator (e.g. MTC, BMTC, TGSRTC)"
                value={localBusForm.operatorName}
                onChange={(e) => setLocalBusForm({ ...localBusForm, operatorName: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
                required
              />
              <input
                type="text"
                placeholder="State (e.g. Tamil Nadu)"
                value={localBusForm.state}
                onChange={(e) => setLocalBusForm({ ...localBusForm, state: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
                required
              />
              <input
                type="text"
                placeholder="City (e.g. Chennai)"
                value={localBusForm.city}
                onChange={(e) => setLocalBusForm({ ...localBusForm, city: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
              />
              <select
                value={localBusForm.busClass}
                onChange={(e) => setLocalBusForm({ ...localBusForm, busClass: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
              >
                <option value="Non-AC">Non-AC (Ordinary)</option>
                <option value="AC">AC</option>
              </select>
              <input
                type="text"
                placeholder="Route From (e.g. Guindy)"
                value={localBusForm.routeFrom}
                onChange={(e) => setLocalBusForm({ ...localBusForm, routeFrom: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
                required
              />
              <input
                type="text"
                placeholder="Route To (e.g. T. Nagar)"
                value={localBusForm.routeTo}
                onChange={(e) => setLocalBusForm({ ...localBusForm, routeTo: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
                required
              />
              <input
                type="number"
                placeholder="Single Ticket Fare (₹)"
                value={localBusForm.fare}
                onChange={(e) => setLocalBusForm({ ...localBusForm, fare: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Stops (comma separated: Tambaram, Guindy, T. Nagar)"
                value={localBusForm.stops}
                onChange={(e) => setLocalBusForm({ ...localBusForm, stops: e.target.value })}
                className="md:col-span-2 border border-gray-300 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Timings (comma separated: 06:00 AM, 06:30 AM)"
                value={localBusForm.timings}
                onChange={(e) => setLocalBusForm({ ...localBusForm, timings: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Duration (mins, e.g. 60)"
                value={localBusForm.durationMinutes}
                onChange={(e) => setLocalBusForm({ ...localBusForm, durationMinutes: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={isStateLocked}
                className="px-4 py-2 rounded-lg bg-[#52378A] text-white text-sm font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isStateLocked ? "Locked by Govt API" : "Save Local Bus"}
              </button>
            </form>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm overflow-x-auto">
            <h3 className="text-base font-bold text-gray-800 mb-3">
              Registered Local Government Buses ({localBuses.length})
            </h3>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-200 text-gray-600">
                  <th className="py-2 pr-3">Bus No.</th>
                  <th className="py-2 pr-3">Operator / State</th>
                  <th className="py-2 pr-3">Class</th>
                  <th className="py-2 pr-3">Route &amp; Stops</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {localBuses.map((lb) => (
                  <tr key={lb._id} className="border-b border-gray-100">
                    <td className="py-2 pr-3 font-bold text-[#2A1373]">{lb.busNumber}</td>
                    <td className="py-2 pr-3">{lb.operatorName} • {lb.city}, {lb.state}</td>
                    <td className="py-2 pr-3 font-semibold">{lb.busClass}</td>
                    <td className="py-2 pr-3">
                      <div className="font-semibold">{lb.routeFrom} → {lb.routeTo}</div>
                      <div className="text-[11px] text-gray-500">{(lb.stops || []).join(" • ")}</div>
                    </td>
                    <td className="py-2 pr-3">
                      <span className={`px-2 py-0.5 rounded-full font-bold ${lb.approvalStatus === "approved" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                        {lb.approvalStatus}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-right space-x-2">
                      {lb.approvalStatus !== "approved" && (
                        <button
                          type="button"
                          onClick={() => handleLocalBusStatus(lb._id, "approved")}
                          className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 font-semibold cursor-pointer"
                        >
                          Approve
                        </button>
                      )}
                      {lb.approvalStatus === "approved" && (
                        <button
                          type="button"
                          onClick={() => handleLocalBusStatus(lb._id, "disabled")}
                          className="px-2.5 py-1 rounded bg-amber-50 text-amber-700 font-semibold cursor-pointer"
                        >
                          Disable
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        );
      })()}

      {/* TAB: SUPER ADMIN — GOVERNMENT BUS APIS */}
      {isSuperAdmin && activeTab === "govtApis" && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-[#52378A]">Configure State Government Bus APIs</h2>
            <form onSubmit={handleSaveGovtApi} className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <input
                type="text"
                placeholder="State (e.g. Tamil Nadu)"
                value={govtApiForm.state}
                onChange={(e) => setGovtApiForm({ ...govtApiForm, state: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
                required
              />
              <input
                type="text"
                placeholder="Corporation (e.g. MTC Chennai)"
                value={govtApiForm.operatorName}
                onChange={(e) => setGovtApiForm({ ...govtApiForm, operatorName: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
                required
              />
              <input
                type="text"
                placeholder="API Base URL"
                value={govtApiForm.apiBaseUrl}
                onChange={(e) => setGovtApiForm({ ...govtApiForm, apiBaseUrl: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
                required
              />
              <input
                type="text"
                placeholder="API Key"
                value={govtApiForm.apiKey}
                onChange={(e) => setGovtApiForm({ ...govtApiForm, apiKey: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#52378A] text-white text-sm font-bold cursor-pointer"
              >
                Save Govt API
              </button>
            </form>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm overflow-x-auto">
            <h3 className="text-base font-bold text-gray-800 mb-3">State Government Bus API Connections</h3>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-200 text-gray-600">
                  <th className="py-2 pr-3">State</th>
                  <th className="py-2 pr-3">Corporation</th>
                  <th className="py-2 pr-3">API Base URL</th>
                  <th className="py-2 pr-3">Sync Interval</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {govtApis.map((api) => (
                  <tr key={api.id} className="border-b border-gray-100">
                    <td className="py-2 pr-3 font-bold">{api.state}</td>
                    <td className="py-2 pr-3 font-semibold text-[#2A1373]">{api.operatorName}</td>
                    <td className="py-2 pr-3 font-mono text-[11px]">{api.apiBaseUrl}</td>
                    <td className="py-2 pr-3">{api.syncInterval}</td>
                    <td className="py-2 pr-3">
                      <span className={`px-2 py-0.5 rounded-full font-bold ${api.isActive ? "bg-emerald-100 text-emerald-700" : "bg-gray-200 text-gray-700"}`}>
                        {api.isActive ? "Active" : "Paused"}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleGovtApi(api.id)}
                        className="px-3 py-1 rounded bg-indigo-50 text-[#2A1373] font-semibold cursor-pointer"
                      >
                        {api.isActive ? "Pause API" : "Enable API"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
