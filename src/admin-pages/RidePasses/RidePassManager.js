import React, { useEffect, useState, useCallback } from "react";
import { toast } from "react-toastify";

const API_BASE = "/api/ride-pass";
const VEHICLES = ["BIKE", "AUTO", "CAR"];
const DURATIONS = ["DAILY", "WEEKLY", "MONTHLY"];

async function ridePassFetch(path, options = {}) {
  return fetch(`${API_BASE}${path}`, options);
}

function getPortalHeaders(isSuperAdmin) {
  let token = "";
  if (typeof window !== "undefined") {
    token = isSuperAdmin
      ? localStorage.getItem("superadmin_token") || localStorage.getItem("token") || ""
      : localStorage.getItem("token") || localStorage.getItem("admin_token") || "";
  }
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    "x-portal-role": isSuperAdmin ? "SUPER_ADMIN" : "ADMIN",
  };
}

export default function RidePassManager({ isSuperAdmin = false }) {
  const [plans, setPlans] = useState([]);
  const [userPasses, setUserPasses] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [vehicleFilter, setVehicleFilter] = useState("ALL");
  const [superTab, setSuperTab] = useState("plans");
  const [lookupUserId, setLookupUserId] = useState("");
  const [lookupPasses, setLookupPasses] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    vehicleType: "BIKE",
    duration: "MONTHLY",
    name: "",
    price: "",
    discountPercent: "",
    description: "",
    isActive: true,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const endpoint = isSuperAdmin ? "/superadmin/overview" : "/admin/plans";
      const res = await ridePassFetch(endpoint, { headers: getPortalHeaders(isSuperAdmin) });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.message || "Failed to load Ride Pass data");
        setLoading(false);
        return;
      }
      setPlans(Array.isArray(data.plans) ? data.plans : []);
      if (isSuperAdmin) {
        setUserPasses(Array.isArray(data.userPasses) ? data.userPasses : []);
        setAuditLogs(Array.isArray(data.auditLogs) ? data.auditLogs : []);
      }
    } catch (err) {
      toast.error("Unable to reach Ride Pass API");
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      vehicleType: "BIKE",
      duration: "MONTHLY",
      name: "",
      price: "",
      discountPercent: "",
      description: "",
      isActive: true,
    });
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || form.price === "" || form.discountPercent === "") {
      toast.error("Please fill Plan Name, Price, and Discount %");
      return;
    }
    try {
      const url = editingId ? `/admin/plan/${editingId}` : "/admin/plan";
      const method = editingId ? "PUT" : "POST";
      const res = await ridePassFetch(url, {
        method,
        headers: getPortalHeaders(isSuperAdmin),
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          discountPercent: Number(form.discountPercent),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.message || "Failed to save plan");
        return;
      }
      toast.success(editingId ? "Ride Pass plan updated" : "Ride Pass plan created");
      resetForm();
      loadData();
    } catch {
      toast.error("Error saving Ride Pass plan");
    }
  };

  const handleToggle = async (id) => {
    try {
      const res = await ridePassFetch(`/admin/plan/${id}/toggle`, {
        method: "PATCH",
        headers: getPortalHeaders(isSuperAdmin),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(`Plan ${data.plan.isActive ? "enabled" : "disabled"}`);
        loadData();
      } else {
        toast.error(data.message || "Failed to toggle plan");
      }
    } catch {
      toast.error("Error toggling plan");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this Ride Pass plan?")) return;
    try {
      const res = await ridePassFetch(`/admin/plan/${id}`, {
        method: "DELETE",
        headers: getPortalHeaders(isSuperAdmin),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Plan deleted");
        loadData();
      }
    } catch {
      toast.error("Error deleting plan");
    }
  };

  const handleLookupUser = async (e) => {
    e.preventDefault();
    if (!lookupUserId.trim()) return;
    try {
      const res = await ridePassFetch(`/admin/user/${encodeURIComponent(lookupUserId.trim())}`, {
        headers: getPortalHeaders(isSuperAdmin),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setLookupPasses(data.passes || []);
      } else {
        toast.error(data.message || "Lookup failed");
      }
    } catch {
      toast.error("Error looking up user passes");
    }
  };

  const filteredPlans = vehicleFilter === "ALL" ? plans : plans.filter((p) => p.vehicleType === vehicleFilter);
  const totalDiscountAudited = auditLogs.reduce((acc, l) => acc + Number(l.discountApplied || 0), 0);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-[#2A1373]">
            {isSuperAdmin ? "Super Admin — Ride Pass Overview & Audit" : "Admin — Ride Pass Management"}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {isSuperAdmin
              ? "Read-only oversight of Bike, Auto, and Car Ride Pass plans, active user passes, and internal ride fare audit logs."
              : "Configure independent Daily, Weekly, and Monthly Ride Passes for Bike, Auto, and Car."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {["ALL", ...VEHICLES].map((vt) => (
            <button
              key={vt}
              type="button"
              onClick={() => setVehicleFilter(vt)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition ${
                vehicleFilter === vt ? "bg-[#52378A] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {vt === "ALL" ? "All Vehicles" : vt}
            </button>
          ))}
        </div>
      </div>

      {/* Super Admin Summary KPIs */}
      {isSuperAdmin && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Total Pass Plans", value: plans.length, icon: "fa-ticket" },
            { label: "Purchased Passes", value: userPasses.length, icon: "fa-users" },
            { label: "Audited Rides", value: auditLogs.length, icon: "fa-car" },
            { label: "Internal Discounts", value: `₹${totalDiscountAudited.toLocaleString("en-IN")}`, icon: "fa-inr" },
          ].map((kpi) => (
            <div key={kpi.label} className="rounded-xl p-4 text-white shadow-sm bg-[#52378A] flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider opacity-85">{kpi.label}</p>
                <p className="text-2xl font-extrabold mt-1">{kpi.value}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center">
                <i className={`fa ${kpi.icon} text-lg`} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Plan Form (Admin & Super Admin) */}
      <form onSubmit={handleSavePlan} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#2A1373]">
              {editingId ? "Edit Ride Pass Plan" : "Create New Ride Pass Plan"}
            </h2>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs font-semibold text-gray-500 hover:text-gray-800 cursor-pointer">
                Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-gray-600 mb-1">Vehicle Type</label>
              <select
                value={form.vehicleType}
                onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              >
                {VEHICLES.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-600 mb-1">Duration</label>
              <select
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              >
                {DURATIONS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-bold text-gray-600 mb-1">Plan Name</label>
              <input
                type="text"
                placeholder="e.g. Bike Monthly Pro"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-600 mb-1">Price (₹)</label>
              <input
                type="number"
                min="0"
                placeholder="200"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-600 mb-1">Discount (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                placeholder="15"
                value={form.discountPercent}
                onChange={(e) => setForm({ ...form, discountPercent: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              placeholder="Short description (optional)"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="flex-1 min-w-[220px] border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#52378A] text-white text-sm font-bold cursor-pointer hover:opacity-95"
            >
              {editingId ? "Update Ride Pass" : "Save Ride Pass"}
            </button>
          </div>
        </form>

      {/* Super Admin Tabs */}
      {isSuperAdmin && (
        <div className="flex items-center gap-2 border-b border-gray-200 pb-2">
          {[
            { key: "plans", label: `Pass Plans (${filteredPlans.length})` },
            { key: "users", label: `Purchased Passes (${userPasses.length})` },
            { key: "audit", label: `Ride Fare Audit Logs (${auditLogs.length})` },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setSuperTab(t.key)}
              className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                superTab === t.key ? "bg-[#2A1373] text-white" : "bg-white border border-gray-200 text-gray-700"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {/* Plans Table */}
      {(!isSuperAdmin || superTab === "plans") && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#52378A] text-white">
                  <th className="p-3">Vehicle</th>
                  <th className="p-3">Duration</th>
                  <th className="p-3">Plan Name</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Discount %</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="p-6 text-center text-gray-500">Loading Ride Passes...</td></tr>
                ) : filteredPlans.length === 0 ? (
                  <tr><td colSpan={7} className="p-6 text-center text-gray-500">No Ride Pass plans found.</td></tr>
                ) : (
                  filteredPlans.map((p) => (
                    <tr key={p.id} className="border-b hover:bg-gray-50">
                      <td className="p-3 font-bold text-[#2A1373]">{p.vehicleType}</td>
                      <td className="p-3 font-semibold">{p.duration} ({p.validityDays}d)</td>
                      <td className="p-3">
                        <div className="font-bold text-gray-900">{p.name}</div>
                        {p.description && <div className="text-[11px] text-gray-500">{p.description}</div>}
                      </td>
                      <td className="p-3 font-bold">₹{p.price}</td>
                      <td className="p-3 font-bold text-emerald-700">{p.discountPercent}% OFF</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${p.isActive ? "bg-emerald-100 text-emerald-800" : "bg-gray-200 text-gray-700"}`}>
                          {p.isActive ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(p.id);
                            setForm({
                              vehicleType: p.vehicleType,
                              duration: p.duration,
                              name: p.name,
                              price: String(p.price),
                              discountPercent: String(p.discountPercent),
                              description: p.description || "",
                              isActive: Boolean(p.isActive),
                            });
                          }}
                          className="px-2.5 py-1 rounded bg-indigo-50 text-[#2A1373] font-semibold cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggle(p.id)}
                          className="px-2.5 py-1 rounded bg-amber-50 text-amber-800 font-semibold cursor-pointer"
                        >
                          {p.isActive ? "Disable" : "Enable"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id)}
                          className="px-2.5 py-1 rounded bg-rose-50 text-rose-700 font-semibold cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Lookup User Passes by userId (Admin & Super Admin) */}
      <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#2A1373]">Lookup User Ride Passes (by User ID)</h2>
          <form onSubmit={handleLookupUser} className="flex flex-wrap gap-3">
            <input
              type="text"
              placeholder="Enter User ID..."
              value={lookupUserId}
              onChange={(e) => setLookupUserId(e.target.value)}
              className="flex-1 min-w-[240px] border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#2A1373] text-white text-sm font-bold cursor-pointer">
              Lookup Passes
            </button>
          </form>

          {lookupPasses !== null && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-100 text-gray-700 border-b">
                    <th className="p-2.5">Pass ID</th>
                    <th className="p-2.5">Vehicle</th>
                    <th className="p-2.5">Duration</th>
                    <th className="p-2.5">Discount Snapshot</th>
                    <th className="p-2.5">Expiry</th>
                    <th className="p-2.5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {lookupPasses.length === 0 ? (
                    <tr><td colSpan={6} className="p-4 text-center text-gray-500">No passes found for this user.</td></tr>
                  ) : (
                    lookupPasses.map((up) => (
                      <tr key={up.id} className="border-b">
                        <td className="p-2.5 font-mono">{up.id}</td>
                        <td className="p-2.5 font-bold">{up.vehicleType}</td>
                        <td className="p-2.5">{up.duration}</td>
                        <td className="p-2.5 font-bold text-emerald-700">{up.discountPercentSnapshot}%</td>
                        <td className="p-2.5">{new Date(up.expiryDate).toLocaleString()}</td>
                        <td className="p-2.5 font-bold">{up.status}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
      </div>

      {/* Super Admin: Purchased User Passes */}
      {isSuperAdmin && superTab === "users" && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#52378A] text-white">
                <th className="p-3">User ID</th>
                <th className="p-3">Vehicle</th>
                <th className="p-3">Duration</th>
                <th className="p-3">Price Paid</th>
                <th className="p-3">Discount Snapshot</th>
                <th className="p-3">Start → Expiry</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {userPasses.length === 0 ? (
                <tr><td colSpan={7} className="p-6 text-center text-gray-500">No purchased Ride Passes yet.</td></tr>
              ) : (
                userPasses.map((up) => (
                  <tr key={up.id} className="border-b hover:bg-gray-50">
                    <td className="p-3 font-mono">{up.userId}</td>
                    <td className="p-3 font-bold">{up.vehicleType}</td>
                    <td className="p-3">{up.duration}</td>
                    <td className="p-3 font-bold">₹{up.pricePaid}</td>
                    <td className="p-3 text-emerald-700 font-bold">{up.discountPercentSnapshot}%</td>
                    <td className="p-3 text-gray-600">
                      {new Date(up.startDate).toLocaleDateString()} → {new Date(up.expiryDate).toLocaleDateString()}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${up.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : "bg-gray-200 text-gray-700"}`}>
                        {up.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Super Admin: Internal Fare Audit Logs */}
      {isSuperAdmin && superTab === "audit" && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#52378A] text-white">
                <th className="p-3">Booking ID</th>
                <th className="p-3">User ID</th>
                <th className="p-3">Vehicle</th>
                <th className="p-3">Pass Used</th>
                <th className="p-3">Original Fare</th>
                <th className="p-3">Discount Applied</th>
                <th className="p-3">Final Fare</th>
                <th className="p-3">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.length === 0 ? (
                <tr><td colSpan={8} className="p-6 text-center text-gray-500">No audited ride discounts recorded yet.</td></tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id} className="border-b hover:bg-gray-50">
                    <td className="p-3 font-mono">{log.rideBookingId}</td>
                    <td className="p-3 font-mono">{log.userId}</td>
                    <td className="p-3 font-bold">{log.vehicleType}</td>
                    <td className="p-3 font-mono text-[11px]">{log.passUsedId} ({log.discountPercentSnapshot}%)</td>
                    <td className="p-3">₹{log.originalFare}</td>
                    <td className="p-3 text-emerald-700 font-bold">-₹{log.discountApplied}</td>
                    <td className="p-3 font-extrabold text-[#2A1373]">₹{log.finalFare}</td>
                    <td className="p-3 text-gray-500">{new Date(log.createdAt).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
