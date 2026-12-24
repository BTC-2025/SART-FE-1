import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";

const PLANS_API =
  typeof window !== "undefined" &&
  window.location.hostname === "localhost" &&
  window.location.port !== "3005"
    ? "http://localhost:3005/api/fastag/plans"
    : "/api/fastag/plans";

const ORDERS_API =
  typeof window !== "undefined" &&
  window.location.hostname === "localhost" &&
  window.location.port !== "3005"
    ? "http://localhost:3005/api/fastag/orders?scope=all"
    : "/api/fastag/orders?scope=all";

export default function FastTagManager({ isSuperAdmin = false }) {
  const [dataSource, setDataSource] = useState("MANUAL");
  const [classes, setClasses] = useState([]);
  const [plans, setPlans] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    id: "",
    planName: "",
    fastagClass: "04",
    passType: "TAG_ISSUE",
    price: "500",
    tagFee: "100",
    validityLabel: "1 Year / Lifetime Tag",
    description: "",
  });

  const isAdminLocked = !isSuperAdmin && dataSource === "GOV_API";

  const loadAll = async () => {
    setLoading(true);
    try {
      const [pRes, oRes] = await Promise.all([
        fetch(PLANS_API, { cache: "no-store" }),
        fetch(ORDERS_API, { cache: "no-store" }),
      ]);
      const [pData, oData] = await Promise.all([pRes.json(), oRes.json()]);
      if (pData.success) {
        setDataSource(pData.dataSource || "MANUAL");
        setClasses(Array.isArray(pData.classes) ? pData.classes : []);
        setPlans(Array.isArray(pData.plans) ? pData.plans : []);
      }
      if (oData.success) {
        setOrders(Array.isArray(oData.orders) ? oData.orders : []);
      }
    } catch {
      toast.error("Failed to load FASTag data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleToggleDataSource = async () => {
    if (!isSuperAdmin) return;
    const next = dataSource === "GOV_API" ? "MANUAL" : "GOV_API";
    try {
      const res = await fetch(PLANS_API, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataSource: next, portalRole: "SUPER_ADMIN" }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDataSource(data.dataSource);
        toast.success(
          data.dataSource === "GOV_API"
            ? "Government FASTag API Activated (Admin editing locked)"
            : "Switched to Manual Mode (Admin editing unlocked)"
        );
      }
    } catch {
      toast.error("Could not switch FASTag mode.");
    }
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    if (isAdminLocked) {
      toast.error("Government FASTag API is active. Admin editing is locked.");
      return;
    }
    try {
      const res = await fetch(PLANS_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          portalRole: isSuperAdmin ? "SUPER_ADMIN" : "ADMIN",
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("FASTag plan saved.");
        setForm({
          id: "",
          planName: "",
          fastagClass: "04",
          passType: "TAG_ISSUE",
          price: "500",
          tagFee: "100",
          validityLabel: "1 Year / Lifetime Tag",
          description: "",
        });
        loadAll();
      } else {
        toast.error(data.message || "Failed to save plan.");
      }
    } catch {
      toast.error("Error saving FASTag plan.");
    }
  };

  const handleDeletePlan = async (id) => {
    if (isAdminLocked) return;
    try {
      const res = await fetch(
        `${PLANS_API}?id=${encodeURIComponent(id)}&portalRole=${isSuperAdmin ? "SUPER_ADMIN" : "ADMIN"}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        toast.success("FASTag plan removed.");
        loadAll();
      }
    } catch {
      toast.error("Failed to remove plan.");
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
        <div>
          <h1 className="text-xl font-extrabold text-[#2A1373]">
            TollGate &amp; FASTag Management
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {isSuperAdmin
              ? "Super Admin Oversight: Control Government API lock, view all plans, and audit all user-issued FASTags."
              : "Admin Portal: Configure FASTag prices/plans before Govt API activation, and view user-issued FASTags."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {isSuperAdmin && (
            <button
              type="button"
              onClick={handleToggleDataSource}
              className="px-4 py-2 rounded-lg bg-[#2A1373] text-white text-xs font-bold cursor-pointer"
            >
              {dataSource === "GOV_API" ? "Switch to Manual Mode" : "Activate Govt FASTag API"}
            </button>
          )}
        </div>
      </div>

      {isAdminLocked && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-800">
          Government FASTag API is active. Admin price and plan editing is locked (View-Only).
        </div>
      )}

      {/* Admin Plan / Price Form */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-[#52378A]">
          {form.id ? "Update FASTag Plan / Price" : "Add FASTag Plan / Price"}
        </h2>
        <form onSubmit={handleSavePlan} className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Plan Name (e.g. Class 4 Annual Pass)"
            value={form.planName}
            onChange={(e) => setForm({ ...form, planName: e.target.value })}
            disabled={isAdminLocked}
            className="md:col-span-2 border border-gray-300 rounded-lg px-3 py-2 text-sm"
            required
          />
          <select
            value={form.fastagClass}
            onChange={(e) => setForm({ ...form, fastagClass: e.target.value })}
            disabled={isAdminLocked}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          >
            {(classes.length > 0
              ? classes
              : [
                  { code: "04", label: "Class 4", tagColorName: "Violet" },
                  { code: "05", label: "Class 5", tagColorName: "Orange" },
                  { code: "06", label: "Class 6", tagColorName: "Yellow" },
                  { code: "07", label: "Class 7", tagColorName: "Green" },
                  { code: "12", label: "Class 12", tagColorName: "Pink" },
                  { code: "15", label: "Class 15", tagColorName: "Blue" },
                  { code: "16", label: "Class 16", tagColorName: "Blue" },
                ]
            ).map((c) => (
              <option key={c.code} value={c.code}>
                {c.label} ({c.tagColorName})
              </option>
            ))}
          </select>
          <select
            value={form.passType}
            onChange={(e) => setForm({ ...form, passType: e.target.value })}
            disabled={isAdminLocked}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="TAG_ISSUE">Tag Issuance + Recharge</option>
            <option value="ANNUAL_PASS">Annual Pass (Class 4 Private)</option>
            <option value="MONTHLY_PASS">Monthly Local Plaza Pass</option>
            <option value="RECHARGE">Wallet Recharge</option>
          </select>
          <input
            type="number"
            placeholder="Plan Price (₹)"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            disabled={isAdminLocked}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            required
          />
          <input
            type="number"
            placeholder="Tag Issuance Fee (₹)"
            value={form.tagFee}
            onChange={(e) => setForm({ ...form, tagFee: e.target.value })}
            disabled={isAdminLocked}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Validity Label"
            value={form.validityLabel}
            onChange={(e) => setForm({ ...form, validityLabel: e.target.value })}
            disabled={isAdminLocked}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={isAdminLocked}
            className="px-4 py-2 rounded-lg bg-[#52378A] text-white text-sm font-bold cursor-pointer disabled:opacity-50"
          >
            {isAdminLocked ? "Locked by Govt API" : "Save FASTag Plan"}
          </button>
        </form>
      </div>

      {/* Configured Plans List */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm overflow-x-auto">
        <h3 className="text-base font-bold text-gray-800 mb-3">
          FASTag Plans &amp; Prices ({plans.length})
        </h3>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-gray-200 text-gray-500">
              <th className="py-2 pr-3">Class</th>
              <th className="py-2 pr-3">Plan Name</th>
              <th className="py-2 pr-3">Type</th>
              <th className="py-2 pr-3">Price</th>
              <th className="py-2 pr-3">Tag Fee</th>
              <th className="py-2 pr-3">Validity</th>
              <th className="py-2 pr-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {plans.map((p) => (
              <tr key={p.id} className="border-b border-gray-100">
                <td className="py-2 pr-3 font-bold">Class {p.fastagClass}</td>
                <td className="py-2 pr-3 font-semibold">{p.planName}</td>
                <td className="py-2 pr-3">{p.passType}</td>
                <td className="py-2 pr-3 font-bold">₹{p.price}</td>
                <td className="py-2 pr-3">₹{p.tagFee}</td>
                <td className="py-2 pr-3 text-gray-500">{p.validityLabel}</td>
                <td className="py-2 pr-3 text-right space-x-2">
                  <button
                    type="button"
                    disabled={isAdminLocked}
                    onClick={() =>
                      setForm({
                        id: p.id,
                        planName: p.planName,
                        fastagClass: p.fastagClass,
                        passType: p.passType,
                        price: String(p.price),
                        tagFee: String(p.tagFee),
                        validityLabel: p.validityLabel,
                        description: p.description || "",
                      })
                    }
                    className="px-2.5 py-1 rounded bg-indigo-50 text-[#2A1373] font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={isAdminLocked}
                    onClick={() => handleDeletePlan(p.id)}
                    className="px-2.5 py-1 rounded bg-rose-50 text-rose-700 font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* All Users Who Purchased FASTags */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm overflow-x-auto">
        <h3 className="text-base font-bold text-[#2A1373] mb-3">
          User Issued FASTags &amp; Passes ({orders.length})
        </h3>
        {loading ? (
          <p className="text-xs text-gray-500">Loading issued FASTags...</p>
        ) : orders.length === 0 ? (
          <p className="text-xs text-gray-500">No users have purchased a FASTag yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500">
                <th className="py-2 pr-3">FASTag ID</th>
                <th className="py-2 pr-3">User</th>
                <th className="py-2 pr-3">Class</th>
                <th className="py-2 pr-3">Vehicle &amp; Plate</th>
                <th className="py-2 pr-3">RC Number</th>
                <th className="py-2 pr-3">Paid</th>
                <th className="py-2 pr-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-gray-100">
                  <td className="py-2 pr-3 font-mono font-bold text-[#2A1373]">{o.fastagId}</td>
                  <td className="py-2 pr-3">
                    <div className="font-bold text-gray-900">{o.userName}</div>
                    <div className="text-[11px] text-gray-500">
                      {o.mobile} • ID: {o.userId}
                    </div>
                  </td>
                  <td className="py-2 pr-3 font-bold">
                    Class {o.fastagClass} ({o.tagColorName})
                  </td>
                  <td className="py-2 pr-3">
                    <div className="font-semibold">
                      {o.plateNumber} • {o.vehicleBrand} {o.vehicleModel}
                    </div>
                    <div className="text-[11px] text-gray-500">{o.vehicleType}</div>
                  </td>
                  <td className="py-2 pr-3 font-mono">{o.rcNumber}</td>
                  <td className="py-2 pr-3 font-bold">₹{o.amountPaid}</td>
                  <td className="py-2 pr-3">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">
                      {o.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
