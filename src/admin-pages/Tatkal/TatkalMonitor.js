import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";

const MONITOR_API =
  typeof window !== "undefined" &&
  window.location.hostname === "localhost" &&
  window.location.port !== "3005"
    ? "http://localhost:3005/api/admin/tatkal-monitor"
    : "/api/admin/tatkal-monitor";

const REFUND_API =
  typeof window !== "undefined" &&
  window.location.hostname === "localhost" &&
  window.location.port !== "3005"
    ? "http://localhost:3005/api/payments/refund"
    : "/api/payments/refund";

export default function TatkalMonitor({ isSuperAdmin = false }) {
  const [data, setData] = useState({
    config: { lockTimeoutSeconds: 120, maxHoldAttemptsPerMin: 5, agentLockoutEnabled: true, aadhaarRequired: true },
    inventory: [],
    bookings: [],
    refundQueue: [],
    velocityAlerts: [],
  });
  const [loading, setLoading] = useState(true);

  const loadSnapshot = async () => {
    try {
      const res = await fetch(MONITOR_API, { cache: "no-store" });
      const json = await res.json();
      if (json.success) {
        setData({
          config: json.config || data.config,
          inventory: json.inventory || [],
          bookings: json.bookings || [],
          refundQueue: json.refundQueue || [],
          velocityAlerts: json.velocityAlerts || [],
        });
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSnapshot();
    const timer = setInterval(loadSnapshot, 4000);
    return () => clearInterval(timer);
  }, []);

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    try {
      const res = await fetch(MONITOR_API, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data.config, portalRole: "SUPER_ADMIN" }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success("Tatkal lock & rate-limit settings updated.");
        loadSnapshot();
      } else {
        toast.error(json.message || "Update failed.");
      }
    } catch {
      toast.error("Error saving settings.");
    }
  };

  const handleCompleteRefund = async (bookingId) => {
    try {
      const res = await fetch(REFUND_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(json.message);
        loadSnapshot();
      }
    } catch {
      toast.error("Refund retry failed.");
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-[#2A1373]">
            Tatkal Race-Condition &amp; Lock Monitor
          </h1>
          <p className="text-xs text-gray-500">
            Live atomic seat holds, expired locks, PNR commits, velocity alerts, and late-payment refund queue.
          </p>
        </div>
        <button
          type="button"
          onClick={loadSnapshot}
          className="px-4 py-2 rounded-lg bg-[#2A1373] text-white text-xs font-bold cursor-pointer"
        >
          Refresh Live State
        </button>
      </div>

      {/* Super Admin Lock & Bot Moderation Config */}
      {isSuperAdmin && (
        <form
          onSubmit={handleSaveConfig}
          className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">
              Lock Timeout (seconds)
            </label>
            <input
              type="number"
              value={data.config.lockTimeoutSeconds}
              onChange={(e) =>
                setData({
                  ...data,
                  config: { ...data.config, lockTimeoutSeconds: Number(e.target.value) },
                })
              }
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">
              Max Hold Attempts / Min
            </label>
            <input
              type="number"
              value={data.config.maxHoldAttemptsPerMin}
              onChange={(e) =>
                setData({
                  ...data,
                  config: { ...data.config, maxHoldAttemptsPerMin: Number(e.target.value) },
                })
              }
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-bold text-gray-700 pb-2">
            <input
              type="checkbox"
              checked={data.config.aadhaarRequired}
              onChange={(e) =>
                setData({
                  ...data,
                  config: { ...data.config, aadhaarRequired: e.target.checked },
                })
              }
            />
            Require Aadhaar OTP (2026 Rule)
          </label>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#52378A] text-white text-sm font-bold cursor-pointer"
          >
            Save Lock Rules
          </button>
        </form>
      )}

      {/* Late-Payment Refund Queue */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm overflow-x-auto">
        <h2 className="text-base font-bold text-rose-700 mb-3">
          Late-Payment Auto-Refund Queue ({data.refundQueue.length})
        </h2>
        {data.refundQueue.length === 0 ? (
          <p className="text-xs text-gray-500">No pending late-payment refunds.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500">
                <th className="py-2 pr-3">Hold ID</th>
                <th className="py-2 pr-3">User ID</th>
                <th className="py-2 pr-3">Train / Class</th>
                <th className="py-2 pr-3">Payment / Refund Ref</th>
                <th className="py-2 pr-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {data.refundQueue.map((r) => (
                <tr key={r.id} className="border-b border-gray-100">
                  <td className="py-2 pr-3 font-mono font-bold">{r.id}</td>
                  <td className="py-2 pr-3">{r.userId}</td>
                  <td className="py-2 pr-3">
                    {r.trainNo} • {r.travelClass}
                  </td>
                  <td className="py-2 pr-3 font-mono">
                    {r.paymentRefId} / {r.refundRefId}
                  </td>
                  <td className="py-2 pr-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleCompleteRefund(r.id)}
                      className="px-3 py-1 rounded bg-emerald-600 text-white font-bold cursor-pointer"
                    >
                      Mark Refunded
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Recent Atomic Holds & Bookings */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm overflow-x-auto">
        <h2 className="text-base font-bold text-[#2A1373] mb-3">
          Live Holds &amp; Tatkal Bookings ({data.bookings.length})
        </h2>
        {loading ? (
          <p className="text-xs text-gray-500">Loading Tatkal lock monitor...</p>
        ) : data.bookings.length === 0 ? (
          <p className="text-xs text-gray-500">No Tatkal seat holds recorded yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500">
                <th className="py-2 pr-3">Hold ID</th>
                <th className="py-2 pr-3">User</th>
                <th className="py-2 pr-3">Train / Class</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">PNR / Refund Ref</th>
                <th className="py-2 pr-3">Expires At</th>
              </tr>
            </thead>
            <tbody>
              {data.bookings.map((b) => (
                <tr key={b.id} className="border-b border-gray-100">
                  <td className="py-2 pr-3 font-mono font-bold text-[#2A1373]">{b.id}</td>
                  <td className="py-2 pr-3">{b.userId}</td>
                  <td className="py-2 pr-3 font-semibold">
                    {b.trainNo} • {b.travelClass} ({b.quota})
                  </td>
                  <td className="py-2 pr-3">
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold ${
                        b.status === "CONFIRMED"
                          ? "bg-emerald-100 text-emerald-700"
                          : b.status === "HELD"
                          ? "bg-indigo-100 text-indigo-700"
                          : b.status === "LATE_PAYMENT_REFUND_PENDING"
                          ? "bg-rose-100 text-rose-700"
                          : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {b.status}
                    </span>
                  </td>
                  <td className="py-2 pr-3 font-mono">{b.pnr || b.refundRefId || "—"}</td>
                  <td className="py-2 pr-3 text-gray-500">
                    {new Date(b.lockExpiresAt).toLocaleTimeString()}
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
