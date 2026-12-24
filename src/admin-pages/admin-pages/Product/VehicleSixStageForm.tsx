import React, { useState, useEffect, ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  createProduct,
  getCategories,
  getSubCategoriesByCategoryId,
  uploadImage,
} from "../../services/api";
import "./VehicleSixStageForm.css";

interface StageItem {
  id: number;
  label: string;
}

interface BrandOption {
  _id: string;
  name?: string;
  brandName?: string;
}

interface ModelOption {
  _id: string;
  name: string;
}

type BooleanFormKey =
  | "readingLights"
  | "usbCharging"
  | "privacyCurtains"
  | "tvEntertainment"
  | "abs"
  | "rearViewCamera"
  | "parkingBrakes"
  | "seatBelts"
  | "tubelessTyres"
  | "firstAidKit"
  | "emergencyExit";

type GalleryFieldKey = "interiorGallery" | "exteriorGallery";

export interface VehicleFormState {
  vehicleType: string;
  brandName: string;
  categoryId: string;
  subCategoryId: string;
  model: string;
  name: string;

  fuelType: string;
  emissionNorms: string;
  maxPower: string;
  gvw: string;
  kerbWeight: string;
  payload: string;
  fuelTank: string;
  bodyOption: string;
  chassisType: string;

  engine: string;
  engineCylinders: string;
  gearBox: string;
  transmission: string;
  clutch: string;
  maxTorque: string;

  cabinConfig: string;
  seatingLayout: string;
  seatType: string;
  acType: string;
  acTonnage: string;
  seatingCapacity: string;
  lowerBerthCount: string;
  upperBerthCount: string;
  toiletWashroom: string;
  hasToiletToggle: boolean;
  readingLights: boolean;
  usbCharging: boolean;
  privacyCurtains: boolean;
  tvEntertainment: boolean;
  luggageBootCapacity: string;

  turningCircleRadius: string;
  groundClearance: string;
  suspensionType: string;
  frontSuspension: string;
  rearSuspension: string;
  brakingSystem: string;
  frontBrakes: string;
  rearBrakes: string;
  abs: boolean;
  rearViewCamera: boolean;
  parkingBrakes: boolean;
  powerSteering: string;
  seatBelts: boolean;
  tubelessTyres: boolean;
  firstAidKit: boolean;
  emergencyExit: boolean;
  driverDisplay: string;
  battery: string;
  alternator: string;

  featuredImage: string;
  interiorGallery: string[];
  exteriorGallery: string[];
  length: string;
  width: string;
  height: string;
  wheelbase: string;
  price: string;
  description: string;
  status: "active" | "draft";
}

const STEPS: StageItem[] = [
  { id: 1, label: "1. Vehicle Type & Brand" },
  { id: 2, label: "2. Key Specs" },
  { id: 3, label: "3. Engine & Transmission" },
  { id: 4, label: "4. Cabin & Seating" },
  { id: 5, label: "5. Performance & Safety" },
  { id: 6, label: "6. Media & Publish" },
];

const VEHICLE_TYPES: string[] = [
  "Bus",
  "Truck",
  "Car",
  "Bike & Scooter",
  "Tractor",
  "JCB",
];

const PRODUCT_OPTIONS_BY_MODEL: Record<string, string[]> = {
  "Cheetah 2026": [
    "Ashok Leyland Cheetah 2026 Intercity bus",
    "Ashok Leyland Cheetah 2026 AC Seater",
    "Ashok Leyland Cheetah 2026 Sleeper Coach",
  ],
  "Viking BS-VI": [
    "Ashok Leyland Viking BS-VI 52-Seater",
    "Ashok Leyland Viking BS-VI AC Coach",
  ],
};

const CABIN_CHECKBOXES: Array<[BooleanFormKey, string]> = [
  ["readingLights", "Reading Lights"],
  ["usbCharging", "USB Charging"],
  ["privacyCurtains", "Privacy Curtains"],
  ["tvEntertainment", "TV Entertainment"],
];

