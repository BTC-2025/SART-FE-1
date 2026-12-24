import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";

const getApiBase = () =>
  typeof window !== "undefined" &&
  window.location.hostname === "localhost" &&
  window.location.port !== "3005"
    ? "http://localhost:3005"
    : "";

export default function UsedVehiclesManager({ isSuperAdmin = false }) {
  const [tab, setTab] = useState("pending");
  const [pendingList, setPendingList] = useState([]);
  const [approvedList, setApprovedList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [remarksMap, setRemarksMap] = useState({});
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
            remarksMap[vehicleId] ||
            (action === "APPROVE"
              ? isSuperAdmin
                ? "Approved for BuyUsedCars listing."
                : "RC and photos verified."
              : "Rejected during review."),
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

  const activeList = tab === "pending" ? pendingList : approvedList;

  return (
    <div style={{ padding: "20px", maxWidth: "1200px", margin: "0 auto" }}>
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
            Used Vehicle Approvals ({isSuperAdmin ? "Super Admin" : "Admin"})
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#64748b" }}>
            {isSuperAdmin
              ? "Review Admin-verified used vehicles (PENDING_SUPERADMIN) for final BuyUsedCars listing."
              : "Verify RC & photos of user-submitted used vehicles (PENDING_ADMIN) before Super Admin review."}
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          style={{
            padding: "8px 14px",
            borderRadius: "8px",
            border: "1px solid #cbd5e1",
            background: "#ffffff",
            fontWeight: 600,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          Refresh
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "18px" }}>
        <button
          type="button"
          onClick={() => setTab("pending")}
          style={{
            padding: "8px 16px",
            borderRadius: "9999px",
            border: "none",
            background: tab === "pending" ? "#2a1373" : "#e2e8f0",
            color: tab === "pending" ? "#ffffff" : "#334155",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          Pending Queue ({pendingList.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("approved")}
          style={{
            padding: "8px 16px",
            borderRadius: "9999px",
            border: "none",
            background: tab === "approved" ? "#059669" : "#e2e8f0",
            color: tab === "approved" ? "#ffffff" : "#334155",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          Approved Live ({approvedList.length})
        </button>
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
            border: "1px dashed #cbd5e1",
            borderRadius: "14px",
            color: "#64748b",
          }}
        >
          No vehicles in {tab === "pending" ? "Pending Queue" : "Approved Live"}.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {activeList.map((v) => {
            const rawMainImg = Array.isArray(v.photoUrls) && v.photoUrls.length > 0 ? v.photoUrls[0] : "";
            const mainImgUrl = rawMainImg
              ? rawMainImg.startsWith("/")
                ? `http://localhost:3005${rawMainImg}`
                : rawMainImg
              : "";
            const colDivider = { borderLeft: "1px solid #e2e8f0", paddingLeft: "10px", minWidth: 0 };
            return (
              <div
                key={v.vehicleId}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "12px",
                  padding: "8px 12px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                  flexWrap: "nowrap",
                  overflowX: "auto",
                  boxShadow: "0 1px 3px rgba(15,23,42,0.04)",
                }}
              >
                {/* 1. Main Image Thumbnail */}
                <div style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
                  <div
                    style={{
                      width: "52px",
                      height: "36px",
                      borderRadius: "6px",
                      overflow: "hidden",
                      background: "#f8fafc",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    {mainImgUrl ? (
                      <img
                        src={mainImgUrl}
                        alt={v.vehicleName}
                        style={{ width: "100%", height: "100%", objectFit: "contain" }}
                      />
                    ) : (
                      <span style={{ fontSize: "9px", color: "#94a3b8" }}>No Img</span>
                    )}
                  </div>
                </div>

                {/* 2. Vehicle ID */}
                <div style={{ ...colDivider, flexShrink: 0 }}>
                  <div style={{ fontSize: "11px", fontWeight: 800, color: "#2a1373", whiteSpace: "nowrap" }}>
                    {v.vehicleId}
                  </div>
                </div>

                {/* 3. Status Pill */}
                <div style={{ ...colDivider, flexShrink: 0 }}>
                  <span
                    style={{
                      fontSize: "9.5px",
                      fontWeight: 700,
                      padding: "3px 8px",
                      borderRadius: "9999px",
                      background: v.status === "APPROVED" ? "#dcfce7" : v.status === "REJECTED" ? "#fee2e2" : "#fef3c7",
                      color: v.status === "APPROVED" ? "#166534" : v.status === "REJECTED" ? "#991b1b" : "#92400e",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {v.status}
                  </span>
                </div>

                {/* 4. Vehicle Name & Model */}
                <div style={{ ...colDivider, flex: "1 1 120px" }}>
                  <div style={{ fontSize: "11.5px", fontWeight: 800, color: "#0f172a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {v.vehicleName}
                  </div>
                  <div style={{ fontSize: "10px", color: "#64748b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {v.brand} • {v.modelVariant || v.model} • {v.vehicleType}
                  </div>
                </div>

                {/* 5. Owner & User ID */}
                <div style={{ ...colDivider, flex: "1 1 140px", fontSize: "10.5px", color: "#334155", lineHeight: 1.35 }}>
                  <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    <strong>Owner:</strong> {v.ownerName}
                  </div>
                  <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: "#475569" }} title={v.userId}>
                    <strong>User ID:</strong> {v.userId}
                  </div>
                </div>

                {/* 6. Plate & RC */}
                <div style={{ ...colDivider, flexShrink: 0, fontSize: "10.5px", color: "#334155", lineHeight: 1.35, whiteSpace: "nowrap" }}>
                  <div><strong>Plate:</strong> {v.plateNumber}</div>
                  <div><strong>RC:</strong> {v.rcNumber}</div>
                </div>

                {/* 7. DL */}
                <div style={{ ...colDivider, flexShrink: 0, fontSize: "10.5px", color: "#334155", lineHeight: 1.35, whiteSpace: "nowrap" }}>
                  <div><strong>DL:</strong></div>
                  <div>{v.drivingLicenseNumber || "N/A"}</div>
                </div>

                {/* 8. KMs & Price */}
                <div style={{ ...colDivider, flexShrink: 0, fontSize: "10.5px", color: "#334155", lineHeight: 1.35, whiteSpace: "nowrap" }}>
                  <div><strong>KMs:</strong> {Number(v.kilometersTraveled || 0).toLocaleString("en-IN")} km</div>
                  <div><strong>Price:</strong> ₹{Number(v.expectedPrice || 0).toLocaleString("en-IN")}</div>
                </div>

                {/* 9. RC Copy */}
                <div style={{ ...colDivider, flexShrink: 0, fontSize: "10.5px", color: "#334155", lineHeight: 1.35, whiteSpace: "nowrap" }}>
                  <div><strong>RC Copy:</strong></div>
                  <a
                    href={v.rcCopyUrl?.startsWith("/") ? `http://localhost:3005${v.rcCopyUrl}` : v.rcCopyUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: "#2563eb", fontWeight: 600, textDecoration: "none" }}
                  >
                    View RC ↗
                  </a>
                </div>

                {/* 10. Pending Actions */}
                {tab === "pending" && (
                  <div style={{ ...colDivider, display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
                    <input
                      type="text"
                      placeholder="Remarks..."
                      value={remarksMap[v.vehicleId] || ""}
                      onChange={(e) => setRemarksMap((prev) => ({ ...prev, [v.vehicleId]: e.target.value }))}
                      style={{
                        border: "1px solid #cbd5e1",
                        borderRadius: "6px",
                        padding: "5px 7px",
                        fontSize: "10.5px",
                        width: "90px",
                      }}
                    />
                    <button
                      type="button"
                      disabled={processingId === v.vehicleId}
                      onClick={() => handleReview(v.vehicleId, "APPROVE")}
                      style={{
                        padding: "5px 10px",
                        borderRadius: "6px",
                        border: "none",
                        background: "#059669",
                        color: "#ffffff",
                        fontWeight: 700,
                        fontSize: "10.5px",
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {isSuperAdmin ? "Final Approve" : "Approve"}
                    </button>
                    <button
                      type="button"
                      disabled={processingId === v.vehicleId}
                      onClick={() => handleReview(v.vehicleId, "REJECT")}
                      style={{
                        padding: "5px 9px",
                        borderRadius: "6px",
                        border: "1px solid #fecaca",
                        background: "#fee2e2",
                        color: "#dc2626",
                        fontWeight: 700,
                        fontSize: "10.5px",
                        cursor: "pointer",
                      }}
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
