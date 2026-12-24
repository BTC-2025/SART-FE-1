import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  getSubCategories,
  getCategories,
  createSubCategory,
  updateSubCategory,
  deleteSubCategory,
} from "../../services/api";

const INITIAL_FORM = {
  name: "",
  categoryId: "",
  skuPrefix: "",
  vehicleType: "All Vehicle Types",
  image: "",
  status: "Active",
};

export default function SparePartSubcategories() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageSize, setPageSize] = useState(10);
  const [filterParent, setFilterParent] = useState("All");
  const [filterType, setFilterType] = useState("All");
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [viewItem, setViewItem] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [subRes, catRes] = await Promise.all([getSubCategories(), getCategories()]);
      const subList = Array.isArray(subRes.data?.SubCategories)
        ? subRes.data.SubCategories
        : Array.isArray(subRes.data?.subCategories)
        ? subRes.data.subCategories
        : Array.isArray(subRes.data?.data)
        ? subRes.data.data
        : [];
      const catList = Array.isArray(catRes.data?.categories)
        ? catRes.data.categories
        : Array.isArray(catRes.data?.data)
        ? catRes.data.data
        : [];
      setItems(subList);
      setCategories(catList);
    } catch {
      toast.error("Failed to load spare part subcategories.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const catNameById = useMemo(() => {
    const map = {};
    categories.forEach((c) => {
      if (c?._id) map[c._id] = c.name;
    });
    return map;
  }, [categories]);

  const parentOptions = useMemo(() => {
    return ["All", ...categories.map((c) => c.name).filter(Boolean)];
  }, [categories]);

  const vehicleTypes = useMemo(() => {
    const set = new Set(items.map((i) => i.vehicleType).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const parentName =
        item.category?.name ||
        item.categoryId?.name ||
        catNameById[item.categoryId] ||
        catNameById[item.category] ||
        "";
      if (filterParent !== "All" && parentName !== filterParent) return false;
      if (filterType !== "All" && (item.vehicleType || "") !== filterType) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${item.name || ""} ${parentName} ${item.skuPrefix || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterParent, filterType, search, catNameById]);

  const visibleItems = filtered.slice(0, pageSize);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...INITIAL_FORM, categoryId: categories[0]?._id || "" });
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditingId(item._id || item.id);
    setForm({
      name: item.name || "",
      categoryId: item.categoryId?._id || item.categoryId || item.category?._id || item.category || "",
      skuPrefix: item.skuPrefix || "",
      vehicleType: item.vehicleType || "All Vehicle Types",
      image: item.image || "",
      status: item.status || "Active",
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Subcategory Name is required.");
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await updateSubCategory({ _id: editingId, ...form });
        toast.success("Subcategory updated!");
      } else {
        await createSubCategory(form);
        toast.success("Subcategory created!");
      }
      setShowModal(false);
      load();
    } catch {
      toast.error("Failed to save subcategory.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!id) return;
    try {
      await deleteSubCategory(id);
      toast.success("Subcategory deleted!");
      load();
    } catch {
      toast.error("Delete failed.");
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Spare Part Subcategories</h1>
        <button type="button" className="btn-primary" onClick={openCreate}>
          <i className="fa fa-plus mr-2" /> Create Subcategory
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
            <select
              className="kanchira-input"
              style={{ width: "185px" }}
              value={filterParent}
              onChange={(e) => setFilterParent(e.target.value)}
            >
              {parentOptions.map((p) => (
                <option key={p} value={p}>
                  {p === "All" ? "All Parent Categories" : p}
                </option>
              ))}
            </select>

            <select
              className="kanchira-input"
              style={{ width: "170px" }}
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              {vehicleTypes.map((t) => (
                <option key={t} value={t}>
                  {t === "All" ? "All Vehicle Types" : t}
                </option>
              ))}
            </select>

            <input
              type="text"
              className="kanchira-input"
              style={{ width: "210px" }}
              placeholder="Search subcategories..."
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
                  <th>Subcategory Image</th>
                  <th>Subcategory Name</th>
                  <th>Parent Category</th>
                  <th>SKU Prefix</th>
                  <th>Products</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleItems.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-gray-500">
                      No spare part subcategories found. Click "+ Create Subcategory" to add one.
                    </td>
                  </tr>
                ) : (
                  visibleItems.map((row, idx) => {
                    const rowId = row._id || row.id;
                    const parentName =
                      row.category?.name ||
                      row.categoryId?.name ||
                      catNameById[row.categoryId] ||
                      catNameById[row.category] ||
                      "—";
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
                              <i className="fa fa-tags" />
                            </div>
                          )}
                        </td>
                        <td className="font-bold">{row.name || "—"}</td>
                        <td>{parentName}</td>
                        <td className="font-mono text-xs">{row.skuPrefix || "—"}</td>
                        <td>{row.productsCount ?? 0} items</td>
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
                              onClick={() => setViewItem({ ...row, parentName })}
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

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowModal(false)}
        >
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold mb-4" style={{ color: "#52378A" }}>
              {editingId ? "Edit Subcategory" : "Create Subcategory"}
            </h2>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Parent Category</label>
                <select
                  className="kanchira-input"
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Subcategory Name *</label>
                <input
                  className="kanchira-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Brake Pads"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">SKU Prefix</label>
                <input
                  className="kanchira-input"
                  value={form.skuPrefix}
                  onChange={(e) => setForm({ ...form, skuPrefix: e.target.value })}
                  placeholder="BRK-PAD"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Image URL</label>
                <input
                  className="kanchira-input"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="https://..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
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
              <strong>Parent Category:</strong> {viewItem.parentName}
            </p>
            <p className="text-sm text-gray-600 mb-4">
              <strong>SKU Prefix:</strong> {viewItem.skuPrefix || "—"}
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
