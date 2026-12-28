import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";

const getApiBase = () =>
  typeof window !== "undefined" &&
  window.location.hostname === "localhost" &&
  window.location.port !== "3005"
    ? "http://localhost:3005"
    : "";

export default function UsedVehiclesManager({ isSuperAdmin = false }) {
  const [tab, setTab] = useState("all_hub");
  const [pendingList, setPendingList] = useState([]);
  const [approvedList, setApprovedList] = useState([]);
  const [hubVehicles, setHubVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [remarksMap, setRemarksMap] = useState({});
  const [processingId, setProcessingId] = useState(null);
  const [newForm, setNewForm] = useState({
    vehicleType: "Car",
    brand: "",
    model: "",
    year: String(new Date().getFullYear()),
    price: "",
    kmDriven: "0",
    fuel: "Petrol",
    transmission: "Automatic",
    ownership: "Brand New",
    location: "",
    image: "",
    launchTag: "Admin New Launch",
  });
  const [addingAdminVehicle, setAddingAdminVehicle] = useState(false);

  const handleAdminImageFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setNewForm((prev) => ({ ...prev, image: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const loadData = async () => {
    setLoading(true);
    const base = getApiBase();
    const pendingUrl = isSuperAdmin
      ? `${base}/api/superadmin/used-vehicles/pending`
      : `${base}/api/admin/used-vehicles/pending`;
    const approvedUrl = `${base}/api/used-vehicles`;
    const hubUrl = `${base}/api/admin/vehicles-hub?viewer=ADMIN`;

    try {
      const [pRes, aRes, hRes] = await Promise.all([
        fetch(pendingUrl, { cache: "no-store" }),
        fetch(approvedUrl, { cache: "no-store" }),
        fetch(hubUrl, { cache: "no-store" }),
      ]);
      if (pRes.ok) {
        const pData = await pRes.json();
        setPendingList(Array.isArray(pData.data) ? pData.data : []);
      }
      if (aRes.ok) {
        const aData = await aRes.json();
        setApprovedList(Array.isArray(aData.data) ? aData.data : []);
      }
      if (hRes.ok) {
        const hData = await hRes.json();
        setHubVehicles(Array.isArray(hData.data) ? hData.data : []);
      }
    } catch {
      toast.error("Failed to load vehicles from server.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddAdminVehicle = async (e) => {
    e.preventDefault();
    if (!newForm.brand.trim() || !newForm.model.trim()) {
      toast.error("Brand and model are required.");
      return;
    }
    setAddingAdminVehicle(true);
    const base = getApiBase();
    try {
      const res = await fetch(`${base}/api/admin/vehicles-hub`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newForm,
          sourceType: "ADMIN_NEW",
          dealerName: isSuperAdmin ? "SART Super Admin" : "SART Admin",
        }),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.message || "Failed to add vehicle.");
        return;
      }
      toast.success("Admin new vehicle added (visible only in Admin).");
      setNewForm({
        vehicleType: "Car",
        brand: "",
        model: "",
        year: String(new Date().getFullYear()),
        price: "",
        kmDriven: "0",
        fuel: "Petrol",
        transmission: "Automatic",
        ownership: "Brand New",
        location: "",
        image: "",
        launchTag: "Admin New Launch",
      });
      await loadData();
    } catch {
      toast.error("Network error while adding vehicle.");
    } finally {
      setAddingAdminVehicle(false);
    }
  };

  const handleHubStatus = async (id, status) => {
    const base = getApiBase();
    const res = await fetch(`${base}/api/admin/vehicles-hub`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const data = await res.json();
    if (data.success) {
      toast.success(`Vehicle ${id} marked ${status}`);
      loadData();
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

      {/* Admin Add New Vehicle Form (Admin-only, hidden from Business) */}
      <form
        onSubmit={handleAddAdminVehicle}
        style={{
          background: "#ffffff",
          border: "1.5px solid rgba(168, 85, 247, 0.4)",
          borderRadius: "20px",
          padding: "16px 18px",
          marginBottom: "18px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))",
            gap: "10px",
            alignItems: "center",
          }}
        >
          <select
            className="kanchira-input text-black"
            value={newForm.vehicleType}
            onChange={(e) => setNewForm({ ...newForm, vehicleType: e.target.value })}
          >
            {["Car", "Bike", "Auto", "Bus", "Truck"].map((vt) => (
              <option key={vt} value={vt}>{vt}</option>
            ))}
          </select>
          <input
            type="text"
            className="kanchira-input text-black"
            placeholder="Vehicle Brand (e.g. Tata)"
            value={newForm.brand}
            onChange={(e) => setNewForm({ ...newForm, brand: e.target.value })}
          />
          <input
            type="text"
            className="kanchira-input text-black"
            placeholder="Vehicle Model (e.g. Sierra EV)"
            value={newForm.model}
            onChange={(e) => setNewForm({ ...newForm, model: e.target.value })}
          />
          <input
            type="number"
            className="kanchira-input text-black"
            placeholder="Model Year (e.g. 2026)"
            value={newForm.year}
            onChange={(e) => setNewForm({ ...newForm, year: e.target.value })}
          />
          <input
            type="number"
            className="kanchira-input text-black"
            placeholder="KM Driven (e.g. 0 or 10000)"
            value={newForm.kmDriven}
            onChange={(e) => setNewForm({ ...newForm, kmDriven: e.target.value })}
          />
          <input
            type="number"
            className="kanchira-input text-black"
            placeholder="Vehicle Price (₹)"
            value={newForm.price}
            onChange={(e) => setNewForm({ ...newForm, price: e.target.value })}
          />
          <select
            className="kanchira-input text-black"
            value={newForm.fuel}
            onChange={(e) => setNewForm({ ...newForm, fuel: e.target.value })}
          >
            {["Petrol", "Diesel", "Electric", "CNG", "Hybrid"].map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
          <select
            className="kanchira-input text-black"
            value={newForm.transmission}
            onChange={(e) => setNewForm({ ...newForm, transmission: e.target.value })}
          >
            {["Automatic", "Manual"].map((tr) => (
              <option key={tr} value={tr}>{tr}</option>
            ))}
          </select>
          <input
            type="text"
            className="kanchira-input text-black"
            placeholder="Location / City"
            value={newForm.location}
            onChange={(e) => setNewForm({ ...newForm, location: e.target.value })}
          />
          <input
            type="text"
            className="kanchira-input text-black"
            placeholder="Launch Tag"
            value={newForm.launchTag}
            onChange={(e) => setNewForm({ ...newForm, launchTag: e.target.value })}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <label
              style={{
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                border: "1.5px dashed rgba(147, 51, 234, 0.55)",
                borderRadius: "12px",
                padding: "8px 14px",
                fontSize: "12.5px",
                fontWeight: 700,
                color: "#4c1d95",
                background: "#f5f3ff",
              }}
            >
              <i className="fa fa-upload" />
              <span>Choose Vehicle Image</span>
              <input type="file" accept="image/*" style={{ display: "none" }} onChange={handleAdminImageFile} />
            </label>
            {newForm.image && (
              <img
                src={newForm.image}
                alt="Vehicle preview"
                style={{
                  width: "72px",
                  height: "72px",
                  objectFit: "contain",
                  borderRadius: "12px",
                  border: "1.5px solid rgba(168, 85, 247, 0.45)",
                  background: "#ffffff",
                }}
              />
            )}
          </div>
          <button
            type="submit"
            disabled={addingAdminVehicle}
            className="sart-neon-pill-btn"
            style={{ padding: "10px 22px", fontSize: "12.5px", cursor: "pointer" }}
          >
            {addingAdminVehicle ? "Adding..." : "+ Admin Add New Vehicle"}
          </button>
        </div>
      </form>

      {/* Tabs */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginBottom: "18px" }}>
        {[
          { id: "all_hub", label: `All Vehicles (${hubVehicles.length})` },
          { id: "dealer_new", label: `Dealer New Launches (${hubVehicles.filter((v) => v.sourceType === "DEALER_NEW").length})` },
          { id: "admin_new", label: `Admin New Vehicles (${hubVehicles.filter((v) => v.sourceType === "ADMIN_NEW").length})` },
          { id: "pending", label: `User Used Pending (${pendingList.length})` },
          { id: "approved", label: `User Used Approved (${approvedList.length})` },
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

      {["all_hub", "dealer_new", "admin_new"].includes(tab) ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "14px" }}>
          {hubVehicles
            .filter((v) =>
              tab === "dealer_new"
                ? v.sourceType === "DEALER_NEW"
                : tab === "admin_new"
                  ? v.sourceType === "ADMIN_NEW"
                  : true
            )
            .map((v) => (
              <div
                key={v.id}
                style={{
                  background: "#ffffff",
                  border: "1.5px solid rgba(168, 85, 247, 0.35)",
                  borderRadius: "16px",
                  padding: "14px 16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ fontSize: "11px", fontWeight: 800, color: "#7c3aed" }}>{v.id}</span>
                  <span
                    style={{
                      fontSize: "10.5px",
                      fontWeight: 800,
                      padding: "2px 8px",
                      borderRadius: "9999px",
                      background:
                        v.sourceType === "DEALER_NEW"
                          ? "#fef3c7"
                          : v.sourceType === "ADMIN_NEW"
                            ? "#ede9fe"
                            : "#e0f2fe",
                      color:
                        v.sourceType === "DEALER_NEW"
                          ? "#92400e"
                          : v.sourceType === "ADMIN_NEW"
                            ? "#5b21b6"
                            : "#0369a1",
                    }}
                  >
                    {v.sourceType === "DEALER_NEW"
                      ? "Dealer Newly Launched"
                      : v.sourceType === "ADMIN_NEW"
                        ? "Admin Only New"
                        : "User Used"}
                  </span>
                </div>
                <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                  {v.image ? (
                    <img
                      src={v.image}
                      alt={`${v.brand} ${v.model}`}
                      style={{
                        width: "84px",
                        height: "84px",
                        objectFit: "contain",
                        borderRadius: "12px",
                        border: "1.5px solid rgba(168, 85, 247, 0.35)",
                        background: "#f8fafc",
                        flexShrink: 0,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: "84px",
                        height: "84px",
                        borderRadius: "12px",
                        border: "1.5px dashed rgba(168, 85, 247, 0.3)",
                        background: "#f5f3ff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#7c3aed",
                        fontSize: "22px",
                        flexShrink: 0,
                      }}
                    >
                      <i className="fa fa-car" />
                    </div>
                  )}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>
                      {v.brand} {v.model} ({v.year})
                    </div>
                    <div style={{ fontSize: "12px", color: "#475569", marginTop: "2px" }}>
                      Type: <strong>{v.vehicleType}</strong> • {Number(v.kmDriven || 0).toLocaleString("en-IN")} km
                    </div>
                    <div style={{ fontSize: "11.5px", color: "#64748b", marginTop: "2px" }}>
                      {v.fuel} • {v.transmission} • {v.ownership || "1st Owner"}
                      {v.location ? ` • ${v.location}` : ""}
                    </div>
                    <div style={{ fontSize: "11.5px", color: "#475569", marginTop: "2px" }}>
                      By: <strong>{v.dealerName || "User"}</strong>
                    </div>
                    <div style={{ fontSize: "15px", fontWeight: 800, color: "#2a1373", marginTop: "4px" }}>
                      ₹{Number(v.price || 0).toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "4px" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: v.status === "APPROVED" ? "#059669" : "#d97706" }}>
                    {v.status}
                  </span>
                  {v.sourceType !== "USER_USED" && v.status === "PENDING_APPROVAL" && (
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        onClick={() => handleHubStatus(v.id, "APPROVED")}
                        style={{ padding: "4px 10px", borderRadius: "9999px", border: "none", background: "#059669", color: "#fff", fontSize: "11px", fontWeight: 700, cursor: "pointer" }}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHubStatus(v.id, "REJECTED")}
                        style={{ padding: "4px 10px", borderRadius: "9999px", border: "none", background: "#dc2626", color: "#fff", fontSize: "11px", fontWeight: 700, cursor: "pointer" }}
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
        </div>
      ) : loading ? (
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
