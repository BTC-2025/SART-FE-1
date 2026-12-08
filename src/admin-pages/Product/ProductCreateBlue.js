import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  createProduct,
  getCategories,
  getSubCategoriesByCategoryId,
  uploadImage,
} from "../../services/api";
import "./ProductCreateBlue.css";

const STEPS = [
  { id: 1, label: "1. Vehicle Type & Brand" },
  { id: 2, label: "2. Key Specs" },
  { id: 3, label: "3. Engine & Transmission" },
  { id: 4, label: "4. Cabin & Seating" },
  { id: 5, label: "5. Performance & Safety" },
  { id: 6, label: "6. Media & Publish" },
];

const INITIAL_FORM = {
  // Step 1: Vehicle Type & Brand
  vehicleType: "",
  brandName: "",
  categoryId: "",
  subCategoryId: "",
  model: "",
  name: "",

  // Step 2: Key Specs
  fuelType: "",
  emissionNorms: "",
  maxPower: "",
  gvw: "",
  kerbWeight: "",
  payload: "",
  fuelTank: "",
  bodyOption: "",
  chassisType: "",

  // Step 3: Engine & Transmission
  engine: "",
  engineCylinders: "",
  gearBox: "",
  transmission: "",
  clutch: "",
  maxTorque: "",

  // Step 4: Cabin & Seating
  cabinConfig: "",
  seatingLayout: "",
  seatType: "",
  acType: "",
  acTonnage: "",
  seatingCapacity: "",
  lowerBerthCount: "",
  upperBerthCount: "",
  toiletWashroom: "",
  readingLights: false,
  usbCharging: false,
  privacyCurtains: false,
  tvEntertainment: false,
  luggageBootCapacity: "",

  // Step 5: Performance & Safety
  turningCircleRadius: "",
  groundClearance: "",
  suspensionType: "",
  frontSuspension: "",
  rearSuspension: "",
  brakingSystem: "",
  frontBrakes: "",
  rearBrakes: "",
  abs: false,
  rearViewCamera: false,
  parkingBrakes: false,
  powerSteering: "",
  seatBelts: false,
  tubelessTyres: false,
  firstAidKit: false,
  emergencyExit: false,
  driverDisplay: "",
  battery: "",
  alternator: "",

  // Step 6: Media & Publish
  featuredImage: "",
  interiorGallery: [],
  exteriorGallery: [],
  length: "",
  width: "",
  height: "",
  wheelbase: "",
  price: "",
  description: "",
  status: "active",
};

