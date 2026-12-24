import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { createProduct, getCategories, getSubCategories } from "../../services/api";

const STEPS = [
  { id: 1, label: "1. Vehicle Type & Brand" },
  { id: 2, label: "2. Key Specs" },
  { id: 3, label: "3. Cabin & Berth" },
  { id: 4, label: "4. Performance" },
  { id: 5, label: "5. Safety & Comfort" },
  { id: 6, label: "6. Media & Publish" },
];

const VEHICLE_TYPES = [
  "Bus",
  "Truck",
  "Car",
  "Bike",
  "Auto",
  "JCB",
  "Tractors",
  "Farming Vehicles",
];

export default function CreateProductWizard() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);

  const [form, setForm] = useState({
    // Step 1: Vehicle Type & Brand
    vehicleType: "Bus",
    brandName: "",
    categoryId: "",
    subCategoryId: "",
    model: "",
    name: "",

    // Step 2: Key Specs & Fuel
    fuelType: "Diesel",
    emissionNorms: "BS-VI",
    maxPower: "",
    gvw: "",
    kerbWeight: "",
    payload: "",
    fuelTank: "",
    bodyOption: "Fully Built",
    chassisType: "Chassis with Cabin",

    // Step 3: Cabin & Berth Breakdown + Amenities
    cabinConfig: "Seater Only",
    seatingLayout: "2+2",
    seatType: "High Head Rest / Push Back",
    acType: "AC",
    acTonnage: "",
    seatingCapacity: "32+D",
    lowerBerthCount: "",
    upperBerthCount: "",
    toiletWashroom: "None",
    readingLights: true,
    usbCharging: true,
    privacyCurtains: false,
    tvEntertainment: false,
    luggageBootCapacity: "",

    // Step 4: Performance & Transmission
    engine: "",
    engineCylinders: "6",
    gearBox: "6-Speed",
    transmission: "Manual",
    clutch: "Single Plate",
    maxTorque: "",

    // Step 5: Handling, Chassis, Safety & Comfort
    turningCircleRadius: "",
    groundClearance: "",
    suspensionType: "Air Suspension",
    frontSuspension: "Parabolic Leaf Spring",
    rearSuspension: "Air Suspension",
    brakingSystem: "Pneumatic",
    frontBrakes: "Disc",
    rearBrakes: "Drum",
    abs: true,
    rearViewCamera: false,
    parkingBrakes: true,
    powerSteering: "Yes",
    seatBelts: true,
    tubelessTyres: true,
    firstAidKit: true,
    emergencyExit: true,
    driverDisplay: "Digital",
    battery: "24V - 150Ah",
    alternator: "85 Amps",

    // Step 6: Media, Dimensions & Carrier/Admin Verification Flow
    featuredImage: "",
    interiorGallery: [],
    exteriorGallery: [],
    wheelbase: "",
    overallLength: "",
    frontOverhang: "",
    rearOverhang: "",
    frontTyre: "295/80 R 22.5",
    rearTyre: "295/80 R 22.5 (Dual)",

    // Compliance & Documents
    rcStatus: "Valid",
    fitnessValidity: "",
    permitValidity: "",
    insuranceValidity: "",
    verificationStatus: "Pending Admin",

    // Account & Branch Mapping
    accountType: "Primary",
    branchCity: "",

    // Pricing & Booking Rules
    baseFare: "",
    perKmRate: "",
    perDayRate: "",
    perTripRate: "",
    advanceDeposit: "",
    bookingRouting: "User -> Admin -> Business",

    acceptTerms: false,
  });

  useEffect(() => {
    getCategories()
      .then((r) => {
        const list = r?.data?.categories || r?.data?.data || r?.data || [];
        setCategories(Array.isArray(list) ? list : []);
      })
      .catch(() => {});
    getSubCategories()
      .then((r) => {
        const list =
          r?.data?.SubCategories ||
          r?.data?.subCategories ||
          r?.data?.subcategories ||
          r?.data?.data ||
          r?.data ||
          [];
        setSubCategories(Array.isArray(list) ? list : []);
      })
      .catch(() => {});
  }, []);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleImageFile = (key, multiple = false) => (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (!multiple) {
      const reader = new FileReader();
      reader.onload = () => set(key, reader.result);
      reader.readAsDataURL(files[0]);
    } else {
      Promise.all(
        files.map(
          (f) =>
            new Promise((res) => {
              const r = new FileReader();
              r.onload = () => res(r.result);
              r.readAsDataURL(f);
            })
        )
      ).then((urls) => set(key, [...(form[key] || []), ...urls]));
    }
  };

  const handleSubmit = async (isDraft = false) => {
    if (!form.name.trim()) {
      toast.error("Product Name is required");
      setStep(1);
      return;
    }
    setLoading(true);
    try {
      const payload = {
        ...form,
        status: isDraft ? "draft" : "published",
        price: Number(form.baseFare || form.perDayRate || 0),
        category: form.categoryId || undefined,
        subCategory: form.subCategoryId || undefined,
      };
      await createProduct(payload);
      toast.success(isDraft ? "Draft saved!" : "Product published!");
      navigate("/dashboard/New/category/sub-category/products");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save product");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full bg-[#f0f5fa] min-h-screen pb-10">
      {/* Top Bar */}
      <div
        className="flex items-center gap-3 px-5 py-3 text-white font-semibold text-base"
        style={{ backgroundColor: "#1e3a8a" }}
      >
        <button
          type="button"
          onClick={() => navigate("/dashboard/New/category/sub-category/products")}
          className="text-white hover:opacity-80 cursor-pointer bg-transparent border-0"
        >
          <i className="fa fa-arrow-left" />
        </button>
        <span>Create Product</span>
      </div>

      {/* 6-Step Progress Bar */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 overflow-x-auto">
        <div className="flex items-center gap-1.5 max-w-6xl mx-auto">
          {STEPS.map((s) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className="flex-1 min-w-[140px] py-2 px-3 rounded text-xs font-semibold cursor-pointer border transition-all flex items-center justify-center gap-1.5"
                style={{
                  backgroundColor: active ? "#3b82f6" : done ? "#1e3a8a" : "#f3f4f6",
                  color: active ? "#ffffff" : done ? "#ffffff" : "#4b5563",
                  borderColor: active ? "#2563eb" : done ? "#1e3a8a" : "#e5e7eb",
                }}
              >
                <span>{s.label}</span>
                {done && <i className="fa fa-check text-[10px]" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 mt-5 space-y-5">
        {/* STEP 1: Vehicle Type & Brand (always visible on steps 1-5) */}
        {step <= 5 && (
          <div className="bg-white rounded-lg border border-blue-200 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-[#1e3a8a] mb-4">
              Vehicle Type &amp; Brand &amp; Model
            </h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "16px" }}>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Vehicle Type *
                </label>
                <select
                  className="kanchira-input"
                  value={form.vehicleType}
                  onChange={(e) => set("vehicleType", e.target.value)}
                >
                  {VEHICLE_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Brand Name *
                </label>
                <select
                  className="kanchira-input"
                  value={form.categoryId}
                  onChange={(e) => {
                    const id = e.target.value;
                    const cat = categories.find((c) => c._id === id);
                    set("categoryId", id);
                    set("brandName", cat ? (cat.brandName || cat.name || "") : "");
                  }}
                >
                  <option value="">Select Brand (Category)</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.brandName || c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Model *
                </label>
                <select
                  className="kanchira-input"
                  value={form.subCategoryId}
                  onChange={(e) => {
                    const id = e.target.value;
                    const sub = subCategories.find((s) => s._id === id);
                    set("subCategoryId", id);
                    set("model", sub ? (sub.name || "") : "");
                  }}
                >
                  <option value="">Select Model (Sub-Category)</option>
                  {subCategories.map((s) => (
                    <option key={s._id} value={s._id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Product Name *
                </label>
                <input
                  className="kanchira-input"
                  placeholder="e.g. Ashok Leyland Cheetah 2026"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end mt-5">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-5 py-2 rounded text-xs font-semibold text-white cursor-pointer border-0"
                style={{ backgroundColor: "#1e3a8a" }}
              >
                Save &amp; Next
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Key Specs & Fuel (visible on steps 1-2) */}
        {(step === 1 || step === 2) && (
          <div className="bg-white rounded-lg border border-blue-200 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-[#1e3a8a] mb-4">
              Key Specs &amp; Fuel Variant
            </h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "16px" }}>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Fuel Type &amp; Variant *
                </label>
                <select
                  className="kanchira-input"
                  value={form.fuelType}
                  onChange={(e) => set("fuelType", e.target.value)}
                >
                  <option value="Diesel">Diesel</option>
                  <option value="CNG">CNG</option>
                  <option value="Electric">Electric</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Emission Norms
                </label>
                <select
                  className="kanchira-input"
                  value={form.emissionNorms}
                  onChange={(e) => set("emissionNorms", e.target.value)}
                >
                  <option value="BS-VI">BS-VI</option>
                  <option value="BS-IV">BS-IV</option>
                  <option value="Zero Emission (EV)">Zero Emission (EV)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Max Power
                </label>
                <input
                  className="kanchira-input"
                  placeholder="e.g. 197 hp"
                  value={form.maxPower}
                  onChange={(e) => set("maxPower", e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  GVW / GCW
                </label>
                <input
                  className="kanchira-input"
                  placeholder="e.g. 16200 kg"
                  value={form.gvw}
                  onChange={(e) => set("gvw", e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Kerb Weight
                </label>
                <input
                  className="kanchira-input"
                  placeholder="e.g. 4130 kg"
                  value={form.kerbWeight}
                  onChange={(e) => set("kerbWeight", e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Payload
                </label>
                <input
                  className="kanchira-input"
                  placeholder="e.g. 12070 kg"
                  value={form.payload}
                  onChange={(e) => set("payload", e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Fuel Tank Capacity
                </label>
                <input
                  className="kanchira-input"
                  placeholder="e.g. 185 Ltr"
                  value={form.fuelTank}
                  onChange={(e) => set("fuelTank", e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Body Option
                </label>
                <select
                  className="kanchira-input"
                  value={form.bodyOption}
                  onChange={(e) => set("bodyOption", e.target.value)}
                >
                  <option value="Fully Built">Fully Built</option>
                  <option value="Cowl & Chassis">Cowl &amp; Chassis</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Chassis Type
                </label>
                <select
                  className="kanchira-input"
                  value={form.chassisType}
                  onChange={(e) => set("chassisType", e.target.value)}
                >
                  <option value="Chassis with Cabin">Chassis with Cabin</option>
                  <option value="Monocoque">Monocoque</option>
                  <option value="Ladder Frame">Ladder Frame</option>
                </select>
              </div>
            </div>
            <div className="flex justify-between mt-5">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 rounded text-xs font-semibold border border-gray-300 bg-white cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-5 py-2 rounded text-xs font-semibold text-white cursor-pointer border-0"
                style={{ backgroundColor: "#1e3a8a" }}
              >
                Save &amp; Next
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Cabin & Berth + Amenities */}
        {step === 3 && (
          <div className="bg-white rounded-lg border border-blue-200 p-5 shadow-sm space-y-5">
            <div>
              <h3 className="text-sm font-bold text-[#1e3a8a] mb-3">
                Cabin Type &amp; Seating Layout
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "16px" }}>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Cabin Configuration *
                  </label>
                  <select
                    className="kanchira-input"
                    value={form.cabinConfig}
                    onChange={(e) => set("cabinConfig", e.target.value)}
                  >
                    <option value="Seater Only">Seater Only</option>
                    <option value="Sleeper / Berth Only">Sleeper / Berth Only</option>
                    <option value="Seater + Berth Combo">Seater + Berth Combo</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Berth / Seating Layout
                  </label>
                  <select
                    className="kanchira-input"
                    value={form.seatingLayout}
                    onChange={(e) => set("seatingLayout", e.target.value)}
                  >
                    <option value="2+1">2+1</option>
                    <option value="2+2">2+2</option>
                    <option value="3+2">3+2</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Seat Type
                  </label>
                  <select
                    className="kanchira-input"
                    value={form.seatType}
                    onChange={(e) => set("seatType", e.target.value)}
                  >
                    <option value="High Head Rest / Push Back">High Head Rest / Push Back</option>
                    <option value="Semi-Sleeper">Semi-Sleeper</option>
                    <option value="Full Sleeper">Full Sleeper</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    AC / Non-AC &amp; Tonnage
                  </label>
                  <div className="flex gap-2">
                    <select
                      className="kanchira-input"
                      value={form.acType}
                      onChange={(e) => set("acType", e.target.value)}
                    >
                      <option value="AC">AC</option>
                      <option value="Non-AC">Non-AC</option>
                      <option value="AC Sleeper / AC Seater">AC Sleeper / AC Seater</option>
                    </select>
                    <input
                      className="kanchira-input"
                      placeholder="Tonnage"
                      value={form.acTonnage}
                      onChange={(e) => set("acTonnage", e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#1e3a8a] mb-3">
                Seating &amp; Berth Breakdown
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "16px" }}>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Seating Capacity (e.g. 32+D, 34+D)
                  </label>
                  <input
                    className="kanchira-input"
                    value={form.seatingCapacity}
                    onChange={(e) => set("seatingCapacity", e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Lower Berth Count
                  </label>
                  <input
                    className="kanchira-input"
                    placeholder="e.g. 15"
                    value={form.lowerBerthCount}
                    onChange={(e) => set("lowerBerthCount", e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Upper Berth Count
                  </label>
                  <input
                    className="kanchira-input"
                    placeholder="e.g. 15"
                    value={form.upperBerthCount}
                    onChange={(e) => set("upperBerthCount", e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Toilet / Washroom
                  </label>
                  <select
                    className="kanchira-input"
                    value={form.toiletWashroom}
                    onChange={(e) => set("toiletWashroom", e.target.value)}
                  >
                    <option value="None">None</option>
                    <option value="Western WC">Western WC</option>
                    <option value="Bio-Toilet">Bio-Toilet</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#1e3a8a] mb-3">
                Cabin Amenities
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: "12px", fontSize: "12px", fontWeight: 500, color: "#374151" }}>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={form.readingLights} onChange={(e) => set("readingLights", e.target.checked)} />
                  Reading Lights
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={form.usbCharging} onChange={(e) => set("usbCharging", e.target.checked)} />
                  USB / Power Ports
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={form.privacyCurtains} onChange={(e) => set("privacyCurtains", e.target.checked)} />
                  Privacy Curtains
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={form.tvEntertainment} onChange={(e) => set("tvEntertainment", e.target.checked)} />
                  TV / Entertainment
                </label>
                <input
                  className="kanchira-input"
                  placeholder="Luggage Boot (Ltr)"
                  value={form.luggageBootCapacity}
                  onChange={(e) => set("luggageBootCapacity", e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-between mt-5">
              <button type="button" onClick={() => setStep(2)} className="px-4 py-2 rounded text-xs font-semibold border border-gray-300 bg-white cursor-pointer">
                Back
              </button>
              <button type="button" onClick={() => setStep(4)} className="px-5 py-2 rounded text-xs font-semibold text-white cursor-pointer border-0" style={{ backgroundColor: "#1e3a8a" }}>
                Save &amp; Next
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Performance & Transmission */}
        {step === 4 && (
          <div className="bg-white rounded-lg border border-blue-200 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-[#1e3a8a] mb-4">
              Performance &amp; Transmission
            </h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "16px" }}>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Engine *</label>
                <input className="kanchira-input" placeholder="e.g. H series, CRS" value={form.engine} onChange={(e) => set("engine", e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Engine Cylinders</label>
                <input className="kanchira-input" value={form.engineCylinders} onChange={(e) => set("engineCylinders", e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Gear Box</label>
                <input className="kanchira-input" value={form.gearBox} onChange={(e) => set("gearBox", e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Transmission</label>
                <select className="kanchira-input" value={form.transmission} onChange={(e) => set("transmission", e.target.value)}>
                  <option value="Manual">Manual</option>
                  <option value="Automatic">Automatic</option>
                  <option value="AMT">AMT</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Clutch</label>
                <input className="kanchira-input" value={form.clutch} onChange={(e) => set("clutch", e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Max Torque</label>
                <input className="kanchira-input" placeholder="e.g. 700 Nm" value={form.maxTorque} onChange={(e) => set("maxTorque", e.target.value)} />
              </div>
            </div>
            <div className="flex justify-between mt-5">
              <button type="button" onClick={() => setStep(3)} className="px-4 py-2 rounded text-xs font-semibold border border-gray-300 bg-white cursor-pointer">
                Back
              </button>
              <button type="button" onClick={() => setStep(5)} className="px-5 py-2 rounded text-xs font-semibold text-white cursor-pointer border-0" style={{ backgroundColor: "#1e3a8a" }}>
                Save &amp; Next
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: Handling, Chassis, Safety & Comfort */}
        {step === 5 && (
          <div className="bg-white rounded-lg border border-blue-200 p-5 shadow-sm space-y-5">
            <div>
              <h3 className="text-sm font-bold text-[#1e3a8a] mb-3">
                Handling &amp; Chassis Details
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "16px" }}>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Turning Circle Radius</label>
                  <input className="kanchira-input" placeholder="e.g. 10.5 m" value={form.turningCircleRadius} onChange={(e) => set("turningCircleRadius", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Ground Clearance</label>
                  <input className="kanchira-input" placeholder="e.g. 210 mm" value={form.groundClearance} onChange={(e) => set("groundClearance", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Front Suspension</label>
                  <input className="kanchira-input" value={form.frontSuspension} onChange={(e) => set("frontSuspension", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Rear Suspension</label>
                  <input className="kanchira-input" value={form.rearSuspension} onChange={(e) => set("rearSuspension", e.target.value)} />
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#1e3a8a] mb-3">
                Safety, Brakes &amp; Electrics
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "16px", marginBottom: "12px" }}>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Braking System</label>
                  <input className="kanchira-input" value={form.brakingSystem} onChange={(e) => set("brakingSystem", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Front / Rear Brakes</label>
                  <div className="flex gap-2">
                    <input className="kanchira-input" value={form.frontBrakes} onChange={(e) => set("frontBrakes", e.target.value)} />
                    <input className="kanchira-input" value={form.rearBrakes} onChange={(e) => set("rearBrakes", e.target.value)} />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Battery</label>
                  <input className="kanchira-input" value={form.battery} onChange={(e) => set("battery", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Alternator</label>
                  <input className="kanchira-input" value={form.alternator} onChange={(e) => set("alternator", e.target.value)} />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: "12px", fontSize: "12px", fontWeight: 500, color: "#374151" }}>
                <label className="flex items-center gap-2"><input type="checkbox" checked={form.abs} onChange={(e) => set("abs", e.target.checked)} /> ABS</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={form.rearViewCamera} onChange={(e) => set("rearViewCamera", e.target.checked)} /> Rear View Camera</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={form.tubelessTyres} onChange={(e) => set("tubelessTyres", e.target.checked)} /> Tubeless Tyres</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={form.firstAidKit} onChange={(e) => set("firstAidKit", e.target.checked)} /> First Aid Kit</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={form.emergencyExit} onChange={(e) => set("emergencyExit", e.target.checked)} /> Emergency Exit</label>
              </div>
            </div>

            <div className="flex justify-between mt-5">
              <button type="button" onClick={() => setStep(4)} className="px-4 py-2 rounded text-xs font-semibold border border-gray-300 bg-white cursor-pointer">
                Back
              </button>
              <button type="button" onClick={() => setStep(6)} className="px-5 py-2 rounded text-xs font-semibold text-white cursor-pointer border-0" style={{ backgroundColor: "#1e3a8a" }}>
                Save &amp; Next
              </button>
            </div>
          </div>
        )}

        {/* STEP 6: Media, Dimensions, Compliance & Publish */}
        {step === 6 && (
          <div className="space-y-5">
            {/* Media Upload */}
            <div className="bg-white rounded-lg border border-blue-200 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-[#1e3a8a] mb-3">Media Upload</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "16px" }}>
                <label className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center cursor-pointer hover:border-[#1e3a8a]">
                  <p className="text-xs font-semibold text-gray-700 mb-1">Featured Image *</p>
                  <p className="text-[11px] text-gray-400">Click to upload (JPG/PNG)</p>
                  <input type="file" accept="image/*" hidden onChange={handleImageFile("featuredImage")} />
                  {form.featuredImage && <img src={form.featuredImage} alt="Featured" className="mt-2 h-20 mx-auto rounded object-cover" />}
                </label>
                <label className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center cursor-pointer hover:border-[#1e3a8a]">
                  <p className="text-xs font-semibold text-gray-700 mb-1">Interior Gallery ({form.interiorGallery.length})</p>
                  <p className="text-[11px] text-gray-400">Click to upload multiple</p>
                  <input type="file" accept="image/*" multiple hidden onChange={handleImageFile("interiorGallery", true)} />
                </label>
                <label className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center cursor-pointer hover:border-[#1e3a8a]">
                  <p className="text-xs font-semibold text-gray-700 mb-1">Exterior Gallery ({form.exteriorGallery.length})</p>
                  <p className="text-[11px] text-gray-400">Click to upload multiple</p>
                  <input type="file" accept="image/*" multiple hidden onChange={handleImageFile("exteriorGallery", true)} />
                </label>
              </div>
            </div>

            {/* Physical Dimensions */}
            <div className="bg-white rounded-lg border border-blue-200 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-[#1e3a8a] mb-3">Physical Dimensions</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "16px" }}>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Wheelbase (mm)</label>
                  <input className="kanchira-input" placeholder="5340" value={form.wheelbase} onChange={(e) => set("wheelbase", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Overall Length (mm)</label>
                  <input className="kanchira-input" placeholder="10800" value={form.overallLength} onChange={(e) => set("overallLength", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Front Overhang (mm)</label>
                  <input className="kanchira-input" placeholder="1820" value={form.frontOverhang} onChange={(e) => set("frontOverhang", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Rear Overhang (mm)</label>
                  <input className="kanchira-input" placeholder="3210" value={form.rearOverhang} onChange={(e) => set("rearOverhang", e.target.value)} />
                </div>
              </div>
            </div>

            {/* Carrier & Admin Verification Flow */}
            <div className="bg-white rounded-lg border border-blue-200 p-5 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-[#1e3a8a]">
                Carrier &amp; Admin Verification Flow
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "16px" }}>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">RC Status</label>
                  <select className="kanchira-input" value={form.rcStatus} onChange={(e) => set("rcStatus", e.target.value)}>
                    <option value="Valid">Valid</option>
                    <option value="Pending">Pending</option>
                    <option value="Expired">Expired</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Fitness / Permit / Insurance Validity</label>
                  <input type="date" className="kanchira-input" value={form.fitnessValidity} onChange={(e) => set("fitnessValidity", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Verification Status</label>
                  <select className="kanchira-input" value={form.verificationStatus} onChange={(e) => set("verificationStatus", e.target.value)}>
                    <option value="Pending Admin">Pending Admin</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Account &amp; Branch Mapping</label>
                  <div className="flex gap-2">
                    <select className="kanchira-input" value={form.accountType} onChange={(e) => set("accountType", e.target.value)}>
                      <option value="Primary">Primary</option>
                      <option value="Secondary">Secondary (Non-GST)</option>
                    </select>
                    <input className="kanchira-input" placeholder="City" value={form.branchCity} onChange={(e) => set("branchCity", e.target.value)} />
                  </div>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: "16px" }}>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Base Fare (₹)</label>
                  <input type="number" className="kanchira-input" value={form.baseFare} onChange={(e) => set("baseFare", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Per-Km Rate (₹)</label>
                  <input type="number" className="kanchira-input" value={form.perKmRate} onChange={(e) => set("perKmRate", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Per-Day Rate (₹)</label>
                  <input type="number" className="kanchira-input" value={form.perDayRate} onChange={(e) => set("perDayRate", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Advance / Deposit (₹)</label>
                  <input type="number" className="kanchira-input" value={form.advanceDeposit} onChange={(e) => set("advanceDeposit", e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Booking Approval Routing</label>
                  <input className="kanchira-input" readOnly value={form.bookingRouting} />
                </div>
              </div>
            </div>

            {/* Approval & Finalize */}
            <div className="bg-white rounded-lg border border-blue-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <label className="flex items-center gap-2 text-xs font-medium text-gray-700">
                <input
                  type="checkbox"
                  checked={form.acceptTerms}
                  onChange={(e) => set("acceptTerms", e.target.checked)}
                />
                Accept Terms and Conditions &amp; Compliance Checks
              </label>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(5)}
                  className="px-4 py-2 rounded text-xs font-semibold border border-gray-300 bg-white cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleSubmit(true)}
                  className="px-5 py-2 rounded text-xs font-semibold text-white cursor-pointer border-0"
                  style={{ backgroundColor: "#1e3a8a" }}
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  disabled={loading || !form.acceptTerms}
                  onClick={() => handleSubmit(false)}
                  className="px-5 py-2 rounded text-xs font-semibold text-gray-900 cursor-pointer border-0 disabled:opacity-50"
                  style={{ backgroundColor: "#3b82f6" }}
                >
                  {loading ? "Publishing..." : "Publish Product"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
