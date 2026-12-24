import React, { useState } from "react";
import VehicleSelector from "./VehicleSelector";

const STEPS = [
  "1. Identity & Pricing",
  "2. Headline Specs & Performance",
  "3. Engine, Ride & Dimensions",
  "4. Sunroof, Comfort & Tech",
  "5. Camera, Safety & ADAS",
  "6. Media, Variants & Extra Specs",
];

const BODY_TYPES = [
  "Hatchback",
  "Compact Sedan",
  "Executive Sedan",
  "Micro SUV",
  "Compact SUV",
  "Mid-Size SUV",
  "Full-Size 7-Seater SUV",
  "MUV / MPV",
  "Coupe SUV",
  "Electric SUV",
];

const FUEL_TYPES = [
  "Petrol",
  "Diesel",
  "CNG",
  "Petrol + CNG Dual",
  "Strong Hybrid",
  "Mild Hybrid",
  "Electric (EV)",
];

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
  const inputRef = React.useRef(null);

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

export default function CarProductWizard({ activeStep, onStepChange, categories = [], subCategories = [], vehicleType, onVehicleTypeChange, onSubmitProduct, initialData, isEdit }) {
  const [internalStep, setInternalStep] = useState(0);
  const step = typeof activeStep === "number" ? Math.max(0, activeStep - 1) : internalStep;
  const setStep = (next) => {
    const resolved = typeof next === "function" ? next(step) : next;
    if (onStepChange) onStepChange(resolved + 1);
    else setInternalStep(resolved);
  };


  const [data, setData] = useState({
    vehicleType: vehicleType || "cars & suvs",
    categoryId: "",
    subCategoryId: "",
    category: "Cars & SUVs",
    brandName: "",
    subCategory: "Compact SUV",
    fuelType: "Petrol",
    // Step 1: Identity & Pricing
    brandModel: "",
    name: "",
    priceMin: "",
    priceMax: "",
    onRoadPrice: "",
    startingEmi: "",
    warranty: "",
    launchStatus: "",
    // Step 2: Key Headline Specs & Performance
    displacement: "",
    mileage: "",
    maxPower: "",
    maxTorque: "",
    seatingCapacity: "",
    bootSpace: "",
    fuelTank: "",
    topSpeed: "",
    acceleration: "",
    // Step 3: Engine, Transmission, Ride & Dimensions
    engineCode: "",
    cylindersValves: "",
    aspiration: "",
    emissionStandard: "",
    transmission: "",
    drivetrain: "",
    steeringType: "",
    frontSuspension: "",
    rearSuspension: "",
    tyreWheelSize: "",
    dimensionsLwh: "",
    wheelbase: "",
    groundClearance: "",
    kerbWeight: "",
    // Step 4: Sunroof, Cabin Comfort, Interior, Advance Internet & Entertainment
    sunroofType: "",
    sunroofControls: "",
    seatUpholstery: "",
    ventilatedSeats: "",
    climateControl: "",
    infotainment: "",
    digitalCluster: "",
    carPlayAndroidAuto: "",
    audioSystem: "",
    advanceInternet: "",
    wirelessChargerUsb: "",
    ambientAirPurifier: "",
    // Step 5: Back Camera, Safety, NCAP & ADAS
    backCamera: "",
    parkingSensors: "",
    airbags: "",
    ncapRating: "",
    brakingHardware: "",
    escHillAssist: "",
    adasLevel: "",
    adasFeatures: "",
    tpmsIsofixEpb: "",
    // Step 6: Dynamic Sections
    exteriorImages: [],
    sideProfileImages: [],
    interiorImages: [],
    variants: [{ name: "", transmission: "", price: "" }],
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

  const buildCarProductPayload = (d) => {
    const outsideExterior = toUrlList(d.exteriorImages);
    const sideProfile = toUrlList(d.sideProfileImages);
    const insideInterior = toUrlList(d.interiorImages);
    const allPhotos = [...outsideExterior, ...sideProfile, ...insideInterior];
    const numericMinPrice = Number(String(d.priceMin || "0").replace(/[^0-9.]/g, "")) || 0;

    return {
      ...d,
      price: numericMinPrice,
      name: d.name,
      description: `${d.brandName || ""} ${d.name || ""} (${d.fuelType || "Petrol"})${d.launchStatus ? ` - ${d.launchStatus}` : ""}`.trim(),
      vehicleType: d.vehicleType || "cars & suvs",
      fuelType: d.fuelType || "Petrol",
      categoryId: d.categoryId,
      subcategoryId: d.subCategoryId,
      brand: d.brandName,
      tags: [d.vehicleType, d.subCategory, d.fuelType, d.transmission, d.ncapRating].filter(Boolean),
      speciality: "None",
      image: allPhotos[0] || d.image || "",
      galleryImages: allPhotos,
      categorizedImages: {
        outsideExterior,
        sideProfile,
        insideInterior,
      },
      pricing: {
        exShowroomMin: d.priceMin,
        exShowroomMax: d.priceMax,
        onRoadEstimate: d.onRoadPrice,
        startingEmi: d.startingEmi,
        warranty: d.warranty,
        launchStatus: d.launchStatus,
      },
      specifications: {
        headlineSpecsAndPerformance: {
          engineDisplacementOrBattery: d.displacement,
          mileageOrEvRange: d.mileage,
          maxPower: d.maxPower,
          maxTorque: d.maxTorque,
          seatingCapacityAndRows: d.seatingCapacity,
          bootSpaceVolume: d.bootSpace,
          fuelTankOrChargingTime: d.fuelTank,
          topSpeed: d.topSpeed,
          zeroToHundredAcceleration: d.acceleration,
        },
        engineTransmissionAndDimensions: {
          engineOrMotorCode: d.engineCode,
          cylindersAndValves: d.cylindersValves,
          aspirationOrTurboType: d.aspiration,
          emissionStandard: d.emissionStandard,
          transmissionGearbox: d.transmission,
          drivetrainType: d.drivetrain,
          steeringType: d.steeringType,
          frontSuspension: d.frontSuspension,
          rearSuspension: d.rearSuspension,
          tyreAndAlloyWheelSize: d.tyreWheelSize,
          lengthWidthHeight: d.dimensionsLwh,
          wheelbase: d.wheelbase,
          groundClearance: d.groundClearance,
          kerbWeight: d.kerbWeight,
        },
        sunroofComfortAndInfotainment: {
          sunroofOrConvertibleType: d.sunroofType,
          roofSunroofControls: d.sunroofControls,
          seatUpholsteryAndColor: d.seatUpholstery,
          ventilatedAndPoweredSeats: d.ventilatedSeats,
          climateControlAndRearAc: d.climateControl,
          infotainmentTouchscreen: d.infotainment,
          digitalInstrumentCluster: d.digitalCluster,
          carPlayAndAndroidAuto: d.carPlayAndroidAuto,
          audioAndSpeakerSystem: d.audioSystem,
          connectedTech: d.advanceInternet,
          wirelessChargerAndUsb: d.wirelessChargerUsb,
          ambientLightingAndAirPurifier: d.ambientAirPurifier,
        },
        cameraSafetyAndAdas: {
          backOrSurroundCamera: d.backCamera,
          parkingSensors: d.parkingSensors,
          airbagsCountAndCoverage: d.airbags,
          ncapRating: d.ncapRating,
          brakingHardware: d.brakingHardware,
          electronicStabilityAndHillAssist: d.escHillAssist,
          adasLevel: d.adasLevel,
          adasFeaturesIncluded: d.adasFeatures,
          tpmsIsofixAndParkingBrake: d.tpmsIsofixEpb,
        },
      },
      variants: (Array.isArray(d.variants) ? d.variants : [])
        .filter((v) => v && (v.name || v.variantName || v.transmission || v.price))
        .map((v) => ({
          variantName: v.variantName || v.name || "",
          transmission: v.transmission || "",
          price: Number(String(v.price || "0").replace(/[^0-9.]/g, "")) || 0,
          exShowroomPrice: v.exShowroomPrice || String(v.price || ""),
          color: v.color || v.variantName || v.name || "Standard",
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
      slug: String(d.name || "car")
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
    else if (onSubmitProduct) onSubmitProduct(buildCarProductPayload(data));
  };

  return (
    <div className="pcm-wrap">
      <form onSubmit={handleNext} className="pcm-card space-y-5">
        {/* STEP 1: IDENTITY & PRICING */}
        {step === 0 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#3E130E]">1. Category, Identity &amp; Pricing</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <VehicleSelector
                categories={categories}
                subCategories={subCategories}
                value={data}
                onChange={applyVehicle}
                labelClassName="block text-xs font-bold mb-1"
              />
              <Field label="Fuel Type">
                <select className="kanchira-input" value={data.fuelType} onChange={(e) => setField("fuelType", e.target.value)}>
                  {FUEL_TYPES.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </Field>
              <Field label="Full Product / Trim Title" required>
                <input className="kanchira-input" required placeholder="e.g., Creta SX (O) 1.5 Turbo DCT" value={data.name} onChange={(e) => setField("name", e.target.value)} />
              </Field>
              <Field label="Ex-Showroom Min Price">
                <input className="kanchira-input" placeholder="e.g., ₹11.00 Lakh" value={data.priceMin} onChange={(e) => setField("priceMin", e.target.value)} />
              </Field>
              <Field label="Ex-Showroom Max Price">
                <input className="kanchira-input" placeholder="e.g., ₹20.15 Lakh" value={data.priceMax} onChange={(e) => setField("priceMax", e.target.value)} />
              </Field>
              <Field label="On-Road Price Estimate">
                <input className="kanchira-input" placeholder="e.g., ₹12.85 – 23.60 Lakh" value={data.onRoadPrice} onChange={(e) => setField("onRoadPrice", e.target.value)} />
              </Field>
              <Field label="Starting Monthly EMI">
                <input className="kanchira-input" placeholder="e.g., ₹21,499 / month" value={data.startingEmi} onChange={(e) => setField("startingEmi", e.target.value)} />
              </Field>
              <Field label="Standard Warranty">
                <input className="kanchira-input" placeholder="e.g., 3 Years / Unlimited km" value={data.warranty} onChange={(e) => setField("warranty", e.target.value)} />
              </Field>
              <Field label="Launch / Availability Status">
                <input className="kanchira-input" placeholder="e.g., Newly Launched / On Sale" value={data.launchStatus} onChange={(e) => setField("launchStatus", e.target.value)} />
              </Field>
            </div>
          </div>
        )}

        {/* STEP 2: KEY HEADLINE SPECS & PERFORMANCE */}
        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#3E130E]">2. Key Headline Specs &amp; Performance</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Engine Displacement (cc) / Battery Pack (kWh)">
                <input className="kanchira-input" placeholder="e.g., 1482 cc or 65 kWh LFP" value={data.displacement} onChange={(e) => setField("displacement", e.target.value)} />
              </Field>
              <Field label="ARAI Mileage (kmpl) / EV Range (km)">
                <input className="kanchira-input" placeholder="e.g., 18.4 kmpl or 510 km" value={data.mileage} onChange={(e) => setField("mileage", e.target.value)} />
              </Field>
              <Field label="Max Power (bhp / kW @ RPM)">
                <input className="kanchira-input" placeholder="e.g., 158 bhp @ 5500 rpm" value={data.maxPower} onChange={(e) => setField("maxPower", e.target.value)} />
              </Field>
              <Field label="Max Torque (Nm @ RPM)">
                <input className="kanchira-input" placeholder="e.g., 253 Nm @ 1500–3500 rpm" value={data.maxTorque} onChange={(e) => setField("maxTorque", e.target.value)} />
              </Field>
              <Field label="Seating Capacity & Row Config">
                <input className="kanchira-input" placeholder="e.g., 5 Seater or 7 Seater" value={data.seatingCapacity} onChange={(e) => setField("seatingCapacity", e.target.value)} />
              </Field>
              <Field label="Boot Space / Luggage Volume">
                <input className="kanchira-input" placeholder="e.g., 433 Litres" value={data.bootSpace} onChange={(e) => setField("bootSpace", e.target.value)} />
              </Field>
              <Field label="Fuel Tank / Charging Time">
                <input className="kanchira-input" placeholder="e.g., 50 Litres or 40 mins DC" value={data.fuelTank} onChange={(e) => setField("fuelTank", e.target.value)} />
              </Field>
              <Field label="Top Speed">
                <input className="kanchira-input" placeholder="e.g., 195 km/h" value={data.topSpeed} onChange={(e) => setField("topSpeed", e.target.value)} />
              </Field>
              <Field label="0–100 km/h Acceleration">
                <input className="kanchira-input" placeholder="e.g., 8.9 seconds" value={data.acceleration} onChange={(e) => setField("acceleration", e.target.value)} />
              </Field>
            </div>
          </div>
        )}

        {/* STEP 3: ENGINE, TRANSMISSION, RIDE & DIMENSIONS */}
        {step === 2 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#3E130E]">3. Engine, Transmission, Ride &amp; Dimensions</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Engine / Motor Code">
                <input className="kanchira-input" placeholder="e.g., 1.5L Turbo GDi 4-Cyl" value={data.engineCode} onChange={(e) => setField("engineCode", e.target.value)} />
              </Field>
              <Field label="Cylinders & Valves">
                <input className="kanchira-input" placeholder="e.g., 4-Cylinder, 16-Valve DOHC" value={data.cylindersValves} onChange={(e) => setField("cylindersValves", e.target.value)} />
              </Field>
              <Field label="Aspiration / Turbo Type">
                <input className="kanchira-input" placeholder="e.g., Turbocharged / NA" value={data.aspiration} onChange={(e) => setField("aspiration", e.target.value)} />
              </Field>
              <Field label="Emission Standard">
                <input className="kanchira-input" placeholder="e.g., BS6 Phase 2 / EV" value={data.emissionStandard} onChange={(e) => setField("emissionStandard", e.target.value)} />
              </Field>
              <Field label="Transmission / Gearbox">
                <input className="kanchira-input" placeholder="e.g., 7-Speed DCT / 6-Speed AT" value={data.transmission} onChange={(e) => setField("transmission", e.target.value)} />
              </Field>
              <Field label="Drivetrain / Drive Type">
                <input className="kanchira-input" placeholder="e.g., FWD / AWD / 4WD" value={data.drivetrain} onChange={(e) => setField("drivetrain", e.target.value)} />
              </Field>
              <Field label="Steering Type">
                <input className="kanchira-input" placeholder="e.g., Electric Power Steering" value={data.steeringType} onChange={(e) => setField("steeringType", e.target.value)} />
              </Field>
              <Field label="Front Suspension">
                <input className="kanchira-input" placeholder="e.g., McPherson Strut" value={data.frontSuspension} onChange={(e) => setField("frontSuspension", e.target.value)} />
              </Field>
              <Field label="Rear Suspension">
                <input className="kanchira-input" placeholder="e.g., Multi-Link Independent" value={data.rearSuspension} onChange={(e) => setField("rearSuspension", e.target.value)} />
              </Field>
              <Field label="Tyre & Alloy Wheel Size">
                <input className="kanchira-input" placeholder="e.g., 215/60 R17" value={data.tyreWheelSize} onChange={(e) => setField("tyreWheelSize", e.target.value)} />
              </Field>
              <Field label="Length x Width x Height (mm)">
                <input className="kanchira-input" placeholder="e.g., 4330 x 1790 x 1635 mm" value={data.dimensionsLwh} onChange={(e) => setField("dimensionsLwh", e.target.value)} />
              </Field>
              <Field label="Wheelbase (mm)">
                <input className="kanchira-input" placeholder="e.g., 2610 mm" value={data.wheelbase} onChange={(e) => setField("wheelbase", e.target.value)} />
              </Field>
              <Field label="Ground Clearance (mm)">
                <input className="kanchira-input" placeholder="e.g., 190 mm" value={data.groundClearance} onChange={(e) => setField("groundClearance", e.target.value)} />
              </Field>
              <Field label="Kerb Weight (kg)">
                <input className="kanchira-input" placeholder="e.g., 1340 kg" value={data.kerbWeight} onChange={(e) => setField("kerbWeight", e.target.value)} />
              </Field>
            </div>
          </div>
        )}

        {/* STEP 4: SUNROOF, COMFORT, INTERIOR, ADVANCE INTERNET & ENTERTAINMENT */}
        {step === 3 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#3E130E]">4. Sunroof, Comfort, Interior &amp; Entertainment</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Top Open / Sunroof / Convertible Type">
                <input className="kanchira-input" placeholder="e.g., Panoramic Sunroof" value={data.sunroofType} onChange={(e) => setField("sunroofType", e.target.value)} />
              </Field>
              <Field label="Roof / Sunroof Controls">
                <input className="kanchira-input" placeholder="e.g., One-Touch Tilt & Slide" value={data.sunroofControls} onChange={(e) => setField("sunroofControls", e.target.value)} />
              </Field>
              <Field label="Seat Upholstery & Color">
                <input className="kanchira-input" placeholder="e.g., Dual-Tone Leatherette" value={data.seatUpholstery} onChange={(e) => setField("seatUpholstery", e.target.value)} />
              </Field>
              <Field label="Ventilated & Powered Seats">
                <input className="kanchira-input" placeholder="e.g., Front Ventilated + 8-Way" value={data.ventilatedSeats} onChange={(e) => setField("ventilatedSeats", e.target.value)} />
              </Field>
              <Field label="Climate Control & Rear AC">
                <input className="kanchira-input" placeholder="e.g., Dual-Zone Auto + Rear AC" value={data.climateControl} onChange={(e) => setField("climateControl", e.target.value)} />
              </Field>
              <Field label="Infotainment Touchscreen">
                <input className="kanchira-input" placeholder="e.g., 10.25-inch HD" value={data.infotainment} onChange={(e) => setField("infotainment", e.target.value)} />
              </Field>
              <Field label="Digital Instrument Cluster">
                <input className="kanchira-input" placeholder="e.g., 10.25-inch TFT" value={data.digitalCluster} onChange={(e) => setField("digitalCluster", e.target.value)} />
              </Field>
              <Field label="Apple CarPlay & Android Auto">
                <input className="kanchira-input" placeholder="e.g., Wireless CarPlay & Auto" value={data.carPlayAndroidAuto} onChange={(e) => setField("carPlayAndroidAuto", e.target.value)} />
              </Field>
              <Field label="Audio & Speaker System">
                <input className="kanchira-input" placeholder="e.g., 8-Speaker Bose" value={data.audioSystem} onChange={(e) => setField("audioSystem", e.target.value)} />
              </Field>
              <Field label="Advance Internet / Connected Tech">
                <input className="kanchira-input" placeholder="e.g., 70+ Connected Features" value={data.advanceInternet} onChange={(e) => setField("advanceInternet", e.target.value)} />
              </Field>
              <Field label="Wireless Charger & USB Ports">
                <input className="kanchira-input" placeholder="e.g., Cooled Wireless + 4 USB-C" value={data.wirelessChargerUsb} onChange={(e) => setField("wirelessChargerUsb", e.target.value)} />
              </Field>
              <Field label="Ambient Lighting & Air Purifier">
                <input className="kanchira-input" placeholder="e.g., 64-Color + Air Purifier" value={data.ambientAirPurifier} onChange={(e) => setField("ambientAirPurifier", e.target.value)} />
              </Field>
            </div>
          </div>
        )}

        {/* STEP 5: BACK CAMERA, SAFETY, NCAP & ADAS */}
        {step === 4 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#3E130E]">5. Back Camera, Safety, NCAP &amp; ADAS</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Back Camera / 360° Surround Camera">
                <input className="kanchira-input" placeholder="e.g., 360° Surround + BVM" value={data.backCamera} onChange={(e) => setField("backCamera", e.target.value)} />
              </Field>
              <Field label="Parking Sensors">
                <input className="kanchira-input" placeholder="e.g., Front & Rear Ultrasonic" value={data.parkingSensors} onChange={(e) => setField("parkingSensors", e.target.value)} />
              </Field>
              <Field label="Airbags Count & Coverage">
                <input className="kanchira-input" placeholder="e.g., 6 Airbags Standard" value={data.airbags} onChange={(e) => setField("airbags", e.target.value)} />
              </Field>
              <Field label="Bharat NCAP / Global NCAP Rating">
                <input className="kanchira-input" placeholder="e.g., 5-Star Bharat NCAP" value={data.ncapRating} onChange={(e) => setField("ncapRating", e.target.value)} />
              </Field>
              <Field label="Braking Hardware">
                <input className="kanchira-input" placeholder="e.g., All 4 Disc + ABS + EBD" value={data.brakingHardware} onChange={(e) => setField("brakingHardware", e.target.value)} />
              </Field>
              <Field label="Electronic Stability & Hill Assist">
                <input className="kanchira-input" placeholder="e.g., ESC, VSM, Hill Assist" value={data.escHillAssist} onChange={(e) => setField("escHillAssist", e.target.value)} />
              </Field>
              <Field label="ADAS Level">
                <input className="kanchira-input" placeholder="e.g., Level 2 ADAS — 19 Features" value={data.adasLevel} onChange={(e) => setField("adasLevel", e.target.value)} />
              </Field>
              <Field label="ADAS Features Included">
                <input className="kanchira-input" placeholder="e.g., ACC, AEB, LKA, Blind Spot" value={data.adasFeatures} onChange={(e) => setField("adasFeatures", e.target.value)} />
              </Field>
              <Field label="TPMS, ISOFIX & Parking Brake">
                <input className="kanchira-input" placeholder="e.g., Highline TPMS, ISOFIX, EPB" value={data.tpmsIsofixEpb} onChange={(e) => setField("tpmsIsofixEpb", e.target.value)} />
              </Field>
            </div>
          </div>
        )}

        {/* STEP 6: UNLIMITED DYNAMIC SECTIONS */}
        {step === 5 && (
          <div className="space-y-6">
            <h3 className="text-base font-bold text-[#3E130E]">6. Images, Variants &amp; Extra Detail Tab Specs</h3>

            <ImageDropzoneSection
              title="Outside / Exterior Images (Front 3/4, Rear 3/4, Grille, Sunroof)"
              images={data.exteriorImages}
              onAddFiles={(urls) => setField("exteriorImages", [...data.exteriorImages, ...urls])}
              onRemove={(idx) => removeListItem("exteriorImages", idx)}
            />

            <ImageDropzoneSection
              title="Side Profile Images (Left, Right, Alloy Stance)"
              images={data.sideProfileImages}
              onAddFiles={(urls) => setField("sideProfileImages", [...data.sideProfileImages, ...urls])}
              onRemove={(idx) => removeListItem("sideProfileImages", idx)}
            />

            <ImageDropzoneSection
              title="Inside / Interior Images (Dashboard, Back Camera, Seats & Boot)"
              images={data.interiorImages}
              onAddFiles={(urls) => setField("interiorImages", [...data.interiorImages, ...urls])}
              onRemove={(idx) => removeListItem("interiorImages", idx)}
            />

            {/* Car Variants & Prices */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold">Car Variants &amp; Prices</label>
                <button type="button" onClick={() => addListItem("variants", { name: "", transmission: "", price: "" })} className="text-xs font-bold text-[#5C1414] cursor-pointer">+ Add Variant</button>
              </div>
              {data.variants.map((v, idx) => (
                <div key={idx} className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input className="kanchira-input" placeholder="Variant Name" value={v.name} onChange={(e) => updateListItem("variants", idx, { ...v, name: e.target.value })} />
                  <input className="kanchira-input" placeholder="Transmission" value={v.transmission} onChange={(e) => updateListItem("variants", idx, { ...v, transmission: e.target.value })} />
                  <input className="kanchira-input" placeholder="Price (e.g., ₹14.50 Lakh)" value={v.price} onChange={(e) => updateListItem("variants", idx, { ...v, price: e.target.value })} />
                  {data.variants.length > 1 && (
                    <button type="button" onClick={() => removeListItem("variants", idx)} className="px-3 text-xs font-bold text-red-700 cursor-pointer">Remove</button>
                  )}
                </div>
              ))}
            </div>

            {/* Extra Specs for All 12 Detail Tabs */}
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
            {step === 5 ? (isEdit ? "Update Car" : "Publish Car") : "Save & Next"}
          </button>
        </div>
      </form>
    </div>
  );
}