const SAFETY_CHECKBOXES: Array<[BooleanFormKey, string]> = [
  ["abs", "ABS"],
  ["rearViewCamera", "Rear View Camera"],
  ["parkingBrakes", "Parking Brakes"],
  ["seatBelts", "Seat Belts"],
  ["tubelessTyres", "Tubeless Tyres"],
  ["firstAidKit", "First Aid Kit"],
  ["emergencyExit", "Emergency Exit"],
];

const INITIAL_FORM: VehicleFormState = {
  vehicleType: "Bus",
  brandName: "",
  categoryId: "",
  subCategoryId: "",
  model: "",
  name: "",

  fuelType: "Diesel",
  emissionNorms: "BS-VI",
  maxPower: "",
  gvw: "",
  kerbWeight: "",
  payload: "",
  fuelTank: "",
  bodyOption: "Fully Built",
  chassisType: "Chassis with Cabin",

  engine: "",
  engineCylinders: "",
  gearBox: "",
  transmission: "Manual",
  clutch: "",
  maxTorque: "",

  cabinConfig: "Seater Only",
  seatingLayout: "3x2",
  seatType: "High Head Rest Seats",
  acType: "AC",
  acTonnage: "",
  seatingCapacity: "",
  lowerBerthCount: "",
  upperBerthCount: "",
  toiletWashroom: "None",
  hasToiletToggle: false,
  readingLights: false,
  usbCharging: false,
  privacyCurtains: false,
  tvEntertainment: false,
  luggageBootCapacity: "",

  turningCircleRadius: "",
  groundClearance: "",
  suspensionType: "Leaf Spring",
  frontSuspension: "",
  rearSuspension: "",
  brakingSystem: "Air Brakes",
  frontBrakes: "",
  rearBrakes: "",
  abs: true,
  rearViewCamera: false,
  parkingBrakes: true,
  powerSteering: "Yes",
  seatBelts: true,
  tubelessTyres: false,
  firstAidKit: true,
  emergencyExit: true,
  driverDisplay: "Digital",
  battery: "",
  alternator: "",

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

export default function VehicleSixStageForm() {
  const navigate = useNavigate();
  const [step, setStep] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [categories, setCategories] = useState<BrandOption[]>([]);
  const [subCategories, setSubCategories] = useState<ModelOption[]>([]);
  const [form, setForm] = useState<VehicleFormState>(INITIAL_FORM);

  const setField = <K extends keyof VehicleFormState>(
    key: K,
    value: VehicleFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  useEffect(() => {
    getCategories()
      .then((res) => {
        const raw = res?.data?.categories || res?.data?.data || res?.data || [];
        const list: BrandOption[] = Array.isArray(raw) ? raw : [];
        setCategories(list);
        if (list.length > 0) {
          const first = list[0];
          setForm((prev) => ({
            ...prev,
            categoryId: prev.categoryId || first._id,
            brandName: prev.brandName || first.brandName || first.name || "",
          }));
        }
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
        const list: ModelOption[] = Array.isArray(raw) ? raw : [];
        setSubCategories(list);
        if (list.length > 0) {
          const firstModel = list[0].name || "";
          const firstProduct =
            PRODUCT_OPTIONS_BY_MODEL[firstModel]?.[0] ||
            `${form.brandName} ${firstModel}`.trim();
          setForm((prev) => ({
            ...prev,
            subCategoryId: list[0]._id,
            model: firstModel,
            name: prev.name || firstProduct,
          }));
        }
      })
      .catch(() => setSubCategories([]));
  }, [form.categoryId, form.brandName]);

  const productChoices: string[] =
    PRODUCT_OPTIONS_BY_MODEL[form.model] ||
    (form.brandName || form.model
      ? [
          `${form.brandName} ${form.model}`.trim(),
          `${form.brandName} ${form.model} ${form.vehicleType}`.trim(),
        ]
      : ["Ashok Leyland Cheetah 2026 Intercity bus"]);

  const handleSingleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await uploadImage(fd);
      const url: string = res?.data?.url || res?.data?.data?.url || "";
      if (url) {
        setField("featuredImage", url);
        toast.success("Featured image uploaded");
      }
    } catch {
      toast.error("Image upload failed");
    }
  };

  const handleGalleryUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    field: GalleryFieldKey
  ) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    try {
      const uploaded = await Promise.all(
        files.map(async (file) => {
          const fd = new FormData();
          fd.append("image", file);
          const res = await uploadImage(fd);
          return (res?.data?.url || res?.data?.data?.url || "") as string;
        })
      );
      const validUrls = uploaded.filter(Boolean);
      if (validUrls.length > 0) {
        setForm((prev) => ({
          ...prev,
          [field]: [...prev[field], ...validUrls],
        }));
        toast.success("Gallery images uploaded");
      }
    } catch {
      toast.error("Image upload failed");
    }
  };

  const goNext = () => setStep((prev) => Math.min(6, prev + 1));
  const goBack = () => setStep((prev) => Math.max(1, prev - 1));

  const handleSubmit = async (submitStatus: "active" | "draft") => {
    if (!form.name.trim()) {
      toast.error("Please select or enter Product Name");
      setStep(1);
      return;
    }
    setLoading(true);
    try {
      await createProduct({
        ...form,
        toiletWashroom: form.hasToiletToggle ? form.toiletWashroom : "None",
        status: submitStatus,
      });
      toast.success(
        submitStatus === "draft"
          ? "Vehicle saved as draft"
          : "Vehicle created successfully"
      );
      navigate("/dashboard/New/category/sub-category/products");
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to save vehicle";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const showSeater =
    form.cabinConfig === "Seater Only" ||
    form.cabinConfig === "Seater + Berth Combo";
  const showBerth =
    form.cabinConfig === "Sleeper / Berth Only" ||
    form.cabinConfig === "Seater + Berth Combo";

  return (
    <div className="vsf-page">
      <header className="vsf-header">
        <button
          type="button"
          className="vsf-back-btn"
          onClick={() => navigate(-1)}
          aria-label="Back"
        >
          &larr;
        </button>
        <h1 className="vsf-header-title">Create Vehicle Product</h1>
      </header>

      <nav className="vsf-stepper-wrap" aria-label="6-stage vehicle form">
        <div className="vsf-stepper">
          {STEPS.map((s) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`vsf-step-btn ${
                  active ? "is-active" : done ? "is-done" : ""
                }`}
              >
                <span>{s.label}</span>
                {done && <span className="vsf-step-check">&#10003;</span>}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="vsf-container">
        {step === 1 && (
          <section className="vsf-card">
            <div className="vsf-card-head">
              <h2 className="vsf-card-title">
                Stage 1 — Vehicle Type, Brand &amp; Model
              </h2>
            </div>

            <div className="vsf-grid-4">
              <div>
                <label className="vsf-label">
                  Vehicle Type <span className="vsf-req">*</span>
                </label>
                <select
                  className="vsf-select"
                  value={form.vehicleType}
                  onChange={(e) => setField("vehicleType", e.target.value)}
                >
                  {VEHICLE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="vsf-label">
                  Brand Name <span className="vsf-req">*</span>
                </label>
                <select
                  className="vsf-select"
                  value={form.categoryId}
                  onChange={(e) => {
                    const id = e.target.value;
                    const cat = categories.find((c) => c._id === id);
                    setForm((prev) => ({
                      ...prev,
                      categoryId: id,
                      brandName: cat ? cat.brandName || cat.name || "" : "",
                      subCategoryId: "",
                      model: "",
                      name: "",
                    }));
                  }}
                >
                  <option value="">Select Brand</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.brandName || c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="vsf-label">
                  Brand Model <span className="vsf-req">*</span>
                </label>
                <select
                  className="vsf-select"
                  value={form.subCategoryId}
                  onChange={(e) => {
                    const id = e.target.value;
                    const sub = subCategories.find((s) => s._id === id);
                    const modelLabel = sub?.name || "";
                    const defaultProd =
                      PRODUCT_OPTIONS_BY_MODEL[modelLabel]?.[0] ||
                      `${form.brandName} ${modelLabel}`.trim();
                    setForm((prev) => ({
                      ...prev,
                      subCategoryId: id,
                      model: modelLabel,
                      name: defaultProd,
                    }));
                  }}
                >
                  <option value="">Select Model</option>
                  {subCategories.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="vsf-label">
                  Product Name <span className="vsf-req">*</span>
                </label>
                <select
                  className="vsf-select"
                  value={form.name}
                  onChange={(e) => setField("name", e.target.value)}
                >
                  <option value="">Select Product</option>
                  {productChoices.map((prod) => (
                    <option key={prod} value={prod}>
                      {prod}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="vsf-actions">
              <button type="button" className="vsf-btn-primary" onClick={goNext}>
                Save &amp; Next
              </button>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="vsf-card">
            <div className="vsf-card-head">
              <h2 className="vsf-card-title">Stage 2 — Key Specs</h2>
            </div>

            <div className="vsf-grid-3">
              <div>
                <label className="vsf-label">
                  Max Power <span className="vsf-req">*</span>
                </label>
                <input
                  className="vsf-input"
                  placeholder="197 hp"
                  value={form.maxPower}
                  onChange={(e) => setField("maxPower", e.target.value)}
                />
              </div>

              <div>
                <label className="vsf-label">
                  GVW / GCW <span className="vsf-req">*</span>
                </label>
                <input
                  className="vsf-input"
                  placeholder="16200 kg"
                  value={form.gvw}
                  onChange={(e) => setField("gvw", e.target.value)}
                />
              </div>

              <div>
                <label className="vsf-label">Body Option</label>
                <select
                  className="vsf-select"
                  value={form.bodyOption}
                  onChange={(e) => setField("bodyOption", e.target.value)}
                >
                  <option value="Fully Built">Fully Built</option>
                  <option value="Semi Built">Semi Built</option>
                  <option value="Sleeper Coach">Sleeper Coach</option>
                </select>
              </div>

              <div>
                <label className="vsf-label">
                  Fuel Tank <span className="vsf-req">*</span>
                </label>
                <input
                  className="vsf-input"
                  placeholder="185 Ltr"
                  value={form.fuelTank}
                  onChange={(e) => setField("fuelTank", e.target.value)}
                />
              </div>

              <div>
                <label className="vsf-label">
                  Payload <span className="vsf-req">*</span>
                </label>
                <input
                  className="vsf-input"
                  placeholder="12070"
                  value={form.payload}
                  onChange={(e) => setField("payload", e.target.value)}
                />
              </div>

              <div>
                <label className="vsf-label">
                  Chassis Type <span className="vsf-req">*</span>
                </label>
                <select
                  className="vsf-select"
                  value={form.chassisType}
                  onChange={(e) => setField("chassisType", e.target.value)}
                >
                  <option value="Chassis with Cabin">Chassis with Cabin</option>
                  <option value="Cowl Chassis">Cowl Chassis</option>
                </select>
              </div>

              <div>
                <label className="vsf-label">Fuel Type</label>
                <select
                  className="vsf-select"
                  value={form.fuelType}
                  onChange={(e) => setField("fuelType", e.target.value)}
                >
                  <option value="Diesel">Diesel</option>
                  <option value="CNG">CNG</option>
                  <option value="Electric">Electric</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>

              <div>
                <label className="vsf-label">Emission Norms</label>
                <select
                  className="vsf-select"
                  value={form.emissionNorms}
                  onChange={(e) => setField("emissionNorms", e.target.value)}
                >
                  <option value="BS-VI">BS-VI</option>
                  <option value="BS-VI Phase 2">BS-VI Phase 2</option>
                  <option value="EV">EV</option>
                </select>
              </div>

              <div>
                <label className="vsf-label">Kerb Weight</label>
                <input
                  className="vsf-input"
                  placeholder="Enter kerb weight"
                  value={form.kerbWeight}
                  onChange={(e) => setField("kerbWeight", e.target.value)}
                />
              </div>
            </div>

            <div className="vsf-actions">
              <button type="button" className="vsf-btn-secondary" onClick={goBack}>
                Back
              </button>
              <button type="button" className="vsf-btn-primary" onClick={goNext}>
                Save &amp; Next
              </button>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="vsf-card">
            <div className="vsf-card-head">
              <h2 className="vsf-card-title">Stage 3 — Engine &amp; Transmission</h2>
            </div>

            <div className="vsf-grid-3">
              <div>
                <label className="vsf-label">Engine</label>
                <input
                  className="vsf-input"
                  placeholder="H series,CRS"
                  value={form.engine}
                  onChange={(e) => setField("engine", e.target.value)}
                />
              </div>

              <div>
                <label className="vsf-label">Engine Cylinders</label>
                <input
                  className="vsf-input"
                  placeholder="6"
                  value={form.engineCylinders}
                  onChange={(e) => setField("engineCylinders", e.target.value)}
                />
              </div>

              <div>
                <label className="vsf-label">Gear Box</label>
                <input
                  className="vsf-input"
                  placeholder="6-Speed"
                  value={form.gearBox}
                  onChange={(e) => setField("gearBox", e.target.value)}
                />
              </div>

              <div>
                <label className="vsf-label">Transmission</label>
                <select
                  className="vsf-select"
                  value={form.transmission}
                  onChange={(e) => setField("transmission", e.target.value)}
                >
                  <option value="Manual">Manual</option>
                  <option value="AMT">AMT</option>
                  <option value="Automatic">Automatic</option>
                </select>
              </div>

              <div>
                <label className="vsf-label">Clutch</label>
                <input
                  className="vsf-input"
                  placeholder="330 mm diaphragm type"
                  value={form.clutch}
                  onChange={(e) => setField("clutch", e.target.value)}
                />
              </div>

              <div>
                <label className="vsf-label">Max Torque</label>
                <input
                  className="vsf-input"
                  placeholder="700 Nm"
                  value={form.maxTorque}
                  onChange={(e) => setField("maxTorque", e.target.value)}
                />
              </div>
            </div>

            <div className="vsf-actions">
              <button type="button" className="vsf-btn-secondary" onClick={goBack}>
                Back
              </button>
              <button type="button" className="vsf-btn-primary" onClick={goNext}>
                Save &amp; Next
              </button>
            </div>
          </section>
        )}

        {step === 4 && (
          <section className="vsf-card">
            <div className="vsf-card-head">
              <h2 className="vsf-card-title">
                Stage 4 — Cabin, Seating, Berth &amp; Toilet
              </h2>
            </div>

            <div className="vsf-grid-4">
              <div>
                <label className="vsf-label">Cabin Configuration</label>
                <select
                  className="vsf-select"
                  value={form.cabinConfig}
                  onChange={(e) => setField("cabinConfig", e.target.value)}
                >
                  <option value="Seater Only">Seater Only</option>
                  <option value="Sleeper / Berth Only">Sleeper / Berth Only</option>
                  <option value="Seater + Berth Combo">Seater + Berth Combo</option>
                </select>
              </div>

              <div>
                <label className="vsf-label">Seating Layout</label>
                <select
                  className="vsf-select"
                  value={form.seatingLayout}
                  onChange={(e) => setField("seatingLayout", e.target.value)}
                >
                  <option value="3x2">3x2</option>
                  <option value="2x2">2x2</option>
                  <option value="2x1">2x1 Sleeper</option>
                </select>
              </div>

              <div>
                <label className="vsf-label">Seat Type</label>
                <select
                  className="vsf-select"
                  value={form.seatType}
                  onChange={(e) => setField("seatType", e.target.value)}
                >
                  <option value="High Head Rest Seats">High Head Rest Seats</option>
                  <option value="Push back seat">Push back seat</option>
                  <option value="Sleeper Berth">Sleeper Berth</option>
                </select>
              </div>

              <div>
                <label className="vsf-label">AC / Non-AC</label>
                <select
                  className="vsf-select"
                  value={form.acType}
                  onChange={(e) => setField("acType", e.target.value)}
                >
                  <option value="AC">AC</option>
                  <option value="Non-AC">Non-AC</option>
                  <option value="AC Sleeper / AC Seater">
                    AC Sleeper / AC Seater
                  </option>
                </select>
              </div>

              {showSeater && (
                <div>
                  <label className="vsf-label">Seating Capacity</label>
                  <input
                    className="vsf-input"
                    placeholder="32+D or 34+D"
                    value={form.seatingCapacity}
                    onChange={(e) => setField("seatingCapacity", e.target.value)}
                  />
                </div>
              )}

              {showBerth && (
                <>
                  <div>
                    <label className="vsf-label">Lower Berth Count</label>
                    <input
                      type="number"
                      min={0}
                      className="vsf-input"
                      placeholder="0"
                      value={form.lowerBerthCount}
                      onChange={(e) => setField("lowerBerthCount", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="vsf-label">Upper Berth Count</label>
                    <input
                      type="number"
                      min={0}
                      className="vsf-input"
                      placeholder="0"
                      value={form.upperBerthCount}
                      onChange={(e) => setField("upperBerthCount", e.target.value)}
                    />
                  </div>
                </>
              )}

              <div>
                <label className="vsf-label">Toilet / Washroom</label>
                <div className="vsf-inline-toggle">
                  <button
                    type="button"
                    className={`vsf-pill-toggle ${
                      form.hasToiletToggle ? "is-on" : ""
                    }`}
                    onClick={() => {
                      const next = !form.hasToiletToggle;
                      setField("hasToiletToggle", next);
                      if (!next) setField("toiletWashroom", "None");
                    }}
                  >
                    {form.hasToiletToggle ? "Yes" : "No"}
                  </button>
                  <select
                    className="vsf-select"
                    value={form.toiletWashroom}
                    disabled={!form.hasToiletToggle}
                    onChange={(e) => setField("toiletWashroom", e.target.value)}
                  >
                    <option value="None">None</option>
                    <option value="Western WC">Western WC</option>
                    <option value="Bio-Toilet">Bio-Toilet</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="vsf-grid-4 vsf-mt-14">
              {CABIN_CHECKBOXES.map(([key, label]) => (
                <label key={key} className="vsf-checkbox-item">
                  <input
                    type="checkbox"
                    checked={form[key]}
                    onChange={(e) => setField(key, e.target.checked)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div className="vsf-actions">
              <button type="button" className="vsf-btn-secondary" onClick={goBack}>
                Back
              </button>
              <button type="button" className="vsf-btn-primary" onClick={goNext}>
                Save &amp; Next
              </button>
            </div>
          </section>
        )}

        {step === 5 && (
          <section className="vsf-card">
            <div className="vsf-card-head">
              <h2 className="vsf-card-title">
                Stage 5 — Performance, Safety &amp; Comfort
              </h2>
            </div>

            <div className="vsf-grid-4">
              <div>
                <label className="vsf-label">Suspension Type</label>
                <select
                  className="vsf-select"
                  value={form.suspensionType}
                  onChange={(e) => setField("suspensionType", e.target.value)}
                >
                  <option value="Leaf Spring">Semi-Elliptical Leaf Spring</option>
                  <option value="Air Suspension">Air Suspension</option>
                </select>
              </div>

              <div>
                <label className="vsf-label">Braking System</label>
                <select
                  className="vsf-select"
                  value={form.brakingSystem}
                  onChange={(e) => setField("brakingSystem", e.target.value)}
                >
                  <option value="Air Brakes">Air Brakes</option>
                  <option value="Hydraulic / Disc">Hydraulic / Disc</option>
                </select>
              </div>

              <div>
                <label className="vsf-label">Power Steering</label>
                <select
                  className="vsf-select"
                  value={form.powerSteering}
                  onChange={(e) => setField("powerSteering", e.target.value)}
                >
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </div>

              <div>
                <label className="vsf-label">Driver Display</label>
                <input
                  className="vsf-input"
                  placeholder="Yes / Digital"
                  value={form.driverDisplay}
                  onChange={(e) => setField("driverDisplay", e.target.value)}
                />
              </div>

              <div>
                <label className="vsf-label">Battery</label>
                <input
                  className="vsf-input"
                  placeholder="24V - 150Ah"
                  value={form.battery}
                  onChange={(e) => setField("battery", e.target.value)}
                />
              </div>

              <div>
                <label className="vsf-label">Alternator (Amps)</label>
                <input
                  className="vsf-input"
                  placeholder="85"
                  value={form.alternator}
                  onChange={(e) => setField("alternator", e.target.value)}
                />
              </div>
            </div>

            <div className="vsf-grid-4 vsf-mt-14">
              {SAFETY_CHECKBOXES.map(([key, label]) => (
                <label key={key} className="vsf-checkbox-item">
                  <input
                    type="checkbox"
                    checked={form[key]}
                    onChange={(e) => setField(key, e.target.checked)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div className="vsf-actions">
              <button type="button" className="vsf-btn-secondary" onClick={goBack}>
                Back
              </button>
              <button type="button" className="vsf-btn-primary" onClick={goNext}>
                Save &amp; Next
              </button>
            </div>
          </section>
        )}

        {step === 6 && (
          <section className="vsf-card">
            <div className="vsf-card-head">
              <h2 className="vsf-card-title">
                Stage 6 — Media, Dimensions &amp; Publish
              </h2>
            </div>

            <div className="vsf-grid-3">
              <label className="vsf-upload-box">
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handleSingleImageUpload}
                />
                {form.featuredImage
                  ? "Featured Image Uploaded"
                  : "Upload Featured Image"}
              </label>

              <label className="vsf-upload-box">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => handleGalleryUpload(e, "interiorGallery")}
                />
                {form.interiorGallery.length > 0
                  ? `${form.interiorGallery.length} Interior Images`
                  : "Upload Interior Gallery"}
              </label>

              <label className="vsf-upload-box">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => handleGalleryUpload(e, "exteriorGallery")}
                />
                {form.exteriorGallery.length > 0
                  ? `${form.exteriorGallery.length} Exterior Images`
                  : "Upload Exterior Gallery"}
              </label>
            </div>

            <div className="vsf-grid-4 vsf-mt-14">
              <div>
                <label className="vsf-label">Overall Length (mm)</label>
                <input
                  className="vsf-input"
                  placeholder="8110"
                  value={form.length}
                  onChange={(e) => setField("length", e.target.value)}
                />
              </div>

              <div>
                <label className="vsf-label">Overall Width (mm)</label>
                <input
                  className="vsf-input"
                  placeholder="2550"
                  value={form.width}
                  onChange={(e) => setField("width", e.target.value)}
                />
              </div>

              <div>
                <label className="vsf-label">Overall Height (mm)</label>
                <input
                  className="vsf-input"
                  placeholder="3450"
                  value={form.height}
                  onChange={(e) => setField("height", e.target.value)}
                />
              </div>

              <div>
                <label className="vsf-label">Wheelbase (mm)</label>
                <input
                  className="vsf-input"
                  placeholder="4200"
                  value={form.wheelbase}
                  onChange={(e) => setField("wheelbase", e.target.value)}
                />
              </div>
            </div>

            <div className="vsf-mt-14">
              <label className="vsf-label">Description</label>
              <textarea
                className="vsf-textarea"
                rows={3}
                placeholder="Enter vehicle summary and notes"
                value={form.description}
                onChange={(e) => setField("description", e.target.value)}
              />
            </div>

            <div className="vsf-actions">
              <button type="button" className="vsf-btn-secondary" onClick={goBack}>
                Back
              </button>
              <button
                type="button"
                className="vsf-btn-accent"
                disabled={loading}
                onClick={() => handleSubmit("draft")}
              >
                Save Draft
              </button>
              <button
                type="button"
                className="vsf-btn-primary"
                disabled={loading}
                onClick={() => handleSubmit("active")}
              >
                {loading ? "Publishing..." : "Publish Product"}
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
