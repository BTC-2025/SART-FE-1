import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";

const getApiBase = () =>
  typeof window !== "undefined" &&
  window.location.hostname === "localhost" &&
  window.location.port !== "3005"
    ? "http://localhost:3005"
    : "";

export default function UsedVehiclesManager({ isSuperAdmin = false }) {
  const [tab, setTab] = useState("all");
  const [pendingList, setPendingList] = useState([]);
  const [approvedList, setApprovedList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  const loadData = async () => {
    setLoading(true);
    const base = getApiBase();
    const pendingUrl = isSuperAdmin
      ? `${base}/api/superadmin/used-vehicles/pending`
      : `${base}/api/admin/used-vehicles/pending`;
    const approvedUrl = `${base}/api/used-vehicles`;

    try {
      const [pRes, aRes] = await Promise.all([
        fetch(pendingUrl, { cache: "no-store" }),
        fetch(approvedUrl, { cache: "no-store" }),
      ]);
      if (pRes.ok) {
        const pData = await pRes.json();
        setPendingList(Array.isArray(pData.data) ? pData.data : []);
      }
      if (aRes.ok) {
        const aData = await aRes.json();
        setApprovedList(Array.isArray(aData.data) ? aData.data : []);
      }
    } catch {
      toast.error("Failed to load used vehicles from server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [isSuperAdmin]);

  const handleReview = async (vehicleId, action) => {
    setProcessingId(vehicleId);
    const base = getApiBase();
    const reviewUrl = isSuperAdmin
      ? `${base}/api/superadmin/used-vehicles/${encodeURIComponent(vehicleId)}/review`
      : `${base}/api/admin/used-vehicles/${encodeURIComponent(vehicleId)}/review`;

    try {
      const res = await fetch(reviewUrl, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          remarks:
            action === "APPROVE"
              ? isSuperAdmin
                ? "Approved for BuyUsedCars listing."
                : "RC and photos verified."
              : "Rejected during review.",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.message || "Failed to update vehicle status.");
        return;
      }
      toast.success(
        action === "APPROVE"
          ? isSuperAdmin
            ? `${vehicleId} is now APPROVED & live on BuyUsedCars!`
            : `${vehicleId} approved & forwarded to Super Admin!`
          : `${vehicleId} rejected.`
      );
      await loadData();
    } catch {
      toast.error("Network error while reviewing vehicle.");
    } finally {
      setProcessingId(null);
    }
  };

  const allUserList = [
    ...pendingList,
    ...approvedList.filter(
      (a) => !pendingList.some((p) => (p.vehicleId || p.id) === (a.vehicleId || a.id))
    ),
  ];

  const activeList =
    tab === "pending" ? pendingList : tab === "approved" ? approvedList : allUserList;

  return (
    <div style={{ padding: "20px", maxWidth: "1300px", margin: "0 auto" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "18px",
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: "22px", fontWeight: 800, color: "#0f172a" }}>
            User Used Vehicles ({isSuperAdmin ? "Super Admin" : "Admin"})
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#64748b" }}>
            User-submitted used vehicles with image, type, brand, model, year, fuel, km, price, RC &amp; plate number.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="sart-neon-outline-pill"
          style={{ padding: "8px 16px", fontWeight: 700, fontSize: "12.5px", cursor: "pointer" }}
        >
          Refresh
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginBottom: "18px" }}>
        {[
          { id: "all", label: `All User Vehicles (${allUserList.length})` },
          { id: "pending", label: `Pending Queue (${pendingList.length})` },
          { id: "approved", label: `Approved Live (${approvedList.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={tab === t.id ? "sart-neon-pill-btn" : "sart-neon-outline-pill"}
            style={{ padding: "8px 16px", fontSize: "12.5px", fontWeight: 700, cursor: "pointer" }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
          Loading used vehicles...
        </div>
      ) : activeList.length === 0 ? (
        <div
          style={{
            padding: "48px 20px",
            textAlign: "center",
            background: "#ffffff",
            border: "1.5px dashed rgba(168, 85, 247, 0.35)",
            borderRadius: "16px",
            color: "#64748b",
          }}
        >
          No user-added used vehicles in this view.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {activeList.map((v, idx) => {
            const vid = v.vehicleId || v.id || `VEH-${idx + 1}`;
            const img =
              (Array.isArray(v.photoUrls) && v.photoUrls[0]) ||
              v.image ||
              (Array.isArray(v.images) && v.images[0]) ||
              v.rcCopyUrl ||
              "";
            const price = Number(v.expectedPrice || v.price || 0);
            const km = Number(v.kilometersTraveled ?? v.kmDriven ?? v.kms ?? 0);
            const year = v.year || (v.purchasedOn ? String(v.purchasedOn).slice(0, 4) : "") || "—";
            const fuel = v.fuelType || v.fuel || "—";
            const isPending = v.status !== "APPROVED" && v.status !== "REJECTED";

            return (
              <div
                key={vid}
                style={{
                  background: "#ffffff",
                  border: "1.5px solid rgba(168, 85, 247, 0.35)",
                  borderRadius: "16px",
                  padding: "12px 16px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "16px",
                  overflowX: "auto",
                  whiteSpace: "nowrap",
                }}
              >
                {/* 1. Left Side: Vehicle Image */}
                <div style={{ display: "flex", alignItems: "center", gap: "14px", flexShrink: 0 }}>
                  {img ? (
                    <img
                      src={img}
                      alt={`${v.brand || ""} ${v.model || ""}`}
                      style={{
                        width: "84px",
                        height: "64px",
                        objectFit: "contain",
                        borderRadius: "10px",
                        border: "1.5px solid rgba(168, 85, 247, 0.4)",
                        background: "#f8fafc",
                        flexShrink: 0,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: "84px",
                        height: "64px",
                        borderRadius: "10px",
                        border: "1.5px dashed rgba(168, 85, 247, 0.3)",
                        background: "#f5f3ff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#7c3aed",
                        fontSize: "20px",
                        flexShrink: 0,
                      }}
                    >
                      <i className="fa fa-car" />
                    </div>
                  )}
                </div>

                {/* 2-10. Single-Row Vehicle Specs */}
                <div style={{ display: "flex", alignItems: "center", gap: "20px", flex: 1 }}>
                  <div>
                    <span style={{ display: "block", fontSize: "10px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Type</span>
                    <strong style={{ fontSize: "13px", color: "#0f172a" }}>{v.vehicleType || "Car"}</strong>
                  </div>
                  <div>
                    <span style={{ display: "block", fontSize: "10px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Brand</span>
                    <strong style={{ fontSize: "13px", color: "#0f172a" }}>{v.brand || "—"}</strong>
                  </div>
                  <div>
                    <span style={{ display: "block", fontSize: "10px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Model</span>
                    <strong style={{ fontSize: "13px", color: "#0f172a" }}>{v.model || "—"}</strong>
                  </div>
                  <div>
                    <span style={{ display: "block", fontSize: "10px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Year</span>
                    <strong style={{ fontSize: "13px", color: "#0f172a" }}>{year}</strong>
                  </div>
                  <div>
                    <span style={{ display: "block", fontSize: "10px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Fuel</span>
                    <strong style={{ fontSize: "13px", color: "#0f172a" }}>{fuel}</strong>
                  </div>
                  <div>
                    <span style={{ display: "block", fontSize: "10px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>KM Traveled</span>
                    <strong style={{ fontSize: "13px", color: "#0f172a" }}>{km.toLocaleString("en-IN")} km</strong>
                  </div>
                  <div>
                    <span style={{ display: "block", fontSize: "10px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Total Price</span>
                    <strong style={{ fontSize: "14px", color: "#2a1373", fontWeight: 800 }}>₹{price.toLocaleString("en-IN")}</strong>
                  </div>
                  <div>
                    <span style={{ display: "block", fontSize: "10px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>RC Number</span>
                    <strong style={{ fontSize: "13px", color: "#0f172a" }}>{v.rcNumber || "—"}</strong>
                  </div>
                  <div>
                    <span style={{ display: "block", fontSize: "10px", color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>Number Plate</span>
                    <strong style={{ fontSize: "13px", color: "#0f172a" }}>{v.plateNumber || "—"}</strong>
                  </div>
                </div>

                {/* 11. Status / Actions */}
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                  {isPending ? (
                    <>
                      <button
                        type="button"
                        disabled={processingId === vid}
                        onClick={() => handleReview(vid, "APPROVE")}
                        className="sart-neon-pill-btn"
                        style={{ padding: "6px 14px", fontSize: "12px", cursor: "pointer" }}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={processingId === vid}
                        onClick={() => handleReview(vid, "REJECT")}
                        style={{
                          padding: "6px 14px",
                          borderRadius: "9999px",
                          border: "1px solid #fecaca",
                          background: "#fef2f2",
                          color: "#dc2626",
                          fontSize: "12px",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Reject
                      </button>
                    </>
                  ) : (
                    <span
                      style={{
                        padding: "4px 12px",
                        borderRadius: "9999px",
                        fontSize: "11.5px",
                        fontWeight: 800,
                        background: v.status === "APPROVED" ? "#dcfce7" : "#fee2e2",
                        color: v.status === "APPROVED" ? "#166534" : "#dc2626",
                      }}
                    >
                      {v.status}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
