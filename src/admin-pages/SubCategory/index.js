import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import {
  getSubCategories,
  getCategories,
  createSubCategory,
  updateSubCategory,
  deleteSubCategory,
  uploadImage,
} from "../../services/api";
import {
  DataTable,
  PageHeader,
  ConfirmModal,
  Field,
  Badge,
} from "../../components/UI";

// ── helpers ──────────────────────────────────────────────────────
const extractSubCats = (res) =>
  Array.isArray(res.data?.SubCategories) ? res.data.SubCategories : [];
const extractCats = (res) => (Array.isArray(res.data) ? res.data : []);
const VEHICLE_TYPES = [
  "Bikes & Scooters",
  "Cars & SUVs",
  "Buses",
  "Trucks / Lorries",
  "Commercial Vans",
  "3-Wheelers",
  "Electric",
];
const getBrandName = (category) =>
  category.brandName || category.slug || category.name;
const getVehicleTypeName = (category) =>
  VEHICLE_TYPES.find(
    (type) => type.toLowerCase() === category.name?.toLowerCase(),
  ) || category.name;
const getCategoryById = (categories, id) =>
  categories.find((category) => String(category._id) === String(id));

// ── shared image uploader ─────────────────────────────────────────
async function doUpload(file) {
  const fd = new FormData();
  fd.append("file", file);
  const { data } = await uploadImage(fd);
  return data.imageUrl;
}

