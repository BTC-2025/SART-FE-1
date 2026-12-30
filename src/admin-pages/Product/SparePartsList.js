import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

const SPARES_API = "/api/spares";

const INITIAL_FORM = {
  vehicleType: "bikes & scooters",
  brand: "",
  model: "",
  name: "",
  productNumber: "",
  warranty: "",
  category: "Engine & Electricals",
  price: "",
  stock: "10",
  image: "",
  status: "Active",
  source: "Admin",
};

export default function SparePartsList() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageSize, setPageSize] = useState(10);
  const [filterType, setFilterType] = useState("All");
  const [filterBrand, setFilterBrand] = useState("All");
  const [filterModel, setFilterModel] = useState("All");
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [viewItem, setViewItem] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const loadSpares = async () => {
    setLoading(true);
    try {
      const res = await fetch(SPARES_API, { cache: "no-store" });
      const data = await res.json();
      const list = Array.isArray(data?.items)
        ? data.items
        : Array.isArray(data?.spares)
          ? data.spares
          : Array.isArray(data)
            ? data
            : [];
      setItems(list);
    } catch {
      toast.error("Failed to load spare parts.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSpares();
  }, []);

  const vehicleTypes = useMemo(() => {
    const set = new Set(items.map((i) => i.vehicleType || i.type).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [items]);

  const vehicleBrands = useMemo(() => {
    const set = new Set(items.map((i) => i.brand || i.vehicleBrand).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [items]);

  const vehicleModels = useMemo(() => {
    const set = new Set(items.map((i) => i.model || i.vehicleModel).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const t = item.vehicleType || item.type || "";
      const b = item.brand || item.vehicleBrand || "";
      const m = item.model || item.vehicleModel || "";
      if (filterType !== "All" && t !== filterType) return false;
      if (filterBrand !== "All" && b !== filterBrand) return false;
      if (filterModel !== "All" && m !== filterModel) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${t} ${b} ${m} ${item.name || ""} ${item.productNumber || item.partNumber || item.sku || ""} ${item.warranty || ""} ${item.category || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterType, filterBrand, filterModel, search]);

  const visibleItems = filtered.slice(0, pageSize);

  const openCreate = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id || item._id);
    setForm({
      vehicleType: item.vehicleType || item.type || "bikes & scooters",
      brand: item.brand || item.vehicleBrand || "",
      model: item.model || item.vehicleModel || "",
      name: item.name || "",
      productNumber: item.productNumber || item.partNumber || item.sku || "",
      warranty: item.warranty || item.warrantyPeriod || "",
      category: item.category || "Engine & Electricals",
      price: String(item.price || ""),
      stock: String(item.stock ?? "10"),
      image: item.image || "",
      status: item.status || "Active",
      source: item.source || "Admin",
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.brand.trim()) {
      toast.error("Product Name and Vehicle Brand are required.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price) || 0,
        stock: Number(form.stock) || 0,
      };
      const url = editingId ? `${SPARES_API}/${editingId}` : SPARES_API;
      const method = editingId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Save failed");
      toast.success(editingId ? "Spare part updated!" : "Spare part created!");
      setShowModal(false);
      loadSpares();
    } catch {
      toast.error("Failed to save spare part.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!id) return;
    try {
      const res = await fetch(`${SPARES_API}/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast.success("Spare part deleted!");
      loadSpares();
    } catch {
      toast.error("Delete failed.");
    }
  };

  return (
    <div style={{ width: "100%" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "16px",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: "#0f172a" }}>
          Spare Parts List
        </h2>
        <button
          type="button"
          onClick={openCreate}
          style={{
            background: "linear-gradient(135deg, #6d28d9, #4f46e5)",
            color: "#ffffff",
            border: "none",
            borderRadius: "999px",
            padding: "9px 18px",
            fontSize: "13px",
            fontWeight: 600,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            boxShadow: "0 4px 12px rgba(79, 70, 229, 0.25)",
          }}
        >
          <i className="fa fa-plus" />
          <span>Add Spare Part</span>
        </button>
      </div>

      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "18px",
          boxShadow: "0 1px 3px rgba(15, 23, 42, 0.04)",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            marginBottom: "16px",
          }}
        >
          <select
            className="kanchira-input"
            style={{
              width: "120px",
              padding: "7px 10px",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              fontSize: "13px",
              background: "#ffffff",
            }}
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
          >
            <option value={10}>10 / page</option>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
          </select>

          <input
            type="text"
            className="kanchira-input"
            style={{
              width: "240px",
              maxWidth: "100%",
              padding: "7px 12px",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              fontSize: "13px",
              background: "#ffffff",
            }}
            placeholder="Search spare parts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div
              className="spinner"
              style={{
                width: 40,
                height: 40,
                borderTopColor: "#52378A",
                borderColor: "rgba(100,1,1,0.2)",
                borderWidth: 4,
              }}
            />
          </div>
        ) : (
          <div style={{ overflowX: "auto", width: "100%" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
              <thead>
                <tr
                  style={{
                    background: "#f8fafc",
                    borderBottom: "1px solid #e2e8f0",
                    color: "#475569",
                    fontSize: "11.5px",
                    textTransform: "uppercase",
                    letterSpacing: "0.03em",
                  }}
                >
                  <th style={{ padding: "11px 12px", textAlign: "left", whiteSpace: "nowrap" }}>Image</th>
                  <th style={{ padding: "11px 12px", textAlign: "left", whiteSpace: "nowrap" }}>Vehicle Type</th>
                  <th style={{ padding: "11px 12px", textAlign: "left", whiteSpace: "nowrap" }}>Vehicle Brand</th>
                  <th style={{ padding: "11px 12px", textAlign: "left", whiteSpace: "nowrap" }}>Vehicle Model</th>
                  <th style={{ padding: "11px 12px", textAlign: "left", whiteSpace: "nowrap" }}>Spare Part Name</th>
                  <th style={{ padding: "11px 12px", textAlign: "left", whiteSpace: "nowrap" }}>Product Number</th>
                  <th style={{ padding: "11px 12px", textAlign: "left", whiteSpace: "nowrap" }}>Warranty</th>
                  <th style={{ padding: "11px 12px", textAlign: "left", whiteSpace: "nowrap" }}>Price</th>
                  <th style={{ padding: "11px 12px", textAlign: "left", whiteSpace: "nowrap" }}>Stock</th>
                  <th style={{ padding: "11px 12px", textAlign: "left", whiteSpace: "nowrap" }}>Status</th>
                  <th style={{ padding: "11px 12px", textAlign: "left", whiteSpace: "nowrap" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleItems.length === 0 ? (
                  <tr>
                    <td colSpan={11} style={{ textAlign: "center", padding: "32px 16px", color: "#64748b" }}>
                      No spare parts found. Click "+ Add Spare Part" or add from Business portal.
                    </td>
                  </tr>
                ) : (
                  visibleItems.map((row, idx) => {
                    const rowId = row.id || row._id;
                    const productNum = row.productNumber || row.partNumber || row.sku || row.id || "—";
                    const warrantyVal = row.warranty || row.warrantyPeriod || "";
                    return (
                      <tr key={rowId || idx} style={{ borderBottom: "1px solid #f1f5f9", verticalAlign: "middle" }}>
                        <td style={{ padding: "12px" }}>
                          {row.image ? (
                            <img
                              src={row.image}
                              alt={row.name}
                              style={{
                                width: "44px",
                                height: "44px",
                                objectFit: "contain",
                                borderRadius: "8px",
                                border: "1px solid #e2e8f0",
                                background: "#ffffff",
                                padding: "2px",
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                width: "44px",
                                height: "44px",
                                borderRadius: "8px",
                                border: "1px solid #e2e8f0",
                                background: "#f8fafc",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "#94a3b8",
                                fontSize: "13px",
                              }}
                            >
                              <i className="fa fa-cog" />
                            </div>
                          )}
                        </td>
                        <td style={{ padding: "12px", whiteSpace: "nowrap", textTransform: "capitalize", color: "#334155" }}>
                          {row.vehicleType || row.type || "—"}
                        </td>
                        <td style={{ padding: "12px", fontWeight: 700, color: "#0f172a", whiteSpace: "nowrap" }}>
                          {(row.brand || row.vehicleBrand || "—").toUpperCase()}
                        </td>
                        <td style={{ padding: "12px", color: "#334155", minWidth: "150px" }}>
                          {row.model || row.vehicleModel || (Array.isArray(row.compatible) ? row.compatible.join(", ") : row.compatibility) || "—"}
                        </td>
                        <td style={{ padding: "12px", fontWeight: 600, color: "#0f172a", minWidth: "180px" }}>
                          {row.name || "—"}
                        </td>
                        <td style={{ padding: "12px", fontFamily: "monospace", fontSize: "12px", color: "#475569", whiteSpace: "nowrap" }}>
                          {productNum}
                        </td>
                        <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                          {warrantyVal ? (
                            <span
                              style={{
                                display: "inline-block",
                                padding: "3px 10px",
                                borderRadius: "999px",
                                fontSize: "11.5px",
                                fontWeight: 600,
                                background: "#eff6ff",
                                color: "#1d4ed8",
                              }}
                            >
                              {warrantyVal}
                            </span>
                          ) : (
                            <span style={{ fontSize: "12px", color: "#94a3b8" }}>No Warranty</span>
                          )}
                        </td>
                        <td style={{ padding: "12px", whiteSpace: "nowrap", fontWeight: 700, color: "#0f172a" }}>
                          <div>₹{Number(row.price || 0).toLocaleString("en-IN")}</div>
                          {Number(row.totalPrice) > Number(row.price) && (
                            <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 500 }}>
                              <span style={{ textDecoration: "line-through", marginRight: "4px" }}>
                                ₹{Number(row.totalPrice).toLocaleString("en-IN")}
                              </span>
                              {Number(row.discountPercent) > 0 && (
                                <span style={{ color: "#15803d", fontWeight: 600 }}>({row.discountPercent}% off)</span>
                              )}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: "12px", whiteSpace: "nowrap", color: "#334155" }}>
                          {row.stock !== undefined && row.stock !== null
                            ? `${row.stock} pcs`
                            : row.quantity !== undefined
                              ? `${row.quantity} pcs`
                              : row.inStock
                                ? "In Stock"
                                : "0 pcs"}
                        </td>
                        <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                          <span
                            style={{
                              display: "inline-block",
                              padding: "3px 10px",
                              borderRadius: "999px",
                              fontSize: "11.5px",
                              fontWeight: 600,
                              background: "#dcfce7",
                              color: "#15803d",
                            }}
                          >
                            {row.status || "Active"}
                          </span>
                        </td>
                        <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <button
                              type="button"
                              title="View"
                              onClick={() => setViewItem(row)}
                              style={{
                                width: "28px",
                                height: "28px",
                                borderRadius: "7px",
                                border: "none",
                                background: "#2563eb",
                                color: "#ffffff",
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              <i className="fa fa-eye" style={{ fontSize: "12px" }} />
                            </button>
                            <button
                              type="button"
                              title="Edit"
                              onClick={() => openEdit(row)}
                              style={{
                                width: "28px",
                                height: "28px",
                                borderRadius: "7px",
                                border: "1px solid #cbd5e1",
                                background: "#ffffff",
                                color: "#334155",
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              <i className="fa fa-pencil" style={{ fontSize: "12px" }} />
                            </button>
                            <button
                              type="button"
                              title="Delete"
                              onClick={() => handleDelete(rowId)}
                              style={{
                                width: "28px",
                                height: "28px",
                                borderRadius: "7px",
                                border: "none",
                                background: "#dc2626",
                                color: "#ffffff",
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              <i className="fa fa-trash" style={{ fontSize: "12px" }} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold mb-4" style={{ color: "#52378A" }}>
              {editingId ? "Edit Spare Part" : "Create Spare Part"}
            </h2>
            <form onSubmit={handleSave} className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Vehicle Type</label>
                <select
                  className="kanchira-input"
                  value={form.vehicleType}
                  onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
                >
                  <option value="bikes & scooters">bikes &amp; scooters</option>
                  <option value="cars">cars</option>
                  <option value="buses">buses</option>
                  <option value="commercial trucks">commercial trucks</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Vehicle Brand *</label>
                <input
                  className="kanchira-input"
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  placeholder="e.g. TVS, TATA"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Vehicle Model</label>
                <input
                  className="kanchira-input"
                  value={form.model}
                  onChange={(e) => setForm({ ...form, model: e.target.value })}
                  placeholder="e.g. Ntorq 150, Swift"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Part Category</label>
                <input
                  className="kanchira-input"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="e.g. Brakes & Suspension"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold mb-1">Spare Part Name *</label>
                <input
                  className="kanchira-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Front Disc Brake Pad Kit"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Product Number</label>
                <input
                  className="kanchira-input"
                  value={form.productNumber}
                  onChange={(e) => setForm({ ...form, productNumber: e.target.value })}
                  placeholder="e.g. SP-TVS-4021"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Warranty (if any)</label>
                <input
                  className="kanchira-input"
                  value={form.warranty}
                  onChange={(e) => setForm({ ...form, warranty: e.target.value })}
                  placeholder="e.g. 6 Months, 1 Year, or leave blank"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Price (₹)</label>
                <input
                  type="number"
                  className="kanchira-input"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="420"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Stock (pcs)</label>
                <input
                  type="number"
                  className="kanchira-input"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold mb-1">Image URL</label>
                <input
                  className="kanchira-input"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="https://... or /images/..."
                />
              </div>
              <div className="col-span-2 flex justify-end gap-2 mt-3">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setViewItem(null)}
        >
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-2" style={{ color: "#52378A" }}>
              {viewItem.name}
            </h3>
            <p className="text-sm text-gray-600 mb-1">
              <strong>Type:</strong> {viewItem.vehicleType || viewItem.type}
            </p>
            <p className="text-sm text-gray-600 mb-1">
              <strong>Brand / Model:</strong> {viewItem.brand} — {viewItem.model}
            </p>
            <p className="text-sm text-gray-600 mb-1">
              <strong>Category:</strong> {viewItem.category}
            </p>
            <p className="text-sm text-gray-600 mb-4">
              <strong>Price:</strong> ₹{Number(viewItem.price || 0).toLocaleString("en-IN")} •{" "}
              <strong>Stock:</strong> {viewItem.stock ?? 0} pcs
            </p>
            <div className="flex justify-end">
              <button type="button" className="btn-primary" onClick={() => setViewItem(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
