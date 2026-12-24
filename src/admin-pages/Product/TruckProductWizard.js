import React, { useState, useRef } from "react";
import VehicleSelector from "./VehicleSelector";

const TRUCK_SEGMENTS = [
  "Mini Truck / SCV (< 3.5T)",
  "Pickup Truck",
  "LCV (3.5T - 7.5T)",
  "ICV (7.5T - 16T)",
  "M&HCV Haulage (16T - 49T)",
  "Tipper / Dumper",
  "Tractor-Trailer (Prime Mover)",
  "Bulker / Tanker / Transit Mixer",
  "Reefer / Cold-Chain Truck",
];

const FUEL_TYPES = ["Diesel", "CNG", "LNG", "Electric (EV)"];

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

export default function TruckProductWizard({ activeStep, onStepChange, categories = [], subCategories = [], vehicleType, onVehicleTypeChange, onSubmitProduct, initialData, isEdit }) {
  const [internalStep, setInternalStep] = useState(0);
  const step = typeof activeStep === "number" ? Math.max(0, activeStep - 1) : internalStep;
  const setStep = (next) => {
    const resolved = typeof next === "function" ? next(step) : next;
    if (onStepChange) onStepChange(resolved + 1);
    else setInternalStep(resolved);
  };


  const [data, setData] = useState({
    vehicleType: vehicleType || "trucks / lorries",
    categoryId: "",
    subCategoryId: "",
    brandName: "",
    subCategory: "M&HCV Haulage (16T - 49T)",
    fuelType: "Diesel",
    // Step 1
    brandModel: "",
    name: "",
    priceMin: "",
    priceMax: "",
    onRoadPrice: "",
    startingEmi: "",
    warranty: "",
    cargoApplication: "",
    // Step 2
    gvw: "",
    payload: "",
    kerbWeight: "",
    axleConfig: "",
    tyreCount: "",
    deckLengthOrTipper: "",
    mileage: "",
    fuelAndAdblue: "",
    gradeability: "",
    // Step 3
    engineModel: "",
    displacementCylinders: "",
    maxPower: "",
    maxTorque: "",
    gearbox: "",
    clutchType: "",
    axleType: "",
    frontSuspension: "",
    rearSuspension: "",
    dimensionsLwh: "",
    wheelbase: "",
    groundClearanceTurning: "",
    // Step 4
    cabinType: "",
    tiltMechanism: "",
    cabinHvac: "",
    loadBodyStyles: "",
    driveModes: "",
    driverSeat: "",
    steeringCruise: "",
    instrumentInfotainment: "",
    // Step 5
    serviceParkingBrakes: "",
    absEsc: "",
    auxiliaryBrake: "",
    hillStartDiffLock: "",
    fleetTelematics: "",
    driverSafetyReverse: "",
    // Step 6
    exteriorImages: [],
    sideProfileImages: [],
    interiorImages: [],
    variants: [{ name: "", gvwGearbox: "", price: "" }],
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

  const buildTruckProductPayload = (d) => {
    const outsideExterior = toUrlList(d.exteriorImages);
    const sideProfileAndLoadDeck = toUrlList(d.sideProfileImages);
    const cabinInterior = toUrlList(d.interiorImages);
    const allPhotos = [...outsideExterior, ...sideProfileAndLoadDeck, ...cabinInterior];
    const numericMinPrice = Number(String(d.priceMin || "0").replace(/[^0-9.]/g, "")) || 0;

    return {
      ...d,
      price: numericMinPrice,
      name: d.name,
      description: `${d.brandName || ""} ${d.name || ""}${d.cargoApplication ? ` - ${d.cargoApplication}` : ""}`.trim(),
      vehicleType: d.vehicleType || "trucks / lorries",
      categoryId: d.categoryId,
      subcategoryId: d.subCategoryId,
      brand: d.brandName,
      tags: [d.vehicleType, d.subCategory, d.fuelType, d.axleConfig, d.cargoApplication, d.gvw].filter(Boolean),
      speciality: "None",
      image: allPhotos[0] || d.image || "",
      galleryImages: allPhotos,
      categorizedImages: {
        outsideExterior,
        sideProfileAndLoadDeck,
        cabinInterior,
      },
      pricing: {
        exShowroomMin: d.priceMin,
        exShowroomMax: d.priceMax,
        onRoadEstimate: d.onRoadPrice,
        startingEmi: d.startingEmi,
        warranty: d.warranty,
        primaryCargoApplication: d.cargoApplication,
      },
      specifications: {
        payloadGvwAndAxle: {
          grossVehicleWeight: d.gvw,
          ratedPayloadCapacity: d.payload,
          kerbChassisWeight: d.kerbWeight,
          axleConfiguration: d.axleConfig,
          numberOfTyres: d.tyreCount,
          cargoDeckLengthOrTipperVolume: d.deckLengthOrTipper,
          overallMileageOrEvRange: d.mileage,
          fuelTankAdBlueOrBatteryCapacity: d.fuelAndAdblue,
          maxGradeability: d.gradeability,
        },
        engineGearboxSuspensionAndDimensions: {
          engineOrMotorModel: d.engineModel,
          engineDisplacementAndCylinders: d.displacementCylinders,
          maxPower: d.maxPower,
          maxTorque: d.maxTorque,
          gearboxAndCrawlerSpeeds: d.gearbox,
          clutchTypeAndDiameter: d.clutchType,
          frontAndRearAxleType: d.axleType,
          frontSuspension: d.frontSuspension,
          rearSuspension: d.rearSuspension,
          overallLengthWidthHeight: d.dimensionsLwh,
          wheelbase: d.wheelbase,
          groundClearanceAndTurningRadius: d.groundClearanceTurning,
        },
        cabinComfortAndLoadBody: {
          cabinType: d.cabinType,
          tiltableCabinMechanism: d.tiltMechanism,
          cabinHvac: d.cabinHvac,
          availableLoadBodyStyles: d.loadBodyStyles,
          loadBasedDriveModes: d.driveModes,
          driverSeatAndSeatingCapacity: d.driverSeat,
          steeringAndCruiseControl: d.steeringCruise,
          instrumentDisplayAndInfotainment: d.instrumentInfotainment,
        },
        brakingTelematicsAndSafety: {
          serviceAndParkingBrakes: d.serviceParkingBrakes,
          absAndElectronicStability: d.absEsc,
          auxiliaryOrExhaustBrake: d.auxiliaryBrake,
          hillStartAidAndDifferentialLock: d.hillStartDiffLock,
          fleetTelematicsAndGps: d.fleetTelematics,
          driverSafetyAndReverseAssist: d.driverSafetyReverse,
        },
      },
      variants: (Array.isArray(d.variants) ? d.variants : [])
        .filter((v) => v && (v.name || v.variantOrDeckLength || v.gvwGearbox || v.gvwOrGearbox || v.price || v.exShowroomPrice))
        .map((v) => ({
          variantOrDeckLength: v.variantOrDeckLength || v.name || "",
          gvwOrGearbox: v.gvwOrGearbox || v.gvwGearbox || "",
          exShowroomPrice: v.exShowroomPrice || String(v.price || ""),
          color: v.color || v.variantOrDeckLength || v.name || "Standard",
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
      slug: String(d.name || "truck")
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
    else if (onSubmitProduct) onSubmitProduct(buildTruckProductPayload(data));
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
              <Field label="Full Product / Trim Title" required>
                <input className="kanchira-input" required placeholder="e.g., Prima 2830.K 6x4 16 Cu.M Rock Tipper" value={data.name} onChange={(e) => setField("name", e.target.value)} />
              </Field>
              <Field label="Ex-Showroom Min Price">
                <input className="kanchira-input" placeholder="e.g., ₹32.50 Lakh" value={data.priceMin} onChange={(e) => setField("priceMin", e.target.value)} />
              </Field>
              <Field label="Ex-Showroom Max Price">
                <input className="kanchira-input" placeholder="e.g., ₹38.00 Lakh" value={data.priceMax} onChange={(e) => setField("priceMax", e.target.value)} />
              </Field>
              <Field label="On-Road Price Estimate">
                <input className="kanchira-input" placeholder="e.g., ₹36.80 – 42.50 Lakh" value={data.onRoadPrice} onChange={(e) => setField("onRoadPrice", e.target.value)} />
              </Field>
              <Field label="Starting Monthly EMI">
                <input className="kanchira-input" placeholder="e.g., ₹64,500 / month" value={data.startingEmi} onChange={(e) => setField("startingEmi", e.target.value)} />
              </Field>
              <Field label="Standard Warranty">
                <input className="kanchira-input" placeholder="e.g., 6 Years / 6,00,000 km" value={data.warranty} onChange={(e) => setField("warranty", e.target.value)} />
              </Field>
              <Field label="Primary Cargo Application">
                <input className="kanchira-input" placeholder="e.g., Mining & Construction / Market Load" value={data.cargoApplication} onChange={(e) => setField("cargoApplication", e.target.value)} />
              </Field>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#3E130E]">2. Payload, GVW &amp; Axle Specs</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Gross Vehicle Weight — GVW / GCW (kg)">
                <input className="kanchira-input" placeholder="e.g., 28,000 kg or 55,000 kg GCW" value={data.gvw} onChange={(e) => setField("gvw", e.target.value)} />
              </Field>
              <Field label="Rated Payload Capacity (kg)">
                <input className="kanchira-input" placeholder="e.g., 18,500 kg" value={data.payload} onChange={(e) => setField("payload", e.target.value)} />
              </Field>
              <Field label="Kerb / Unladen Chassis Weight (kg)">
                <input className="kanchira-input" placeholder="e.g., 9,500 kg" value={data.kerbWeight} onChange={(e) => setField("kerbWeight", e.target.value)} />
              </Field>
              <Field label="Axle Configuration">
                <input className="kanchira-input" placeholder="e.g., 4x2 / 6x2 / 6x4 / 8x2 / 8x4 / 10x2" value={data.axleConfig} onChange={(e) => setField("axleConfig", e.target.value)} />
              </Field>
              <Field label="Number of Tyres">
                <input className="kanchira-input" placeholder="e.g., 10 + 1 Spare (295/90 R20 16PR)" value={data.tyreCount} onChange={(e) => setField("tyreCount", e.target.value)} />
              </Field>
              <Field label="Cargo Deck Length (ft) / Tipper Volume">
                <input className="kanchira-input" placeholder="e.g., 22 ft HSD or 16 Cu.M Rock Body" value={data.deckLengthOrTipper} onChange={(e) => setField("deckLengthOrTipper", e.target.value)} />
              </Field>
              <Field label="Overall Mileage (kmpl) / EV Range (km)">
                <input className="kanchira-input" placeholder="e.g., 4.5 kmpl or 220 km per charge" value={data.mileage} onChange={(e) => setField("mileage", e.target.value)} />
              </Field>
              <Field label="Fuel Tank + AdBlue / Battery Capacity">
                <input className="kanchira-input" placeholder="e.g., 365L Diesel + 60L DEF or 250 kWh" value={data.fuelAndAdblue} onChange={(e) => setField("fuelAndAdblue", e.target.value)} />
              </Field>
              <Field label="Max Gradeability (%)">
                <input className="kanchira-input" placeholder="e.g., 26% Haulage / 42% Tipper" value={data.gradeability} onChange={(e) => setField("gradeability", e.target.value)} />
              </Field>
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 2 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#3E130E]">3. Engine, Gearbox, Suspension &amp; Dimensions</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Engine / Motor Model">
                <input className="kanchira-input" placeholder="e.g., Cummins ISBe 6.7L 6-Cyl CRS BS6 Ph-2" value={data.engineModel} onChange={(e) => setField("engineModel", e.target.value)} />
              </Field>
              <Field label="Engine Displacement (cc) & Cylinders">
                <input className="kanchira-input" placeholder="e.g., 6700 cc, 6 Cylinders" value={data.displacementCylinders} onChange={(e) => setField("displacementCylinders", e.target.value)} />
              </Field>
              <Field label="Max Power (HP / kW @ RPM)">
                <input className="kanchira-input" placeholder="e.g., 300 HP @ 2200 rpm" value={data.maxPower} onChange={(e) => setField("maxPower", e.target.value)} />
              </Field>
              <Field label="Max Torque (Nm @ RPM)">
                <input className="kanchira-input" placeholder="e.g., 1100 Nm @ 1100–1700 rpm" value={data.maxTorque} onChange={(e) => setField("maxTorque", e.target.value)} />
              </Field>
              <Field label="Gearbox & Crawler Speeds">
                <input className="kanchira-input" placeholder="e.g., 9-Speed Range / 6-Speed / 12-Speed AMT" value={data.gearbox} onChange={(e) => setField("gearbox", e.target.value)} />
              </Field>
              <Field label="Clutch Type & Diameter">
                <input className="kanchira-input" placeholder="e.g., 430mm Single Plate Dry Organic" value={data.clutchType} onChange={(e) => setField("clutchType", e.target.value)} />
              </Field>
              <Field label="Front & Rear Axle Type">
                <input className="kanchira-input" placeholder="e.g., Forged I-Beam / Banjo Single Reduction" value={data.axleType} onChange={(e) => setField("axleType", e.target.value)} />
              </Field>
              <Field label="Front Suspension">
                <input className="kanchira-input" placeholder="e.g., Parabolic Leaf Spring with Shock Absorbers" value={data.frontSuspension} onChange={(e) => setField("frontSuspension", e.target.value)} />
              </Field>
              <Field label="Rear Suspension">
                <input className="kanchira-input" placeholder="e.g., Heavy-Duty Bogie / Semi-Elliptical" value={data.rearSuspension} onChange={(e) => setField("rearSuspension", e.target.value)} />
              </Field>
              <Field label="Overall Length x Width x Height (mm)">
                <input className="kanchira-input" placeholder="e.g., 8450 x 2490 x 2960 mm" value={data.dimensionsLwh} onChange={(e) => setField("dimensionsLwh", e.target.value)} />
              </Field>
              <Field label="Wheelbase (mm)">
                <input className="kanchira-input" placeholder="e.g., 3880 mm / 4580 mm / 5500 mm" value={data.wheelbase} onChange={(e) => setField("wheelbase", e.target.value)} />
              </Field>
              <Field label="Ground Clearance & Turning Radius">
                <input className="kanchira-input" placeholder="e.g., 260 mm GC / 9.2 m Turning Radius" value={data.groundClearanceTurning} onChange={(e) => setField("groundClearanceTurning", e.target.value)} />
              </Field>
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {step === 3 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#3E130E]">4. Cabin, Comfort &amp; Load Body Options</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Cabin Type">
                <input className="kanchira-input" placeholder="e.g., Sleeper Cabin / Day Cabin" value={data.cabinType} onChange={(e) => setField("cabinType", e.target.value)} />
              </Field>
              <Field label="Tiltable Cabin Mechanism">
                <input className="kanchira-input" placeholder="e.g., Hydraulic Tiltable Cabin" value={data.tiltMechanism} onChange={(e) => setField("tiltMechanism", e.target.value)} />
              </Field>
              <Field label="Cabin HVAC / Air Conditioning">
                <input className="kanchira-input" placeholder="e.g., Factory-Fitted AC + Heater + Blower" value={data.cabinHvac} onChange={(e) => setField("cabinHvac", e.target.value)} />
              </Field>
              <Field label="Available Load Body Styles">
                <input className="kanchira-input" placeholder="e.g., CBC, FSD, HSD, Closed Container, Tipper" value={data.loadBodyStyles} onChange={(e) => setField("loadBodyStyles", e.target.value)} />
              </Field>
              <Field label="Load-Based Drive / Fuel Modes">
                <input className="kanchira-input" placeholder="e.g., Light / Medium / Heavy Fuel Coaching" value={data.driveModes} onChange={(e) => setField("driveModes", e.target.value)} />
              </Field>
              <Field label="Driver Seat & Seating Capacity">
                <input className="kanchira-input" placeholder="e.g., Pneumatic Air-Suspended Seat (D + 2)" value={data.driverSeat} onChange={(e) => setField("driverSeat", e.target.value)} />
              </Field>
              <Field label="Steering & Cruise Control">
                <input className="kanchira-input" placeholder="e.g., Hydraulic Power Tilt & Telescopic + Cruise" value={data.steeringCruise} onChange={(e) => setField("steeringCruise", e.target.value)} />
              </Field>
              <Field label="Instrument Display & Infotainment">
                <input className="kanchira-input" placeholder="e.g., Digital Multi-Info LCD + Bluetooth" value={data.instrumentInfotainment} onChange={(e) => setField("instrumentInfotainment", e.target.value)} />
              </Field>
            </div>
          </div>
        )}

        {/* STEP 5 */}
        {step === 4 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#3E130E]">5. Braking, Fleet Telematics &amp; Safety</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Service & Parking Brakes">
                <input className="kanchira-input" placeholder="e.g., Dual-Circuit Full Air S-Cam + Spring" value={data.serviceParkingBrakes} onChange={(e) => setField("serviceParkingBrakes", e.target.value)} />
              </Field>
              <Field label="ABS & Electronic Stability">
                <input className="kanchira-input" placeholder="e.g., Standard ABS + EBD + ESC" value={data.absEsc} onChange={(e) => setField("absEsc", e.target.value)} />
              </Field>
              <Field label="Auxiliary / Exhaust Brake">
                <input className="kanchira-input" placeholder="e.g., Engine Exhaust Brake + Jake Brake" value={data.auxiliaryBrake} onChange={(e) => setField("auxiliaryBrake", e.target.value)} />
              </Field>
              <Field label="Hill Start Aid & Differential Lock">
                <input className="kanchira-input" placeholder="e.g., Hill Hold + Inter-Axle & Inter-Wheel Lock" value={data.hillStartDiffLock} onChange={(e) => setField("hillStartDiffLock", e.target.value)} />
              </Field>
              <Field label="Fleet Telematics & GPS">
                <input className="kanchira-input" placeholder="e.g., AIS-140 GPS, Fleet Edge / i-Alert" value={data.fleetTelematics} onChange={(e) => setField("fleetTelematics", e.target.value)} />
              </Field>
              <Field label="Driver Safety & Reverse Assist">
                <input className="kanchira-input" placeholder="e.g., Drowsiness Alert, 3-Point Belts, Camera" value={data.driverSafetyReverse} onChange={(e) => setField("driverSafetyReverse", e.target.value)} />
              </Field>
            </div>
          </div>
        )}

        {/* STEP 6 */}
        {step === 5 && (
          <div className="space-y-6">
            <h3 className="text-base font-bold text-[#3E130E]">6. Drag-and-Drop Photos, Variants &amp; Extra Specs</h3>

            <ImageDropzoneSection
              title="Outside / Exterior Images (Front 3/4, Grille, Rear View, Tipper Raised)"
              images={data.exteriorImages}
              onAddFiles={(urls) => setField("exteriorImages", [...data.exteriorImages, ...urls])}
              onRemove={(idx) => removeListItem("exteriorImages", idx)}
            />

            <ImageDropzoneSection
              title="Side Profile & Load Deck Images (Left Side, Right Side, Axle & Deck Length)"
              images={data.sideProfileImages}
              onAddFiles={(urls) => setField("sideProfileImages", [...data.sideProfileImages, ...urls])}
              onRemove={(idx) => removeListItem("sideProfileImages", idx)}
            />

            <ImageDropzoneSection
              title="Cabin / Interior Images (Dashboard Cockpit, Sleeper Berth, Instrument Cluster)"
              images={data.interiorImages}
              onAddFiles={(urls) => setField("interiorImages", [...data.interiorImages, ...urls])}
              onRemove={(idx) => removeListItem("interiorImages", idx)}
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold">Truck Variants &amp; Prices</label>
                <button type="button" onClick={() => addListItem("variants", { name: "", gvwGearbox: "", price: "" })} className="text-xs font-bold text-[#5C1414] cursor-pointer">+ Add Variant</button>
              </div>
              {data.variants.map((v, idx) => (
                <div key={idx} className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input className="kanchira-input" placeholder="Variant / Deck Length" value={v.name} onChange={(e) => updateListItem("variants", idx, { ...v, name: e.target.value })} />
                  <input className="kanchira-input" placeholder="GVW / Gearbox" value={v.gvwGearbox} onChange={(e) => updateListItem("variants", idx, { ...v, gvwGearbox: e.target.value })} />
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
            {step === 5 ? (isEdit ? "Update Truck" : "Publish Truck") : "Save & Next"}
          </button>
        </div>
      </form>
    </div>
  );
}
