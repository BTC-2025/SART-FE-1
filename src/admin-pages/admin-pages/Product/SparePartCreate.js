import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  getCategories,
  getSubCategories,
  getSubCategoriesByCategoryId,
  uploadImage,
} from "../../services/api";

export default function SparePartCreate() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [brandModels, setBrandModels] = useState([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    vehicleType: "",
    categoryId: "",
    brand: "",
    subCategoryId: "",
    model: "",
    name: "",
    category: "",
    sku: "",
    totalPrice: "",
    discountPercent: "0",
    stock: "10",
    warranty: "",
    description: "",
    image: "",
    status: "Active",
    source: "Admin",
  });

  useEffect(() => {
    getCategories()
      .then((res) => {
        const raw = res?.data?.categories || res?.data?.data || res?.data || [];
        setCategories(Array.isArray(raw) ? raw : []);
      })
      .catch(() => {
        toast.error("Failed to load vehicle brands.");
        setCategories([]);
      });
  }, []);

  const vehicleTypes = useMemo(() => {
    return Array.from(
      new Set(
        categories
          .map((c) => (c.vehicleType || c.type || c.categoryType || c.name || "").trim())
          .filter(Boolean)
      )
    );
  }, [categories]);

  const filteredBrands = useMemo(() => {
    if (!form.vehicleType) return [];
    const vt = form.vehicleType.toLowerCase();
    return categories.filter((c) => {
      const catVt = (c.vehicleType || c.type || c.categoryType || c.name || "").toLowerCase();
      return catVt === vt;
    });
  }, [categories, form.vehicleType]);

  useEffect(() => {
    if (!form.categoryId) {
      setBrandModels([]);
      return;
    }
    const extractList = (res) => {
      const raw =
        res?.data?.SubCategories ||
        res?.data?.subCategories ||
        res?.data?.data ||
        res?.data ||
        [];
      return Array.isArray(raw) ? raw : [];
    };
    getSubCategoriesByCategoryId(form.categoryId)
      .then((res) => {
        const list = extractList(res);
        if (list.length > 0) {
          setBrandModels(list);
          return;
        }
        return getSubCategories().then((allRes) => {
          const all = extractList(allRes);
          setBrandModels(
            all.filter(
              (s) =>
                s.categoryId === form.categoryId ||
                s.category?._id === form.categoryId ||
                s.category === form.categoryId
            )
          );
        });
      })
      .catch(() => setBrandModels([]));
  }, [form.categoryId]);

  const filteredModels = useMemo(() => {
    if (!form.categoryId) return [];
    if (brandModels.length > 0) return brandModels;
    return subCategories.filter(
      (s) =>
        s.categoryId === form.categoryId ||
        s.category?._id === form.categoryId ||
        s.category === form.categoryId
    );
  }, [brandModels, subCategories, form.categoryId]);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await uploadImage(fd);
      const url = res.data?.imageUrl || res.data?.url || res.data?.secure_url || "";
      if (url) {
        setForm((prev) => ({ ...prev, image: url }));
        toast.success("Image uploaded!");
      } else {
        toast.error("Upload succeeded but no URL returned.");
      }
    } catch {
      toast.error("Image upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const remainingPrice = useMemo(() => {
    const tp = Number(form.totalPrice) || 0;
    const disc = Math.min(100, Math.max(0, Number(form.discountPercent) || 0));
    return Math.max(0, Math.round(tp - (tp * disc) / 100));
  }, [form.totalPrice, form.discountPercent]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.vehicleType || !form.brand || !form.name.trim()) {
      toast.error("Vehicle Type, Brand, and Product Name are required.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/spares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicleType: form.vehicleType,
          brand: form.brand,
          model: form.model,
          name: form.name.trim(),
          category: form.category.trim(),
          sku: form.sku.trim(),
          totalPrice: Number(form.totalPrice) || 0,
          discountPercent: Number(form.discountPercent) || 0,
          price: remainingPrice,
          stock: Number(form.stock) || 0,
          warranty: form.warranty.trim(),
          description: form.description.trim(),
          image: form.image.trim(),
          status: form.status,
          source: "Admin",
        }),
      });
      if (!res.ok) throw new Error("Failed to create spare part");
      toast.success("Spare part created and published to Store!");
      navigate("/dashboard/spare-parts/products");
    } catch {
      toast.error("Failed to create spare part.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Create Spare Part</h1>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => navigate("/dashboard/spare-parts/products")}
        >
          <i className="fa fa-arrow-left mr-2" /> Back to Spare Parts
        </button>
      </div>

      <form onSubmit={handleSubmit} className="kanchira-card space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Vehicle Type *</label>
            <select
              className="kanchira-input"
              value={form.vehicleType}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  vehicleType: e.target.value,
                  categoryId: "",
                  brand: "",
                  subCategoryId: "",
                  model: "",
                }))
              }
              required
            >
              <option value="">Select Vehicle Type</option>
              {vehicleTypes.map((vt) => (
                <option key={vt} value={vt}>
                  {vt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Vehicle Brand *</label>
            <select
              className="kanchira-input"
              value={form.categoryId}
              disabled={!form.vehicleType}
              onChange={(e) => {
                const id = e.target.value;
                const cat = filteredBrands.find((c) => c._id === id);
                setForm((p) => ({
                  ...p,
                  categoryId: id,
                  brand: cat ? cat.brandName || cat.name || "" : "",
                  subCategoryId: "",
                  model: "",
                }));
              }}
              required
            >
              <option value="">
                {form.vehicleType ? "Select Vehicle Brand" : "Select Vehicle Type first"}
              </option>
              {filteredBrands.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.brandName || c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Vehicle Model</label>
            <select
              className="kanchira-input"
              value={form.subCategoryId}
              disabled={!form.categoryId}
              onChange={(e) => {
                const id = e.target.value;
                const sub = filteredModels.find((s) => s._id === id);
                setForm((p) => ({
                  ...p,
                  subCategoryId: id,
                  model: sub ? sub.name || "" : "",
                }));
              }}
            >
              <option value="">
                {form.categoryId ? "Select Vehicle Model" : "Select Brand first"}
              </option>
              {filteredModels.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold mb-1">Product Name *</label>
            <input
              type="text"
              className="kanchira-input"
              placeholder="e.g. Front Disc Brake Pad Kit"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Part Category</label>
            <input
              type="text"
              className="kanchira-input"
              placeholder="e.g. Brakes & Suspension"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Total Price (₹) *</label>
            <input
              type="number"
              className="kanchira-input"
              placeholder="1000"
              value={form.totalPrice}
              onChange={(e) => setForm((p) => ({ ...p, totalPrice: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Reduce Price (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              className="kanchira-input"
              placeholder="10"
              value={form.discountPercent}
              onChange={(e) => setForm((p) => ({ ...p, discountPercent: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Remaining Price (₹)</label>
            <input
              type="number"
              className="kanchira-input bg-gray-50 font-semibold"
              value={remainingPrice}
              readOnly
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Total Stock (pcs)</label>
            <input
              type="number"
              className="kanchira-input"
              value={form.stock}
              onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Warranty (if applicable)</label>
            <input
              type="text"
              className="kanchira-input"
              placeholder="e.g. 1 Year / 6 Months / No Warranty"
              value={form.warranty}
              onChange={(e) => setForm((p) => ({ ...p, warranty: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">SKU / Part Code</label>
            <input
              type="text"
              className="kanchira-input"
              placeholder="e.g. TVS-BRK-901"
              value={form.sku}
              onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Description</label>
          <textarea
            rows={3}
            className="kanchira-input"
            placeholder="Spare part specifications, compatibility, warranty..."
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Upload Spare Part Image</label>
          <input
            type="file"
            accept="image/*"
            className="kanchira-input"
            onChange={handleImageUpload}
            disabled={uploading}
          />
        </div>

        {form.image && (
          <div>
            <img
              src={form.image}
              alt="Preview"
              className="w-24 h-24 object-contain rounded border bg-white"
            />
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => navigate("/dashboard/spare-parts/products")}
          >
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving || uploading}>
            {saving ? "Saving..." : "Create Spare Part"}
          </button>
        </div>
      </form>
    </div>
  );
}