export default function ProductCreateBlue() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);

  const set = (key, value) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  useEffect(() => {
    getCategories()
      .then((res) => {
        const raw =
          res?.data?.categories || res?.data?.data || res?.data || [];
        setCategories(Array.isArray(raw) ? raw : []);
      })
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    if (!form.categoryId) {
      setSubCategories([]);
      return;
    }
    getSubCategoriesByCategoryId(form.categoryId)
      .then((res) => {
        const raw =
          res?.data?.subCategories || res?.data?.data || res?.data || [];
        setSubCategories(Array.isArray(raw) ? raw : []);
      })
      .catch(() => setSubCategories([]));
  }, [form.categoryId]);

  const filteredBrands = (() => {
    const list = Array.isArray(categories) ? categories : [];
    if (!form.vehicleType) return [];
    const vt = form.vehicleType.toLowerCase();
    const matched = list.filter((c) => {
      const catVt = (c.vehicleType || c.type || c.categoryType || "").toLowerCase();
      if (!catVt) return false;
      return catVt === vt || catVt.includes(vt) || vt.includes(catVt);
    });
    return matched.length > 0 ? matched : list;
  })();

  const safeSubCategories = Array.isArray(subCategories) ? subCategories : [];

  const handleImageUpload = async (e, field, multiple = false) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    try {
      const uploaded = await Promise.all(
        files.map(async (file) => {
          const fd = new FormData();
          fd.append("image", file);
          const res = await uploadImage(fd);
          return res?.data?.url || res?.data?.data?.url || "";
        })
      );
      const validUrls = uploaded.filter(Boolean);
      if (multiple) {
        set(field, [...(form[field] || []), ...validUrls]);
      } else if (validUrls[0]) {
        set(field, validUrls[0]);
      }
      toast.success("Image uploaded");
    } catch {
      toast.error("Image upload failed");
    }
  };

  const handleSubmit = async (submitStatus = "active") => {
    if (!form.name.trim()) {
      toast.error("Please enter Product Name");
      setStep(1);
      return;
    }
    setLoading(true);
    try {
      await createProduct({ ...form, status: submitStatus });
      toast.success(
        submitStatus === "draft"
          ? "Product saved as draft"
          : "Product created successfully"
      );
      navigate("/dashboard/New/category/sub-category/products");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to create product");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pcb-page">
      {/* Top Header */}
      <div className="pcb-header">
        <button
          type="button"
          className="pcb-back-btn"
          onClick={() => navigate(-1)}
          title="Back"
        >
          &larr;
        </button>
        <h1 className="pcb-header-title">Create Product</h1>
      </div>

      {/* Stepper */}
      <div className="pcb-stepper-wrap">
        <div className="pcb-stepper">
          {STEPS.map((s) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`pcb-step-btn ${
                  active ? "is-active" : done ? "is-done" : ""
                }`}
              >
                <span>{s.label}</span>
                {done && <span>&#10003;</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pcb-container">
        {/* STEP 1: Vehicle Type & Brand & Model */}
        {step <= 5 && (
          <div className="pcb-card">
            <h3 className="pcb-card-title">Vehicle Type &amp; Brand &amp; Model</h3>
            <div className="pcb-grid-4">
              <div>
                <label className="pcb-label">Vehicle Type *</label>
                <select
                  className="pcb-select"
                  value={form.vehicleType}
                  onChange={(e) => {
                    const vt = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      vehicleType: vt,
                      categoryId: "",
                      brandName: "",
                      subCategoryId: "",
                      model: "",
                    }));
                  }}
                >
                  <option value="">Select Vehicle Type</option>
                  {[
                    "Bus",
                    "Truck",
                    "Car",
                    "Bike",
                    "Auto",
                    "JCB",
                    "Tractors",
                    "Farming Vehicles",
                  ].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="pcb-label">Brand Name *</label>
                <select
                  className="pcb-select"
                  value={form.categoryId}
                  disabled={!form.vehicleType}
                  onChange={(e) => {
                    const id = e.target.value;
                    const cat = filteredBrands.find((c) => c._id === id);
                    setForm((prev) => ({
                      ...prev,
                      categoryId: id,
                      brandName: cat ? cat.brandName || cat.name || "" : "",
                      subCategoryId: "",
                      model: "",
                    }));
                  }}
                >
                  <option value="">
                    {form.vehicleType ? "Select Brand" : "Select Vehicle Type first"}
                  </option>
                  {filteredBrands.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.brandName || c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="pcb-label">Model Name *</label>
                <select
                  className="pcb-select"
                  value={form.subCategoryId}
                  disabled={!form.categoryId}
                  onChange={(e) => {
                    const id = e.target.value;
                    const sub = safeSubCategories.find((s) => s._id === id);
                    set("subCategoryId", id);
                    set("model", sub ? sub.name || "" : "");
                  }}
                >
                  <option value="">
                    {form.categoryId ? "Select Model" : "Select Brand first"}
                  </option>
                  {safeSubCategories.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="pcb-label">Product Name *</label>
                <input
                  className="pcb-input"
                  placeholder="Enter product name"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                />
              </div>
            </div>

            {step === 1 && (
              <div className="pcb-actions">
                <button
                  type="button"
                  className="pcb-btn-primary"
                  onClick={() => setStep(2)}
                >
                  Save &amp; Next
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: Key Specs */}
        {step === 2 && (
          <div className="pcb-card">
            <h3 className="pcb-card-title">Key Specs</h3>
            <div className="pcb-grid-3">
              <div>
                <label className="pcb-label">Max Power *</label>
                <input
                  className="pcb-input"
                  placeholder="Enter max power"
                  value={form.maxPower}
                  onChange={(e) => set("maxPower", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">GVW / GCW *</label>
                <input
                  className="pcb-input"
                  placeholder="Enter GVW / GCW"
                  value={form.gvw}
                  onChange={(e) => set("gvw", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Body Option</label>
                <input
                  className="pcb-input"
                  placeholder="Enter body option"
                  value={form.bodyOption}
                  onChange={(e) => set("bodyOption", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Fuel Tank *</label>
                <input
                  className="pcb-input"
                  placeholder="Enter fuel tank capacity"
                  value={form.fuelTank}
                  onChange={(e) => set("fuelTank", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Payload *</label>
                <input
                  className="pcb-input"
                  placeholder="Enter payload"
                  value={form.payload}
                  onChange={(e) => set("payload", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Chassis Type *</label>
                <input
                  className="pcb-input"
                  placeholder="Enter chassis type"
                  value={form.chassisType}
                  onChange={(e) => set("chassisType", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Fuel Type</label>
                <input
                  className="pcb-input"
                  placeholder="Enter fuel type"
                  value={form.fuelType}
                  onChange={(e) => set("fuelType", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Emission Norms</label>
                <input
                  className="pcb-input"
                  placeholder="Enter emission norms"
                  value={form.emissionNorms}
                  onChange={(e) => set("emissionNorms", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Kerb Weight</label>
                <input
                  className="pcb-input"
                  placeholder="Enter kerb weight"
                  value={form.kerbWeight}
                  onChange={(e) => set("kerbWeight", e.target.value)}
                />
              </div>
            </div>

            <div className="pcb-actions">
              <button
                type="button"
                className="pcb-btn-primary"
                onClick={() => setStep(3)}
              >
                Save &amp; Next
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Engine & Transmission */}
        {step === 3 && (
          <div className="pcb-card">
            <h3 className="pcb-card-title">Engine &amp; Transmission</h3>
            <div className="pcb-grid-3">
              <div>
                <label className="pcb-label">Engine</label>
                <input
                  className="pcb-input"
                  placeholder="Enter engine"
                  value={form.engine}
                  onChange={(e) => set("engine", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Cylinders</label>
                <input
                  className="pcb-input"
                  placeholder="Enter cylinders"
                  value={form.engineCylinders}
                  onChange={(e) => set("engineCylinders", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Gear Box</label>
                <input
                  className="pcb-input"
                  placeholder="Enter gear box"
                  value={form.gearBox}
                  onChange={(e) => set("gearBox", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Transmission</label>
                <input
                  className="pcb-input"
                  placeholder="Enter transmission"
                  value={form.transmission}
                  onChange={(e) => set("transmission", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Clutch</label>
                <input
                  className="pcb-input"
                  placeholder="Enter clutch"
                  value={form.clutch}
                  onChange={(e) => set("clutch", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Max Torque</label>
                <input
                  className="pcb-input"
                  placeholder="Enter max torque"
                  value={form.maxTorque}
                  onChange={(e) => set("maxTorque", e.target.value)}
                />
              </div>
            </div>

            <div className="pcb-actions">
              <button
                type="button"
                className="pcb-btn-secondary"
                onClick={() => setStep(2)}
              >
                Back
              </button>
              <button
                type="button"
                className="pcb-btn-primary"
                onClick={() => setStep(4)}
              >
                Save &amp; Next
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Cabin & Seating */}
        {step === 4 && (
          <div className="pcb-card">
            <h3 className="pcb-card-title">Cabin &amp; Seating</h3>
            <div className="pcb-grid-4">
              <div>
                <label className="pcb-label">Seating Layout</label>
                <input
                  className="pcb-input"
                  placeholder="Enter seating layout"
                  value={form.seatingLayout}
                  onChange={(e) => set("seatingLayout", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Cabin Type</label>
                <input
                  className="pcb-input"
                  placeholder="Enter cabin type"
                  value={form.cabinConfig}
                  onChange={(e) => set("cabinConfig", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Seat Type</label>
                <input
                  className="pcb-input"
                  placeholder="Enter seat type"
                  value={form.seatType}
                  onChange={(e) => set("seatType", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Toilet / Washroom</label>
                <input
                  className="pcb-input"
                  placeholder="Enter toilet / washroom"
                  value={form.toiletWashroom}
                  onChange={(e) => set("toiletWashroom", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">AC Type</label>
                <input
                  className="pcb-input"
                  placeholder="Enter AC type"
                  value={form.acType}
                  onChange={(e) => set("acType", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Seating Capacity</label>
                <input
                  className="pcb-input"
                  placeholder="Enter seating capacity"
                  value={form.seatingCapacity}
                  onChange={(e) => set("seatingCapacity", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Lower Berths</label>
                <input
                  className="pcb-input"
                  placeholder="Enter lower berths"
                  value={form.lowerBerthCount}
                  onChange={(e) => set("lowerBerthCount", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Upper Berths</label>
                <input
                  className="pcb-input"
                  placeholder="Enter upper berths"
                  value={form.upperBerthCount}
                  onChange={(e) => set("upperBerthCount", e.target.value)}
                />
              </div>
            </div>

            <div className="pcb-grid-5" style={{ marginTop: "16px" }}>
              {[
                ["readingLights", "Reading Lights"],
                ["usbCharging", "USB Charging"],
                ["privacyCurtains", "Privacy Curtains"],
                ["tvEntertainment", "TV Entertainment"],
              ].map(([key, label]) => (
                <label key={key} className="pcb-checkbox-item">
                  <input
                    type="checkbox"
                    checked={Boolean(form[key])}
                    onChange={(e) => set(key, e.target.checked)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div className="pcb-actions">
              <button
                type="button"
                className="pcb-btn-secondary"
                onClick={() => setStep(3)}
              >
                Back
              </button>
              <button
                type="button"
                className="pcb-btn-primary"
                onClick={() => setStep(5)}
              >
                Save &amp; Next
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: Performance & Safety */}
        {step === 5 && (
          <div className="pcb-card">
            <h3 className="pcb-card-title">Performance, Safety &amp; Comfort</h3>
            <div className="pcb-grid-4">
              <div>
                <label className="pcb-label">Suspension Type</label>
                <input
                  className="pcb-input"
                  placeholder="Enter suspension type"
                  value={form.suspensionType}
                  onChange={(e) => set("suspensionType", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Braking System</label>
                <input
                  className="pcb-input"
                  placeholder="Enter braking system"
                  value={form.brakingSystem}
                  onChange={(e) => set("brakingSystem", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Power Steering</label>
                <input
                  className="pcb-input"
                  placeholder="Enter power steering"
                  value={form.powerSteering}
                  onChange={(e) => set("powerSteering", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Driver Display</label>
                <input
                  className="pcb-input"
                  placeholder="Enter driver display"
                  value={form.driverDisplay}
                  onChange={(e) => set("driverDisplay", e.target.value)}
                />
              </div>
            </div>

            <div className="pcb-grid-5" style={{ marginTop: "16px" }}>
              {[
                ["abs", "ABS"],
                ["rearViewCamera", "Rear View Camera"],
                ["parkingBrakes", "Parking Brakes"],
                ["seatBelts", "Seat Belts"],
                ["tubelessTyres", "Tubeless Tyres"],
                ["firstAidKit", "First Aid Kit"],
                ["emergencyExit", "Emergency Exit"],
              ].map(([key, label]) => (
                <label key={key} className="pcb-checkbox-item">
                  <input
                    type="checkbox"
                    checked={Boolean(form[key])}
                    onChange={(e) => set(key, e.target.checked)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div className="pcb-actions">
              <button
                type="button"
                className="pcb-btn-secondary"
                onClick={() => setStep(4)}
              >
                Back
              </button>
              <button
                type="button"
                className="pcb-btn-primary"
                onClick={() => setStep(6)}
              >
                Save &amp; Next
              </button>
            </div>
          </div>
        )}

        {/* STEP 6: Media & Publish */}
        {step === 6 && (
          <div className="pcb-card">
            <h3 className="pcb-card-title">Media &amp; Publish</h3>
            <div className="pcb-grid-3">
              <label className="pcb-upload-box">
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handleImageUpload(e, "featuredImage", false)}
                />
                {form.featuredImage ? "Featured Image Uploaded" : "Upload Featured Image"}
              </label>

              <label className="pcb-upload-box">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => handleImageUpload(e, "interiorGallery", true)}
                />
                {form.interiorGallery.length
                  ? `${form.interiorGallery.length} Interior Images`
                  : "Upload Interior Gallery"}
              </label>

              <label className="pcb-upload-box">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => handleImageUpload(e, "exteriorGallery", true)}
                />
                {form.exteriorGallery.length
                  ? `${form.exteriorGallery.length} Exterior Images`
                  : "Upload Exterior Gallery"}
              </label>
            </div>

            <div className="pcb-grid-4" style={{ marginTop: "16px" }}>
              <div>
                <label className="pcb-label">Length</label>
                <input
                  className="pcb-input"
                  placeholder="Enter length"
                  value={form.length}
                  onChange={(e) => set("length", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Width</label>
                <input
                  className="pcb-input"
                  placeholder="Enter width"
                  value={form.width}
                  onChange={(e) => set("width", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Height</label>
                <input
                  className="pcb-input"
                  placeholder="Enter height"
                  value={form.height}
                  onChange={(e) => set("height", e.target.value)}
                />
              </div>
              <div>
                <label className="pcb-label">Price</label>
                <input
                  className="pcb-input"
                  placeholder="Enter price"
                  value={form.price}
                  onChange={(e) => set("price", e.target.value)}
                />
              </div>
            </div>

            <div style={{ marginTop: "16px" }}>
              <label className="pcb-label">Description</label>
              <textarea
                className="pcb-textarea"
                rows={3}
                placeholder="Enter product description"
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </div>

            <div className="pcb-actions">
              <button
                type="button"
                className="pcb-btn-secondary"
                onClick={() => setStep(5)}
              >
                Back
              </button>
              <button
                type="button"
                className="pcb-btn-accent"
                disabled={loading}
                onClick={() => handleSubmit("draft")}
              >
                Save Draft
              </button>
              <button
                type="button"
                className="pcb-btn-primary"
                disabled={loading}
                onClick={() => handleSubmit("active")}
              >
                {loading ? "Publishing..." : "Publish Product"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}