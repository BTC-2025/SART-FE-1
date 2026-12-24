import React, { useState, useRef } from "react";
import VehicleSelector from "./VehicleSelector";

const BIKE_CATEGORIES = [
  "Commuter Bike",
  "Cruiser / Retro",
  "Sports Bike",
  "Naked Streetfighter",
  "Adventure / Tourer",
  "Petrol Scooter",
  "Electric Scooter (EV)",
  "Electric Motorcycle (EV)",
];

const FUEL_TYPES = ["Petrol", "Electric (EV)", "CNG + Petrol Dual"];

const DETAIL_TABS = [
  "Basic Information",
  "Engine",
  "Performance",
  "Ride & Control",
  "Dimensions",
  "Comfort",
  "Interior",
  "Exterior",
  "Safety",
  "ADAS",
  "Advance Internet",
  "Entertainment",
];

function Field({ label, required, children }) {
  return (
    <div>
      <label className="block text-[11px] font-bold uppercase tracking-wide text-[#3E130E] mb-1.5">
        {label} {required && <span className="text-red-600">*</span>}
      </label>
      {children}
    </div>
  );
}

function ImageDropzoneSection({ title, images, onAddFiles, onRemove }) {
  const inputRef = useRef(null);

  const handleFiles = (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;
    Promise.all(
      files.map(
        (file) =>
          new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.readAsDataURL(file);
          })
      )
    ).then((urls) => onAddFiles(urls.filter(Boolean)));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-[#3E130E]">{title}</label>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="text-xs font-bold text-[#5C1414] hover:underline cursor-pointer"
        >
          + Add Image
        </button>
      </div>
      <div className="flex flex-wrap items-start gap-3">
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFiles(e.dataTransfer.files);
          }}
          className="w-full md:w-[340px] h-[116px] border-2 border-dashed border-sky-400 rounded-xl bg-sky-50/40 hover:bg-sky-50 flex flex-col items-center justify-center cursor-pointer transition-colors px-4 text-center"
        >
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center mb-1.5 text-sm font-bold">
            ↑
          </div>
          <p className="text-xs font-bold text-slate-800">Drag files here</p>
          <p className="text-[11px] text-slate-500">PNG, JPG or WEBP • up to 10 MB</p>
        </div>

        {images.filter(Boolean).map((src, idx) => (
          <div
            key={idx}
            className="relative w-[116px] h-[116px] rounded-xl border border-[#E5DEC9] bg-white overflow-hidden shadow-sm flex items-center justify-center"
          >
            <img src={typeof src === "string" ? src : src?.url || ""} alt="" className="w-full h-full object-contain p-1" />
            <button
              type="button"
              onClick={() => onRemove(idx)}
              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-white/90 border border-slate-200 text-red-600 text-xs font-bold flex items-center justify-center hover:bg-red-50 cursor-pointer"
              title="Remove image"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BikeProductWizard({ activeStep, onStepChange, categories = [], subCategories = [], vehicleType, onVehicleTypeChange, onSubmitProduct, initialData, isEdit }) {
  const [internalStep, setInternalStep] = useState(0);
  const step = typeof activeStep === "number" ? Math.max(0, activeStep - 1) : internalStep;
  const setStep = (next) => {
    const resolved = typeof next === "function" ? next(step) : next;
    if (onStepChange) onStepChange(resolved + 1);
    else setInternalStep(resolved);
  };


  const [data, setData] = useState({
    vehicleType: vehicleType || "bikes & scooters",
    categoryId: "",
    subCategoryId: "",
    brandName: "",
    subCategory: "Commuter Bike",
    fuelType: "Petrol",
    // Step 1
    brandModel: "",
    name: "",
    priceMin: "",
    priceMax: "",
    onRoadPrice: "",
    startingEmi: "",
    warranty: "",
    launchStatus: "",
    // Step 2
    displacement: "",
    mileage: "",
    maxPower: "",
    maxTorque: "",
    kerbWeight: "",
    seatHeight: "",
    fuelTankOrBoot: "",
    topSpeed: "",
    accelerationOrCharge: "",
    // Step 3
    engineType: "",
    boreStrokeRatio: "",
    coolingSystem: "",
    fuelDeliveryNorm: "",
    transmission: "",
    clutchType: "",
    chassisType: "",
    frontSuspension: "",
    rearSuspension: "",
    groundClearanceWheelbase: "",
    // Step 4
    consoleType: "",
    navigationBluetooth: "",
    lightingSetup: "",
    ridingModes: "",
    chargingKeyless: "",
    seatPillionComfort: "",
    // Step 5
    absBraking: "",
    frontBrake: "",
    rearBrake: "",
    tyreSize: "",
    wheelTyreType: "",
    riderAidsSafety: "",
    // Step 6
    exteriorImages: [],
    sideProfileImages: [],
    interiorImages: [],
    variants: [{ name: "", brakesConsole: "", price: "" }],
    extraSpecs: [{ tab: "Basic Information", key: "", value: "" }],
    publishStatus: "Published",
  });

  React.useEffect(() => {
    if (initialData && typeof initialData === "object") {
      setData((prev) => ({
        ...prev,
        ...initialData,
        vehicleType: initialData.vehicleType || prev.vehicleType,
        variants: Array.isArray(initialData.variants) && initialData.variants.length ? initialData.variants : prev.variants,
        extraSpecs: Array.isArray(initialData.extraSpecs) && initialData.extraSpecs.length ? initialData.extraSpecs : prev.extraSpecs,
      }));
    }
  }, [initialData]);

  const setField = (k, v) => setData((p) => ({ ...p, [k]: v }));

  // Vehicle Type -> Brand -> Model changes (also tells the page which wizard to show)
  const applyVehicle = (patch) => {
    setData((p) => ({ ...p, ...patch }));
    if (patch.vehicleType !== undefined && onVehicleTypeChange) onVehicleTypeChange(patch.vehicleType);
  };

  const addListItem = (field, emptyVal) => {
    setData((p) => ({ ...p, [field]: [...p[field], emptyVal] }));
  };

  const updateListItem = (field, idx, val) => {
    setData((p) => {
      const next = [...p[field]];
      next[idx] = val;
      return { ...p, [field]: next };
    });
  };

  const removeListItem = (field, idx) => {
    setData((p) => ({
      ...p,
      [field]: p[field].filter((_, i) => i !== idx),
    }));
  };

  const toUrlList = (arr) =>
    Array.isArray(arr)
      ? arr.map((item) => (typeof item === "string" ? item : item?.url || "")).filter(Boolean)
      : [];

  const buildBikeProductPayload = (d) => {
    const outsideThreeQuarter = toUrlList(d.exteriorImages);
    const sideProfile = toUrlList(d.sideProfileImages);
    const cockpitCloseUp = toUrlList(d.interiorImages);
    const allPhotos = [...outsideThreeQuarter, ...sideProfile, ...cockpitCloseUp];
    const minPriceNum = Number(String(d.priceMin || "0").replace(/[^0-9.]/g, "")) || 0;
    const maxPriceNum = Number(String(d.priceMax || "0").replace(/[^0-9.]/g, "")) || 0;

    return {
      ...d,
      price: minPriceNum,
      name: d.name,
      description: `${d.brandName || ""} ${d.name || ""}${d.launchStatus ? ` - ${d.launchStatus}` : ""}`.trim(),
      vehicleType: d.vehicleType || "bikes & scooters",
      categoryId: d.categoryId,
      subcategoryId: d.subCategoryId,
      brand: d.brandName,
      tags: [d.vehicleType, d.subCategory, d.fuelType, d.absBraking].filter(Boolean),
      speciality: "None",
      image: allPhotos[0] || d.image || "",
      galleryImages: allPhotos,
      categorizedImages: {
        outsideThreeQuarter,
        sideProfile,
        cockpitCloseUp,
      },
      pricing: {
        exShowroomMin: minPriceNum || d.priceMin,
        exShowroomMax: maxPriceNum || d.priceMax,
        onRoadEstimate: d.onRoadPrice,
        startingEmi: d.startingEmi,
        warranty: d.warranty,
        launchStatus: d.launchStatus,
      },
      specifications: {
        performanceAndDimensions: {
          engineDisplacementOrBattery: d.displacement,
          mileageOrRange: d.mileage,
          maxPower: d.maxPower,
          maxTorque: d.maxTorque,
          kerbWeight: d.kerbWeight,
          seatHeight: d.seatHeight,
          fuelTankOrBootCapacity: d.fuelTankOrBoot,
          topSpeed: d.topSpeed,
          accelerationOrChargingTime: d.accelerationOrCharge,
        },
        engineTransmissionAndChassis: {
          engineOrMotorType: d.engineType,
          boreStrokeAndCompression: d.boreStrokeRatio,
          coolingSystem: d.coolingSystem,
          fuelDeliveryAndEmission: d.fuelDeliveryNorm,
          transmissionGearbox: d.transmission,
          clutchType: d.clutchType,
          chassisFrameType: d.chassisType,
          frontSuspension: d.frontSuspension,
          rearSuspension: d.rearSuspension,
          groundClearanceAndWheelbase: d.groundClearanceWheelbase,
        },
        ergonomicsConsoleAndLighting: {
          instrumentConsoleType: d.consoleType,
          navigationAndBluetooth: d.navigationBluetooth,
          headlampTailAndIndicators: d.lightingSetup,
          ridingModes: d.ridingModes,
          chargingPortAndKeyless: d.chargingKeyless,
          seatAndPillionComfort: d.seatPillionComfort,
        },
        brakesTyresAndSafety: {
          absBrakingSystem: d.absBraking,
          frontBrakeTypeAndSize: d.frontBrake,
          rearBrakeTypeAndSize: d.rearBrake,
          frontAndRearTyreSize: d.tyreSize,
          wheelAndTyreType: d.wheelTyreType,
          electronicRiderAidsAndSafety: d.riderAidsSafety,
        },
      },
      variants: (Array.isArray(d.variants) ? d.variants : [])
        .filter((v) => v && (v.name || v.variantName || v.brakesConsole || v.price || v.exShowroomPrice))
        .map((v) => ({
          variantName: v.variantName || v.name || "",
          brakesOrConsole: v.brakesOrConsole || v.brakesConsole || "",
          exShowroomPrice:
            Number(String(v.exShowroomPrice ?? v.price ?? "0").replace(/[^0-9.]/g, "")) ||
            v.exShowroomPrice ||
            v.price ||
            0,
          color: v.color || v.variantName || v.name || "Standard",
          price: Number(String(v.exShowroomPrice ?? v.price ?? "0").replace(/[^0-9.]/g, "")) || 0,
        })),
      extraSpecs: (Array.isArray(d.extraSpecs) ? d.extraSpecs : [])
        .filter((s) => s && (s.key || s.specName || s.value || s.specValue))
        .map((s) => ({
          tabName: s.tabName || s.tab || "Basic Information",
          specName: s.specName || s.key || "",
          specValue: s.specValue || s.value || "",
        })),
      available: d.publishStatus !== "Draft",
      isDeleted: false,
      slug: String(d.name || "bike")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, ""),
      discountPercentage: 0,
    };
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (step < 5) setStep((s) => s + 1);
    else if (!data.categoryId || !data.subCategoryId || !String(data.name || "").trim()) setStep(0); // brand / model / name missing -> back to step 1
    else if (onSubmitProduct) onSubmitProduct(buildBikeProductPayload(data));
  };

  return (
    <div className="pcm-wrap">
      <form onSubmit={handleNext} className="pcm-card space-y-5">
        {/* STEP 1 */}
        {step === 0 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#3E130E]">1. Category, Sub-Category &amp; Identity</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <VehicleSelector
                categories={categories}
                subCategories={subCategories}
                value={data}
                onChange={applyVehicle}
                labelClassName="block text-xs font-bold mb-1"
              />
              <Field label="Full Product / Variant Title" required>
                <input className="kanchira-input" required placeholder="e.g., Classic 350 Signals Dual-Channel ABS" value={data.name} onChange={(e) => setField("name", e.target.value)} />
              </Field>
              <Field label="Ex-Showroom Min Price">
                <input className="kanchira-input" placeholder="e.g., ₹1,93,080" value={data.priceMin} onChange={(e) => setField("priceMin", e.target.value)} />
              </Field>
              <Field label="Ex-Showroom Max Price">
                <input className="kanchira-input" placeholder="e.g., ₹2,30,000" value={data.priceMax} onChange={(e) => setField("priceMax", e.target.value)} />
              </Field>
              <Field label="On-Road Price Estimate">
                <input className="kanchira-input" placeholder="e.g., ₹2,22,500 – ₹2,65,000" value={data.onRoadPrice} onChange={(e) => setField("onRoadPrice", e.target.value)} />
              </Field>
              <Field label="Starting Monthly EMI">
                <input className="kanchira-input" placeholder="e.g., ₹6,450 / month" value={data.startingEmi} onChange={(e) => setField("startingEmi", e.target.value)} />
              </Field>
              <Field label="Standard Warranty">
                <input className="kanchira-input" placeholder="e.g., 3 Years / 30,000 km (or 8 Yrs Battery)" value={data.warranty} onChange={(e) => setField("warranty", e.target.value)} />
              </Field>
              <Field label="Launch / Availability Status">
                <input className="kanchira-input" placeholder="e.g., Newly Launched / On Sale / Upcoming" value={data.launchStatus} onChange={(e) => setField("launchStatus", e.target.value)} />
              </Field>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#3E130E]">2. Engine CC, Mileage, Weight &amp; Seat Height</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Engine Displacement (cc) / Battery (kWh)">
                <input className="kanchira-input" placeholder="e.g., 349 cc or 4.0 kWh IP67 Battery" value={data.displacement} onChange={(e) => setField("displacement", e.target.value)} />
              </Field>
              <Field label="ARAI Mileage (kmpl) / True Range (km)">
                <input className="kanchira-input" placeholder="e.g., 35 kmpl or 150 km per charge" value={data.mileage} onChange={(e) => setField("mileage", e.target.value)} />
              </Field>
              <Field label="Max Power (PS / kW @ RPM)">
                <input className="kanchira-input" placeholder="e.g., 20.2 PS @ 6100 rpm" value={data.maxPower} onChange={(e) => setField("maxPower", e.target.value)} />
              </Field>
              <Field label="Max Torque (Nm @ RPM)">
                <input className="kanchira-input" placeholder="e.g., 27 Nm @ 4000 rpm" value={data.maxTorque} onChange={(e) => setField("maxTorque", e.target.value)} />
              </Field>
              <Field label="Kerb Weight (kg)">
                <input className="kanchira-input" placeholder="e.g., 195 kg" value={data.kerbWeight} onChange={(e) => setField("kerbWeight", e.target.value)} />
              </Field>
              <Field label="Seat Height (mm)">
                <input className="kanchira-input" placeholder="e.g., 805 mm" value={data.seatHeight} onChange={(e) => setField("seatHeight", e.target.value)} />
              </Field>
              <Field label="Fuel Tank Capacity (L) / Under-Seat Boot">
                <input className="kanchira-input" placeholder="e.g., 13 Litres Tank or 32L Under-Seat Boot" value={data.fuelTankOrBoot} onChange={(e) => setField("fuelTankOrBoot", e.target.value)} />
              </Field>
              <Field label="Top Speed (km/h)">
                <input className="kanchira-input" placeholder="e.g., 115 km/h" value={data.topSpeed} onChange={(e) => setField("topSpeed", e.target.value)} />
              </Field>
              <Field label="0–60 km/h Acceleration / Charging Time">
                <input className="kanchira-input" placeholder="e.g., 4.8 sec or 4.5 hrs 0–80% Charge" value={data.accelerationOrCharge} onChange={(e) => setField("accelerationOrCharge", e.target.value)} />
              </Field>
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 2 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#3E130E]">3. Engine, Clutch, Gearbox &amp; Chassis</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Engine / Motor Type">
                <input className="kanchira-input" placeholder="e.g., Single-Cylinder, 4-Stroke, Air-Oil Cooled" value={data.engineType} onChange={(e) => setField("engineType", e.target.value)} />
              </Field>
              <Field label="Bore x Stroke & Compression Ratio">
                <input className="kanchira-input" placeholder="e.g., 72 mm x 85.8 mm • 9.5:1" value={data.boreStrokeRatio} onChange={(e) => setField("boreStrokeRatio", e.target.value)} />
              </Field>
              <Field label="Cooling System">
                <input className="kanchira-input" placeholder="e.g., Air & Oil-Cooled / Liquid-Cooled" value={data.coolingSystem} onChange={(e) => setField("coolingSystem", e.target.value)} />
              </Field>
              <Field label="Fuel Delivery / Emission Norm">
                <input className="kanchira-input" placeholder="e.g., Electronic Fuel Injection (EFI) • BS6 Ph-2" value={data.fuelDeliveryNorm} onChange={(e) => setField("fuelDeliveryNorm", e.target.value)} />
              </Field>
              <Field label="Transmission / Gearbox">
                <input className="kanchira-input" placeholder="e.g., 5-Speed Constant Mesh / CVT Automatic" value={data.transmission} onChange={(e) => setField("transmission", e.target.value)} />
              </Field>
              <Field label="Clutch Type">
                <input className="kanchira-input" placeholder="e.g., Assist & Slipper Clutch / Wet Multi-Plate" value={data.clutchType} onChange={(e) => setField("clutchType", e.target.value)} />
              </Field>
              <Field label="Chassis / Frame Type">
                <input className="kanchira-input" placeholder="e.g., Twin Downtube Spine Frame / Trellis Frame" value={data.chassisType} onChange={(e) => setField("chassisType", e.target.value)} />
              </Field>
              <Field label="Front Suspension">
                <input className="kanchira-input" placeholder="e.g., 41mm Telescopic Forks / USD Forks" value={data.frontSuspension} onChange={(e) => setField("frontSuspension", e.target.value)} />
              </Field>
              <Field label="Rear Suspension">
                <input className="kanchira-input" placeholder="e.g., Twin Tube Emulsion / Monoshock" value={data.rearSuspension} onChange={(e) => setField("rearSuspension", e.target.value)} />
              </Field>
              <Field label="Ground Clearance & Wheelbase (mm)">
                <input className="kanchira-input" placeholder="e.g., 170 mm GC / 1390 mm Wheelbase" value={data.groundClearanceWheelbase} onChange={(e) => setField("groundClearanceWheelbase", e.target.value)} />
              </Field>
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {step === 3 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#3E130E]">4. Ergonomics, Console, Lighting &amp; Connectivity</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Instrument Console Type">
                <input className="kanchira-input" placeholder="e.g., Full-Color TFT with Google Maps" value={data.consoleType} onChange={(e) => setField("consoleType", e.target.value)} />
              </Field>
              <Field label="Navigation & Bluetooth Connectivity">
                <input className="kanchira-input" placeholder="e.g., Turn-by-Turn Tripper, Call/SMS Alerts" value={data.navigationBluetooth} onChange={(e) => setField("navigationBluetooth", e.target.value)} />
              </Field>
              <Field label="Headlamp, Tail Lamp & Indicators">
                <input className="kanchira-input" placeholder="e.g., All-LED Headlamp with DRL, LED Tail" value={data.lightingSetup} onChange={(e) => setField("lightingSetup", e.target.value)} />
              </Field>
              <Field label="Riding Modes">
                <input className="kanchira-input" placeholder="e.g., Eco, Road, Rain, Sport / Off-Road" value={data.ridingModes} onChange={(e) => setField("ridingModes", e.target.value)} />
              </Field>
              <Field label="Charging Port & Keyless Features">
                <input className="kanchira-input" placeholder="e.g., USB Type-C Fast Charger + Smart Key" value={data.chargingKeyless} onChange={(e) => setField("chargingKeyless", e.target.value)} />
              </Field>
              <Field label="Seat & Pillion Comfort">
                <input className="kanchira-input" placeholder="e.g., Split Touring Seat with Pillion Backrest" value={data.seatPillionComfort} onChange={(e) => setField("seatPillionComfort", e.target.value)} />
              </Field>
            </div>
          </div>
        )}

        {/* STEP 5 */}
        {step === 4 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#3E130E]">5. Brakes, ABS, Tyres &amp; Rider Aids</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="ABS / Braking System">
                <input className="kanchira-input" placeholder="e.g., Dual-Channel ABS / Single-Channel / CBS" value={data.absBraking} onChange={(e) => setField("absBraking", e.target.value)} />
              </Field>
              <Field label="Front Brake Type & Disc Size">
                <input className="kanchira-input" placeholder="e.g., 300mm Hydraulic Disc Twin-Piston" value={data.frontBrake} onChange={(e) => setField("frontBrake", e.target.value)} />
              </Field>
              <Field label="Rear Brake Type & Size">
                <input className="kanchira-input" placeholder="e.g., 270mm Disc / 130mm Drum" value={data.rearBrake} onChange={(e) => setField("rearBrake", e.target.value)} />
              </Field>
              <Field label="Front & Rear Tyre Size">
                <input className="kanchira-input" placeholder="e.g., Front: 100/90-19 • Rear: 120/80-18" value={data.tyreSize} onChange={(e) => setField("tyreSize", e.target.value)} />
              </Field>
              <Field label="Wheel & Tyre Type">
                <input className="kanchira-input" placeholder="e.g., Alloy Wheels with Tubeless Tyres" value={data.wheelTyreType} onChange={(e) => setField("wheelTyreType", e.target.value)} />
              </Field>
              <Field label="Electronic Rider Aids & Safety">
                <input className="kanchira-input" placeholder="e.g., TCS, Quickshifter, Side-Stand Cut-Off" value={data.riderAidsSafety} onChange={(e) => setField("riderAidsSafety", e.target.value)} />
              </Field>
            </div>
          </div>
        )}

        {/* STEP 6 */}
        {step === 5 && (
          <div className="space-y-6">
            <h3 className="text-base font-bold text-[#3E130E]">6. Drag-and-Drop Photos, Variants &amp; Extra Specs</h3>

            <ImageDropzoneSection
              title="Outside / Front & Rear 3/4 Images (Front 3/4, Rear 3/4, Headlamp & Exhaust View)"
              images={data.exteriorImages}
              onAddFiles={(urls) => setField("exteriorImages", [...data.exteriorImages, ...urls])}
              onRemove={(idx) => removeListItem("exteriorImages", idx)}
            />

            <ImageDropzoneSection
              title="Side Profile Images (Left Side Profile, Right Side Profile, Alloy & Suspension Stance)"
              images={data.sideProfileImages}
              onAddFiles={(urls) => setField("sideProfileImages", [...data.sideProfileImages, ...urls])}
              onRemove={(idx) => removeListItem("sideProfileImages", idx)}
            />

            <ImageDropzoneSection
              title="Cockpit / Console & Close-Up Images (Digital TFT Console, Fuel Tank, Seat & Under-Seat Boot)"
              images={data.interiorImages}
              onAddFiles={(urls) => setField("interiorImages", [...data.interiorImages, ...urls])}
              onRemove={(idx) => removeListItem("interiorImages", idx)}
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold">Bike / Scooter Variants &amp; Color Prices</label>
                <button type="button" onClick={() => addListItem("variants", { name: "", brakesConsole: "", price: "" })} className="text-xs font-bold text-[#5C1414] cursor-pointer">+ Add Variant</button>
              </div>
              {data.variants.map((v, idx) => (
                <div key={idx} className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input className="kanchira-input" placeholder="Variant / Color Edition" value={v.name} onChange={(e) => updateListItem("variants", idx, { ...v, name: e.target.value })} />
                  <input className="kanchira-input" placeholder="Brakes / Console" value={v.brakesConsole} onChange={(e) => updateListItem("variants", idx, { ...v, brakesConsole: e.target.value })} />
                  <input className="kanchira-input" placeholder="Ex-Showroom Price" value={v.price} onChange={(e) => updateListItem("variants", idx, { ...v, price: e.target.value })} />
                  {data.variants.length > 1 && (
                    <button type="button" onClick={() => removeListItem("variants", idx)} className="px-3 text-xs font-bold text-red-700 cursor-pointer">Remove</button>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold">Extra Specs for All 12 Detail Tabs</label>
                <button type="button" onClick={() => addListItem("extraSpecs", { tab: "Basic Information", key: "", value: "" })} className="text-xs font-bold text-[#5C1414] cursor-pointer">+ Add Extra Spec</button>
              </div>
              {data.extraSpecs.map((spec, idx) => (
                <div key={idx} className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <select className="kanchira-input" value={spec.tab} onChange={(e) => updateListItem("extraSpecs", idx, { ...spec, tab: e.target.value })}>
                    {DETAIL_TABS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  <input className="kanchira-input" placeholder="Spec Name" value={spec.key} onChange={(e) => updateListItem("extraSpecs", idx, { ...spec, key: e.target.value })} />
                  <input className="kanchira-input" placeholder="Spec Value" value={spec.value} onChange={(e) => updateListItem("extraSpecs", idx, { ...spec, value: e.target.value })} />
                  {data.extraSpecs.length > 1 && (
                    <button type="button" onClick={() => removeListItem("extraSpecs", idx)} className="px-3 text-xs font-bold text-red-700 cursor-pointer">Remove</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-between pt-4 border-t border-[#E5DEC9]">
          {step > 0 ? (
            <button type="button" onClick={() => setStep((s) => s - 1)} className="px-4 py-2 rounded-lg border border-[#5C1414] text-[#5C1414] text-sm font-bold cursor-pointer">
              ← Previous
            </button>
          ) : (
            <div />
          )}
          <button type="submit" className="px-6 py-2 rounded-lg bg-[#5C1414] text-white text-sm font-bold cursor-pointer">
            {step === 5 ? (isEdit ? "Update Bike / Scooter" : "Publish Bike / Scooter") : "Save & Next"}
          </button>
        </div>
      </form>
    </div>
  );
}