// ══════════════════════════════════════════════════════════════════
// SubCategoryList
// ══════════════════════════════════════════════════════════════════
export function SubCategoryList() {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [sc, cats] = await Promise.all([
        getSubCategories(),
        getCategories(),
      ]);
      setData(extractSubCats(sc));
      setCategories(extractCats(cats));
    } catch {
      toast.error("Failed to load sub-categories.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const getCategory = (id) => getCategoryById(categories, id);

  const handleDelete = async () => {
    try {
      await deleteSubCategory(deleteId);
      toast.success("Deleted!");
      load();
    } catch {
      toast.error("Failed to delete.");
    } finally {
      setDeleteId(null);
    }
  };

  const columns = [
    {
      key: "name",
      label: "Vehicle Model",
      searchable: true,
      render: (r) => <span className="font-medium capitalize">{r.name}</span>,
    },
    {
      key: "vehicleType",
      label: "Vehicle Type",
      searchable: true,
      value: (r) => getCategory(r.categoryId)?.name || "—",
    },
    {
      key: "brandName",
      label: "Brand Name",
      searchable: true,
      value: (r) => {
        const category = getCategory(r.categoryId);
        return category ? getBrandName(category) : "—";
      },
    },
    {
      key: "image",
      label: "Image",
      render: (r) =>
        r.image ? (
          <img
            src={r.image}
            alt=""
            className="w-12 h-12 object-cover rounded border"
          />
        ) : (
          "—"
        ),
    },
    {
      key: "icon",
      label: "Icon",
      render: (r) =>
        r.icon ? (
          <img
            src={r.icon}
            alt="icon"
            className="w-12 h-12 object-cover rounded border"
          />
        ) : (
          "—"
        ),
    },
    {
      key: "available",
      label: "Available",
      // available is missing from DB for old records — treat undefined/null as true
      render: (r) => <Badge value={r.available !== false} />,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Sub-Category List"
        buttonLabel="Create SubCategory"
        onButtonClick={() => {
          const p = window.location.pathname.toLowerCase();
          if (p.includes("/superadmin/vehicles-services/catalog-subcategory")) {
            navigate("/superadmin/vehicles-services/catalog-subcategory/create");
          } else if (p.includes("/superadmin")) {
            navigate("/superadmin/dashboard/New/category/sub-category/createsub-category");
          } else {
            navigate("/dashboard/New/category/sub-category/createsub-category");
          }
        }}
      />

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
        <div className="kanchira-card">
          <DataTable
            columns={columns}
            data={data}
            searchPlaceholder="Filter..."
            actions={(row) => (
              <>
                <button
                  type="button"
                  title="Edit"
                  className="btn-edit btn-icon"
                  onClick={() => {
                    const p = window.location.pathname;
                    const target = p.includes("/superadmin/vehicles-services")
                      ? `/superadmin/vehicles-services/catalog-subcategory/edit?id=${row._id}`
                      : p.includes("/superadmin/dashboard")
                        ? `/superadmin/dashboard/New/category/sub-category/edit?id=${row._id}`
                        : p.includes("/dashboard/New")
                          ? `/dashboard/New/category/sub-category/edit?id=${row._id}`
                          : "/dashboard/sub-category/update";
                    navigate(target, {
                      state: { item: row },
                    });
                  }}
                >
                  <i className="fa fa-pencil text-xs" />
                </button>
                <button
                  className="btn-danger btn-icon"
                  onClick={() => setDeleteId(row._id)}
                >
                  <i className="fa fa-trash text-xs" />
                </button>
              </>
            )}
          />
        </div>
      )}

      <ConfirmModal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// SubCategoryCreate
// ══════════════════════════════════════════════════════════════════
export function SubCategoryCreate() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [vehicleType, setVehicleType] = useState("");
  const [form, setForm] = useState({
    name: "",
    slug: "",
    categoryId: "",
    image: "",
    icon: "",
    available: true,
    isTrending: false,
    sortOrder: 0,
  });
  const [iconPreview, setIconPreview] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [iconLoading, setIconLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getCategories()
      .then((r) => setCategories(extractCats(r)))
      .catch(() => toast.error("Failed to load vehicle types and brands."));
  }, []);

  const vehicleTypeOptions = [
    ...VEHICLE_TYPES,
    ...(vehicleType && !VEHICLE_TYPES.includes(vehicleType) ? [vehicleType] : []),
  ];
  const availableBrands = categories.filter(
    (category) => category.name?.toLowerCase() === vehicleType.toLowerCase(),
  );

  const handleIconUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIconLoading(true);
    try {
      const url = await doUpload(file);
      setForm((f) => ({ ...f, icon: url }));
      setIconPreview(url);
    } catch {
      toast.error("Icon upload failed.");
    } finally {
      setIconLoading(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImageLoading(true);
    try {
      const url = await doUpload(file);
      setForm((f) => ({ ...f, image: url }));
      setImagePreview(url);
    } catch {
      toast.error("Image upload failed.");
    } finally {
      setImageLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name) {
      toast.error("Name is required");
      return;
    }
    if (!vehicleType || !form.categoryId) {
      toast.error("Please select a vehicle type and brand.");
      return;
    }
    setLoading(true);
    try {
      await createSubCategory(form);
      toast.success("Sub-category created!");
      navigate(window.location.pathname.startsWith("/dashboard/New") ? "/dashboard/New/category/sub-category" : "/dashboard/sub-category");
    } catch {
      toast.error("Failed to create.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Create Sub-Category"
        backPath={
          typeof window !== "undefined" && window.location.pathname.includes("/superadmin/dashboard")
            ? "/superadmin/dashboard/New/category/sub-category"
            : "/dashboard/New/category/sub-category"
        }
        navigate={navigate}
      />
      <div className="kanchira-card max-w-9xl">
        <div className="dark-form-header">Create Sub Category</div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Vehicle model */}
          <div className="grid grid-cols-1 gap-4">
            <Field label="Vehicle Model" required>
              <input
                className="kanchira-input"
                placeholder="Enter vehicle model"
                value={form.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    name: e.target.value,
                    slug: e.target.value.toLowerCase().replace(/\s+/g, "-"),
                  })
                }
              />
            </Field>
          </div>

          {/* Row 2: Vehicle Type + Brand */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Vehicle Type" required>
              <select
                className="kanchira-input"
                value={vehicleType}
                required
                onChange={(e) => {
                  setVehicleType(e.target.value);
                  setForm((current) => ({ ...current, categoryId: "" }));
                }}
              >
                <option value="">Select vehicle type</option>
                {vehicleTypeOptions.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </Field>
            <Field label="Brand Name" required>
              <select
                className="kanchira-input"
                value={form.categoryId}
                disabled={!vehicleType || availableBrands.length === 0}
                required
                onChange={(e) =>
                  setForm((current) => ({ ...current, categoryId: e.target.value }))
                }
              >
                <option value="">Select brand</option>
                {availableBrands.map((category) => (
                  <option key={category._id} value={category._id}>
                    {getBrandName(category)}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          {/* Available checkbox */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="available"
              checked={form.available}
              onChange={(e) =>
                setForm({ ...form, available: e.target.checked })
              }
              className="w-4 h-4 accent-red-800"
            />
            <label
              htmlFor="available"
              className="text-sm font-medium text-gray-700"
            >
              Available
            </label>
          </div>

          {/* Row 3: Icon + Image uploads side by side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Icon upload */}
            <div>
              <Field label="Icon (FontAwesome / Material)">
                <input
                  type="file"
                  accept="image/*"
                  className="kanchira-input py-1.5"
                  onChange={handleIconUpload}
                  disabled={iconLoading}
                />
              </Field>
              {iconLoading && (
                <p className="text-xs text-gray-400 mt-1">Uploading...</p>
              )}
              {iconPreview && (
                <div className="mt-2">
                  <p className="text-xs text-gray-400 mb-1">Image Preview</p>
                  <img
                    src={iconPreview}
                    alt="icon"
                    className="w-24 h-24 object-cover rounded-lg border"
                  />
                </div>
              )}
            </div>

            {/* Main image upload */}
            <div>
              <Field label="Upload Image">
                <input
                  type="file"
                  accept="image/*"
                  className="kanchira-input py-1.5"
                  onChange={handleImageUpload}
                  disabled={imageLoading}
                />
              </Field>
              {imageLoading && (
                <p className="text-xs text-gray-400 mt-1">Uploading...</p>
              )}
              {imagePreview && (
                <div className="mt-2">
                  <p className="text-xs text-gray-400 mb-1">Image Preview</p>
                  <img
                    src={imagePreview}
                    alt="preview"
                    className="w-24 h-24 object-cover rounded-lg border"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Row 4: Is Trending + Sort Order */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="isTrending"
                checked={form.isTrending}
                onChange={(e) =>
                  setForm({ ...form, isTrending: e.target.checked })
                }
                className="w-4 h-4 accent-red-800"
              />
              <label
                htmlFor="isTrending"
                className="text-sm font-medium text-gray-700"
              >
                Is Trending
              </label>
            </div>
            <Field label="Sort Order">
              <input
                type="number"
                className="kanchira-input"
                min={0}
                value={form.sortOrder}
                onChange={(e) =>
                  setForm({ ...form, sortOrder: Number(e.target.value) })
                }
              />
            </Field>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 justify-end pt-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                const p = window.location.pathname;
                navigate(
                  p.includes("/superadmin/vehicles-services")
                    ? "/superadmin/vehicles-services/catalog-subcategory"
                    : p.includes("/superadmin/dashboard")
                      ? "/superadmin/dashboard/New/category/sub-category"
                      : p.startsWith("/dashboard/New")
                        ? "/dashboard/New/category/sub-category"
                        : "/dashboard/sub-category"
                );
              }}
            >
              Back
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Creating..." : "Create Subcategory"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// SubCategoryUpdate
// ══════════════════════════════════════════════════════════════════
export function SubCategoryUpdate() {
  const navigate = useNavigate();
  const location = useLocation();
  const searchId = new URLSearchParams(location.search).get("id") || "";
  const stateItem = location.state?.item;
  const idOf = (v) => (v && typeof v === "object" ? v._id : v) || "";
  const normalizeSubItem = (raw) =>
    raw
      ? {
          ...raw,
          categoryId: idOf(raw.categoryId),
        }
      : null;

  const [item, setItem] = useState(() => normalizeSubItem(stateItem));
  const initialCategoryId = idOf(item?.categoryId);

  const [categories, setCategories] = useState([]);
  const [vehicleType, setVehicleType] = useState("");
  const [form, setForm] = useState(
    normalizeSubItem(stateItem) || {
      name: "",
      slug: "",
      categoryId: "",
      image: "",
      icon: "",
      available: true,
      isTrending: false,
      sortOrder: 0,
    },
  );
  const [iconPreview, setIconPreview] = useState(stateItem?.icon || "");
  const [imagePreview, setImagePreview] = useState(stateItem?.image || "");
  const [iconLoading, setIconLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!searchId || (item && String(item._id) === String(searchId))) return;
    getSubCategories()
      .then((r) => {
        const list = r?.data?.SubCategories || r?.data?.subCategories || r?.data?.data || r?.data || [];
        const found = Array.isArray(list) ? list.find((s) => String(s._id) === String(searchId)) : null;
        if (found) {
          const norm = normalizeSubItem(found);
          setItem(norm);
          setForm(norm);
          setIconPreview(norm.icon || "");
          setImagePreview(norm.image || "");
        }
      })
      .catch(() => {});
  }, [searchId]);

  useEffect(() => {
    getCategories()
      .then((r) => {
        const loadedCategories = extractCats(r);
        setCategories(loadedCategories);
        setVehicleType(
          getVehicleTypeName(
            getCategoryById(loadedCategories, initialCategoryId) || {},
          ) || "",
        );
      })
      .catch(() => toast.error("Failed to load vehicle types and brands."));
  }, [initialCategoryId]);

  const vehicleTypeOptions = [
    ...VEHICLE_TYPES,
    ...(vehicleType && !VEHICLE_TYPES.includes(vehicleType) ? [vehicleType] : []),
  ];
  const availableBrands = categories.filter(
    (category) => category.name?.toLowerCase() === vehicleType.toLowerCase(),
  );

  const handleIconUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIconLoading(true);
    try {
      const url = await doUpload(file);
      setForm((f) => ({ ...f, icon: url }));
      setIconPreview(url);
    } catch {
      toast.error("Icon upload failed.");
    } finally {
      setIconLoading(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImageLoading(true);
    try {
      const url = await doUpload(file);
      setForm((f) => ({ ...f, image: url }));
      setImagePreview(url);
    } catch {
      toast.error("Image upload failed.");
    } finally {
      setImageLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!vehicleType || !form.categoryId) {
      toast.error("Please select a vehicle type and brand.");
      return;
    }
    setLoading(true);
    try {
      await updateSubCategory(form);
      toast.success("Updated!");
      const p = window.location.pathname;
      navigate(
        p.includes("/superadmin/vehicles-services")
          ? "/superadmin/vehicles-services/catalog-subcategory"
          : p.includes("/superadmin/dashboard")
            ? "/superadmin/dashboard/New/category/sub-category"
            : p.startsWith("/dashboard/New")
              ? "/dashboard/New/category/sub-category"
              : "/dashboard/sub-category"
      );
    } catch {
      toast.error("Failed to update.");
    } finally {
      setLoading(false);
    }
  };

  if (!item) {
    return (
      <div className="p-8 text-center text-gray-500">
        No data found.{" "}
        <button
          className="text-red-700 underline"
          onClick={() =>
            navigate(
              window.location.pathname.includes("/superadmin/vehicles-services")
                ? "/superadmin/vehicles-services/catalog-subcategory"
                : "/dashboard/sub-category"
            )
          }
        >
          Go back
        </button>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Update Sub-Category"
        backPath={
          typeof window !== "undefined" && window.location.pathname.includes("/superadmin/dashboard")
            ? "/superadmin/dashboard/New/category/sub-category"
            : "/dashboard/New/category/sub-category"
        }
        navigate={navigate}
      />
      <div className="kanchira-card max-w-9xl">
        <div className="dark-form-header">Create Sub Category</div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Vehicle model */}
          <div className="grid grid-cols-1 gap-4">
            <Field label="Vehicle Model">
              <input
                className="kanchira-input"
                placeholder="Enter vehicle model"
                value={form.name || ""}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </Field>
          </div>

          {/* Row 2: Vehicle Type + Brand */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Vehicle Type" required>
              <select
                className="kanchira-input"
                value={vehicleType}
                required
                onChange={(e) => {
                  setVehicleType(e.target.value);
                  setForm((current) => ({ ...current, categoryId: "" }));
                }}
              >
                <option value="">Select vehicle type</option>
                {vehicleTypeOptions.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </Field>
            <Field label="Brand Name" required>
              <select
                className="kanchira-input"
                value={form.categoryId || ""}
                disabled={!vehicleType || availableBrands.length === 0}
                required
                onChange={(e) =>
                  setForm((current) => ({ ...current, categoryId: e.target.value }))
                }
              >
                <option value="">Select brand</option>
                {availableBrands.map((category) => (
                  <option key={category._id} value={category._id}>
                    {getBrandName(category)}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          {/* Available */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="available"
              checked={!!form.available}
              onChange={(e) =>
                setForm({ ...form, available: e.target.checked })
              }
              className="w-4 h-4 accent-red-800"
            />
            <label
              htmlFor="available"
              className="text-sm font-medium text-gray-700"
            >
              Available
            </label>
          </div>

          {/* Icon + Image uploads */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Field label="Icon (FontAwesome / Material)">
                <input
                  type="file"
                  accept="image/*"
                  className="kanchira-input py-1.5"
                  onChange={handleIconUpload}
                  disabled={iconLoading}
                />
              </Field>
              {iconLoading && (
                <p className="text-xs text-gray-400 mt-1">Uploading...</p>
              )}
              {iconPreview && (
                <div className="mt-2">
                  <p className="text-xs text-gray-400 mb-1">Image Preview</p>
                  <img
                    src={iconPreview}
                    alt="icon"
                    className="w-24 h-24 object-cover rounded-lg border"
                  />
                </div>
              )}
            </div>

            <div>
              <Field label="Upload Image">
                <input
                  type="file"
                  accept="image/*"
                  className="kanchira-input py-1.5"
                  onChange={handleImageUpload}
                  disabled={imageLoading}
                />
              </Field>
              {imageLoading && (
                <p className="text-xs text-gray-400 mt-1">Uploading...</p>
              )}
              {imagePreview && (
                <div className="mt-2">
                  <p className="text-xs text-gray-400 mb-1">Image Preview</p>
                  <img
                    src={imagePreview}
                    alt="preview"
                    className="w-24 h-24 object-cover rounded-lg border"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Is Trending + Sort Order */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="isTrending"
                checked={!!form.isTrending}
                onChange={(e) =>
                  setForm({ ...form, isTrending: e.target.checked })
                }
                className="w-4 h-4 accent-red-800"
              />
              <label
                htmlFor="isTrending"
                className="text-sm font-medium text-gray-700"
              >
                Is Trending
              </label>
            </div>
            <Field label="Sort Order">
              <input
                type="number"
                className="kanchira-input"
                min={0}
                value={form.sortOrder ?? 0}
                onChange={(e) =>
                  setForm({ ...form, sortOrder: Number(e.target.value) })
                }
              />
            </Field>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 justify-end pt-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                const p = window.location.pathname;
                navigate(
                  p.includes("/superadmin/vehicles-services")
                    ? "/superadmin/vehicles-services/catalog-subcategory"
                    : p.includes("/superadmin/dashboard")
                      ? "/superadmin/dashboard/New/category/sub-category"
                      : p.startsWith("/dashboard/New")
                        ? "/dashboard/New/category/sub-category"
                        : "/dashboard/sub-category"
                );
              }}
            >
              Back
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Updating..." : "Update Subcategory"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
