import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

const SPARES_API = "/api/spares";

const INITIAL_FORM = {
  vehicleType: "bikes & scooters",
  brand: "",
  model: "",
  name: "",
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
        const hay = `${t} ${b} ${m} ${item.name || ""} ${item.category || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterType, filterBrand, filterModel, search]);

  const visibleItems = filtered.slice(0, pageSize);

  const openCreate = () => {
    navigate("/dashboard/spare-parts/products/CreateProduct");
  };

  const openEdit = (item) => {
    setEditingId(item.id || item._id);
    setForm({
      vehicleType: item.vehicleType || item.type || "bikes & scooters",
      brand: item.brand || item.vehicleBrand || "",
      model: item.model || item.vehicleModel || "",
      name: item.name || "",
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
    <div>
      <div className="page-header">
        <h1 className="page-title">Product List</h1>
        <button type="button" className="btn-primary" onClick={openCreate}>
          <i className="fa fa-plus mr-2" /> Create Product
        </button>
      </div>

      <div className="kanchira-card">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <select
            className="kanchira-input"
            style={{ width: "120px" }}
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
          >
            <option value={10}>10 / page</option>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
          </select>

          <div className="flex flex-wrap items-center gap-2">


            <input
              type="text"
              className="kanchira-input"
              style={{ width: "200px" }}
              placeholder="Search spare parts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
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
          <div className="overflow-x-auto">
            <table className="kanchira-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Image</th>
                  <th>Type</th>
                  <th>Vehicle Brand</th>
                  <th>Vehicle Model</th>
                  <th>Product Name</th>
                  <th>Part Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleItems.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="text-center py-8 text-gray-500">
                      No spare parts found. Click "+ Create Product" or add from Business portal.
                    </td>
                  </tr>
                ) : (
                  visibleItems.map((row, idx) => {
                    const rowId = row.id || row._id;
                    return (
                      <tr key={rowId || idx}>
                        <td>{idx + 1}</td>
                        <td>
                          {row.image ? (
                            <img
                              src={row.image}
                              alt={row.name}
                              className="w-11 h-11 object-contain rounded border bg-white"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded border bg-gray-100 flex items-center justify-center text-gray-400 text-xs">
                              <i className="fa fa-cog" />
                            </div>
                          )}
                        </td>
                        <td>{row.vehicleType || row.type || "—"}</td>
                        <td className="font-bold">{(row.brand || row.vehicleBrand || "—").toUpperCase()}</td>
                        <td>{row.model || row.vehicleModel || row.compatibility || "—"}</td>
                        <td className="font-medium">{row.name || "—"}</td>
                        <td>{row.category || row.partCategory || row.subCategory || "—"}</td>
                        <td>
                          <div className="font-semibold">₹{Number(row.price || 0).toLocaleString("en-IN")}</div>
                          {Number(row.totalPrice) > Number(row.price) && (
                            <div className="text-xs text-gray-500">
                              <span className="line-through mr-1">₹{Number(row.totalPrice).toLocaleString("en-IN")}</span>
                              {Number(row.discountPercent) > 0 && (
                                <span className="text-green-700 font-semibold">({row.discountPercent}% off)</span>
                              )}
                            </div>
                          )}
                        </td>
                        <td>
                          {row.stock !== undefined && row.stock !== null
                            ? `${row.stock} pcs`
                            : row.quantity !== undefined
                              ? `${row.quantity} pcs`
                              : row.inStock
                                ? "In Stock"
                                : "0 pcs"}
                        </td>
                        <td>
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                            {row.status || "Active"}
                          </span>
                        </td>
                        <td>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              className="btn-icon bg-blue-600 hover:bg-blue-700"
                              title="View"
                              onClick={() => setViewItem(row)}
                            >
                              <i className="fa fa-eye text-xs" />
                            </button>
                            <button
                              type="button"
                              className="btn-edit btn-icon"
                              title="Edit"
                              onClick={() => openEdit(row)}
                            >
                              <i className="fa fa-pencil text-xs" />
                            </button>
                            <button
                              type="button"
                              className="btn-danger btn-icon"
                              title="Delete"
                              onClick={() => handleDelete(rowId)}
                            >
                              <i className="fa fa-trash text-xs" />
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
                <label className="block text-xs font-semibold mb-1">Product Name *</label>
                <input
                  className="kanchira-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Front Disc Brake Pad Kit"
                  required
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
