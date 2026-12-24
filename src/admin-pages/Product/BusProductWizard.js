import React, { useRef, useState } from "react";
import VehicleSelector from "./VehicleSelector";

function BusImageDropzoneSection({ title, images = [], onAddFiles, onRemove }) {
  const inputRef = useRef(null);

  const readAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result;
        if (!file.size || file.size <= 150 * 1024 || typeof result !== "string") {
          resolve(result);
          return;
        }
        const img = new Image();
        img.onload = () => {
          const maxDim = 1200;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(result);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        };
        img.onerror = () => resolve(result);
        img.src = result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;
    const urls = await Promise.all(files.map(readAsDataUrl));
    onAddFiles(urls);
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
            <img src={src} alt="" className="w-full h-full object-contain p-1" />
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

const BUS_STEPS = [
  { id: 1, label: "1. Bus Type & Brand" },
  { id: 2, label: "2. Seating & GVW Specs" },
  { id: 3, label: "3. Powertrain & Suspension" },
  { id: 4, label: "4. Coach Cabin & Passenger" },
  { id: 5, label: "5. Passenger Safety & Compliance" },
  { id: 6, label: "6. Coach Media & Publish" },
];

const AMENITY_PILLS = [
  "USB Charging Ports",
  "Individual Reading Lamps",
  "Overhead Hat Racks",
  "Calf Support & Footrests",
  "LED Destination Board",
  "PA System & Mic",
  "Onboard Washroom",
  "Wi-Fi Hotspot",
];

const AIS_PILLS = [
  "AIS-052 Bus Body Compliant",
  "AIS-153 Safety Compliant",
  "AIS-063 School Bus Compliant",
  "AIS-140 GPS & Panic Buttons",
  "Reverse Camera & Buzzer",
  "Cabin CCTV Cameras",
  "Hill Hold Assist",
  "TPMS",
];

export default function BusProductWizard({
  activeStep,
  onStepChange,
  vehicleType,
  onVehicleTypeChange,
  categories = [],
  subCategories = [],
  onSubmitProduct,
  saving = false,
  initialData,
  isEdit,
}) {
  const [internalStep, setInternalStep] = useState(1);
  const step = typeof activeStep === "number" ? Math.max(1, Math.min(6, activeStep)) : internalStep;
  const setStep = (next) => {
    const resolved = typeof next === "function" ? next(step) : next;
    const clamped = Math.max(1, Math.min(6, resolved));
    setInternalStep(clamped);
    if (onStepChange) onStepChange(clamped);
  };
  const [data, setData] = useState({
    vehicleType: vehicleType || "buses",
    categoryId: "",
    subCategoryId: "",
    brandName: "",
    brandModel: "",
    name: "",
    busApplication: "Intercity Luxury Coach",
    fuelType: "Diesel",
    minPrice: "",
    maxPrice: "",
    monthlyEmi: "",
    warranty: "",
    launchStatus: "Newly Launched",
    // Step 2
    seatingLayout: "2x2 Pushback Seater",
    totalCapacity: "",
    gvw: "",
    kerbWeight: "",
    wheelbase: "",
    overallLength: "12m (Standard Coach)",
    dimensions: "",
    floorHeightType: "High Floor (Coach)",
    dieselTank: "",
    adBlueTank: "",
    cngCapacity: "",
    batteryCapacity: "",
    certifiedRange: "",
    dcFastCharging: "",
    // Step 3
    engineModel: "",
    emissionStandard: "BS6 Phase 2 (OBD-II)",
    displacement: "",
    cylinders: "6 Cylinders",
    maxPower: "",
    maxTorque: "",
    transmission: "6-Speed Manual Overdrive",
    clutchType: "380mm Single Plate Dry Diaphragm",
    axleLayout: "4x2 Front Engine",
    frontSuspension: "Air Suspension",
    rearSuspension: "Full Air Suspension (ECAS with Kneeling)",
    tyreSize: "",
    maxGradeability: "",
    turningRadius: "",
    // Step 4
    bodyConstruction: "Factory-Built Monocoque",
    hvac: "Roof-Mounted Ducted AC with Individual Louvers",
    luggageBoot: "",
    passengerDoor: "Pneumatic Jackknife Door (Front)",
    driverSeat: "Pneumatic Air-Suspended 6-Way Adjustable",
    steeringSystem: "Hydraulic Power Tilt & Telescopic",
    driverPartition: "Full Acrylic / Glass Partition with Door",
    passengerAmenities: [],
    // Step 5
    primaryBraking: "Dual Circuit Full Air S-Cam + ABS",
    retarder: "Electromagnetic Retarder",
    fireSafety: "FDSS (Engine + Passenger Fire Suppression)",
    emergencyExits: "Rear Door + Roof Hatch + Breakable Glass",
    speedLimiter: "80 km/h (Highway / Stage Carriage)",
    aisCompliance: [],
    // Step 6
    heroImage: "",
    exteriorGallery: "",
    interiorGallery: "",
    exteriorImages: [],
    sideProfileImages: [],
    interiorImages: [],
    brochurePdf: "",
    youtubeVideo: "",
    featuredTag: "None",
    publishStatus: "Published",
    variants: [{ variantName: "", wheelbase: "", acType: "AC", price: "" }],
  });

  React.useEffect(() => {
    if (initialData && typeof initialData === "object") {
      const toStr = (item) => (typeof item === "string" ? item.trim() : item?.url ? String(item.url).trim() : "");
      const toArr = (v) => {
        if (Array.isArray(v)) return v.map(toStr).filter(Boolean);
        if (typeof v === "string") {
          const s = v.trim();
          if (!s) return [];
          if (s.startsWith("data:image/")) {
            return s.split(/,(?=data:image\/)/).map((x) => x.trim()).filter(Boolean);
          }
          return s.split(",").map((x) => x.trim()).filter(Boolean);
        }
        if (v && typeof v === "object" && v.url) return [String(v.url).trim()];
        return [];
      };
      const ext = toArr(initialData.exteriorImages).length
        ? toArr(initialData.exteriorImages)
        : [
            ...toArr(initialData.heroImage),
            ...toArr(initialData.exteriorGallery),
            ...toArr(initialData.categorizedImages?.outsideExterior),
            ...toArr(initialData.categorizedImages?.heroTransparent),
          ].filter(Boolean);
      const side = toArr(initialData.sideProfileImages).length
        ? toArr(initialData.sideProfileImages)
        : toArr(initialData.categorizedImages?.sideProfile);
      const intr = toArr(initialData.interiorImages).length
        ? toArr(initialData.interiorImages)
        : [
            ...toArr(initialData.interiorGallery),
            ...toArr(initialData.categorizedImages?.insideInterior),
          ].filter(Boolean);
      const definedInitial = Object.fromEntries(
        Object.entries(initialData).filter(([, v]) => v !== undefined && v !== null)
      );
      const normalizedVariants = Array.isArray(initialData.variants) && initialData.variants.length
        ? initialData.variants.map((v) => ({
            variantName: v?.variantName ?? v?.name ?? v?.color ?? "",
            wheelbase: v?.wheelbase ?? "",
            acType: v?.acType ?? v?.ac ?? "AC",
            price: v?.price !== undefined && v?.price !== null ? String(v.price) : String(v?.exShowroomPrice ?? ""),
          }))
        : null;
      setData((prev) => ({
        ...prev,
        ...definedInitial,
        exteriorImages: Array.from(new Set(ext)),
        sideProfileImages: Array.from(new Set(side)),
        interiorImages: Array.from(new Set(intr)),
        vehicleType: initialData.vehicleType || prev.vehicleType,
        variants: normalizedVariants || prev.variants,
      }));
    }
  }, [initialData]);

  const setField = (k, v) => setData((p) => ({ ...p, [k]: v }));

  // Vehicle Type -> Brand -> Model changes (also tells the page which wizard to show)
  const applyVehicle = (patch) => {
    setData((p) => ({ ...p, ...patch }));
    if (patch.vehicleType !== undefined && onVehicleTypeChange) onVehicleTypeChange(patch.vehicleType);
  };

  const togglePill = (key, val) => {
    setData((p) => {
      const arr = p[key] || [];
      return {
        ...p,
        [key]: arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val],
      };
    });
  };

  const isEV = data.fuelType === "Electric (EV)";
  const isDiesel = data.fuelType === "Diesel";
  const isGas = data.fuelType === "CNG" || data.fuelType === "LNG";
  const isAT = data.transmission.includes("Automatic") || data.transmission.includes("AT");

  const parseCommaUrls = (str) => {
    const s = String(str || "").trim();
    if (!s) return [];
    if (s.startsWith("data:image/")) {
      return s.split(/,(?=data:image\/)/).map((u) => u.trim()).filter(Boolean);
    }
    return s.split(",").map((u) => u.trim()).filter(Boolean);
  };

  const buildBusProductPayload = (d) => {
    const {
      _id: _omitId,
      __v: _omitV,
      createdAt: _omitCreated,
      updatedAt: _omitUpdated,
      specs: _omitSpecs,
      heroImage: _omitHero,
      exteriorGallery: _omitExtGal,
      interiorGallery: _omitIntGal,
      featuredImage: _omitFeatImg,
      primaryHeroImageUrl: _omitPrimaryHero,
      ...cleanData
    } = d;
    const extractId = (val) => (val && typeof val === "object" ? val._id || val.id || "" : val || "");
    const resolvedCategoryId = extractId(d.categoryId);
    const resolvedSubcategoryId = extractId(d.subCategoryId || d.subcategoryId);

    const extArr = Array.isArray(d.exteriorImages) && d.exteriorImages.length ? d.exteriorImages.filter(Boolean) : parseCommaUrls(d.exteriorGallery);
    const sideArr = Array.isArray(d.sideProfileImages) ? d.sideProfileImages.filter(Boolean) : [];
    const intArr = Array.isArray(d.interiorImages) && d.interiorImages.length ? d.interiorImages.filter(Boolean) : parseCommaUrls(d.interiorGallery);
    const heroTransparent = extArr[0] || sideArr[0] || intArr[0] || String(d.heroImage || "").trim();
    const exteriorGallery = extArr;
    const interiorGallery = intArr;
    const allPhotos = Array.from(new Set([heroTransparent, ...extArr, ...sideArr, ...intArr].filter(Boolean)));
    const numericMinRupees = d.minPrice
      ? (Number(String(d.minPrice).replace(/[^0-9.]/g, "")) || 0) * 100000
      : Number(d.price) || 0;

    return {
      ...cleanData,
      price: numericMinRupees,
      name: d.name,
      description: `${d.brandName || ""} ${d.name || ""} - ${d.busApplication || "Bus"} (${d.fuelType || "Diesel"})`.trim(),
      vehicleType: d.vehicleType || "buses",
      busApplication: d.busApplication,
      fuelType: d.fuelType,
      categoryId: resolvedCategoryId,
      subcategoryId: resolvedSubcategoryId,
      subCategoryId: resolvedSubcategoryId,
      brand: d.brandName || d.brand || "",
      tags: [
        d.vehicleType || "buses",
        d.busApplication,
        d.fuelType,
        d.totalCapacity || d.seatingLayout,
        d.featuredTag && d.featuredTag !== "None" ? d.featuredTag : "",
      ].filter(Boolean),
      speciality: d.featuredTag || "None",
      publishStatus: d.publishStatus || "Published",
      image: allPhotos[0] || d.image || "",
      galleryImages: allPhotos,
      categorizedImages: {
        heroTransparent,
        exteriorGallery,
        interiorGallery,
      },
      mediaLinks: {
        technicalSpecBrochurePdfUrl: String(d.brochurePdf || "").trim(),
        youtubeWalkaroundVideoUrl: String(d.youtubeVideo || "").trim(),
      },
      pricing: {
        exShowroomMinLakh: Number(d.minPrice) || 0,
        exShowroomMaxLakh: Number(d.maxPrice) || 0,
        startingMonthlyEmi: Number(d.monthlyEmi) || 0,
        warranty: d.warranty,
        launchStatus: d.launchStatus,
      },
      specifications: {
        capacityDimensionsAndFuel: {
          seatingOrBerthLayout: d.seatingLayout,
          totalCapacity: d.totalCapacity,
          grossVehicleWeightKg: Number(String(d.gvw || "0").replace(/[^0-9.]/g, "")) || 0,
          kerbOrChassisWeightKg: Number(String(d.kerbWeight || "0").replace(/[^0-9.]/g, "")) || 0,
          wheelbaseMm: Number(String(d.wheelbase || "0").replace(/[^0-9.]/g, "")) || 0,
          overallBusLength: d.overallLength,
          overallWidthAndHeight: d.dimensions,
          floorHeightType: d.floorHeightType,
          dieselFuelTankLitres: Number(d.dieselTank) || 0,
          adBlueDefTankLitres: Number(d.adBlueTank) || 0,
        },
        enginePowertrainAndSuspension: {
          engineOrMotorModel: d.engineModel,
          emissionStandard: d.emissionStandard,
          engineDisplacementCc: Number(d.displacement) || 0,
          numberOfCylinders: d.cylinders,
          maxPower: d.maxPower,
          maxTorque: d.maxTorque,
          transmissionGearbox: d.transmission,
          clutchTypeAndDiameter: d.clutchType,
          axleAndEngineLayout: d.axleLayout,
          frontSuspension: d.frontSuspension,
          rearSuspension: d.rearSuspension,
          tyreSizeAndSpec: d.tyreSize,
          maxGradeability: d.maxGradeability,
          minimumTurningRadius: d.turningRadius,
        },
        bodyHvacAndPassengerComfort: {
          bodyConstructionType: d.bodyConstruction,
          airConditioningHvac: d.hvac,
          underFloorLuggageBoot: d.luggageBoot,
          passengerEntryDoor: d.passengerDoor,
          driverSeatType: d.driverSeat,
          steeringSystem: d.steeringSystem,
          driverPartition: d.driverPartition,
          passengerAmenities: d.passengerAmenities || [],
        },
        brakingSafetyAndCompliance: {
          primaryBrakingSystem: d.primaryBraking,
          auxiliaryOrHillRetarder: d.retarder,
          fireSafetySystem: d.fireSafety,
          emergencyExits: d.emergencyExits,
          factorySpeedLimiter: d.speedLimiter,
          aisComplianceAndSurveillance: d.aisCompliance || [],
        },
      },
      variants: (Array.isArray(d.variants) ? d.variants : [])
        .filter((v) => v && (v.variantName || v.name || v.wheelbase || v.price || v.exShowroomPrice))
        .map((v) => ({
          variantName: v.variantName || v.name || "",
          wheelbase: v.wheelbase || "",
          ac: v.ac || v.acType || "AC",
          exShowroomPrice: v.exShowroomPrice || String(v.price || ""),
          color: v.color || v.variantName || v.name || "Standard",
          price: Number(String(v.exShowroomPrice ?? v.price ?? "0").replace(/[^0-9.]/g, "")) || 0,
        })),
      available: d.publishStatus !== "Draft",
      isDeleted: false,
      slug: String(d.name || "bus")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, ""),
      discountPercentage: 0,
    };
  };

  const compressDataUrlIfNeeded = (val) =>
    new Promise((resolve) => {
      if (typeof val !== "string" || !val.startsWith("data:image/") || val.length <= 200000) {
        resolve(val);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxDim = 1200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(val);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = () => resolve(val);
      img.src = val;
    });

  const handlePublish = async (e) => {
    e.preventDefault();
    if (step !== 6) return;
    // Type / brand / model / product name are filled on step 1 - send the admin back if they are missing.
    if (!data.categoryId || !data.subCategoryId || !String(data.name || "").trim()) {
      setStep(1);
      return;
    }
    const [extCompressed, sideCompressed, intCompressed] = await Promise.all([
      Promise.all((data.exteriorImages || []).map(compressDataUrlIfNeeded)),
      Promise.all((data.sideProfileImages || []).map(compressDataUrlIfNeeded)),
      Promise.all((data.interiorImages || []).map(compressDataUrlIfNeeded)),
    ]);
    const cleanDataForSubmit = {
      ...data,
      exteriorImages: extCompressed,
      sideProfileImages: sideCompressed,
      interiorImages: intCompressed,
    };
    if (onSubmitProduct) onSubmitProduct(buildBusProductPayload(cleanDataForSubmit));
  };

  return (
    <div className="pcm-wrap">

      <form onSubmit={handlePublish} className="pcm-card">
        {step === 1 && (
          <div className="space-y-5">
            <div className="bg-white/60 border border-[#E5DEC9] rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            <VehicleSelector
              categories={categories}
              subCategories={subCategories}
              value={data}
              onChange={applyVehicle}
            />
            </div>
            <div className="bg-white/60 border border-[#E5DEC9] rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="pcm-label">Product / Variant Title *</label>
              <input className="kanchira-input" required placeholder="e.g., Viking 222 12M 45+D AC Coach" value={data.name} onChange={(e) => setField("name", e.target.value)} />
            </div>
            <div>
              <label className="pcm-label">Bus Application</label>
              <select className="kanchira-input" value={data.busApplication} onChange={(e) => setField("busApplication", e.target.value)}>
                {["Intercity Luxury Coach", "Sleeper Coach", "Seater + Sleeper Combo", "School Bus", "Staff / Corporate Bus", "City Transit Bus", "Mini / Midi Bus", "Airport Tarmac Coach", "Chassis Only (Cowl)"].map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="pcm-label">Fuel / Powertrain</label>
              <select className="kanchira-input" value={data.fuelType} onChange={(e) => setField("fuelType", e.target.value)}>
                {["Diesel", "CNG", "LNG", "Electric (EV)"].map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="pcm-label">Ex-Showroom Min Price (₹ Lakh)</label>
              <input className="kanchira-input" placeholder="e.g., 26.50" value={data.minPrice} onChange={(e) => setField("minPrice", e.target.value)} />
            </div>
            <div>
              <label className="pcm-label">Ex-Showroom Max Price (₹ Lakh)</label>
              <input className="kanchira-input" placeholder="e.g., 34.00" value={data.maxPrice} onChange={(e) => setField("maxPrice", e.target.value)} />
            </div>
            <div>
              <label className="pcm-label">Starting Monthly EMI (₹)</label>
              <input type="number" className="kanchira-input" placeholder="e.g., 52400" value={data.monthlyEmi} onChange={(e) => setField("monthlyEmi", e.target.value)} />
            </div>
            <div>
              <label className="pcm-label">Warranty</label>
              <input className="kanchira-input" placeholder="e.g., 3 Years / 3,00,000 km" value={data.warranty} onChange={(e) => setField("warranty", e.target.value)} />
            </div>
            <div>
              <label className="pcm-label">Launch Status</label>
              <select className="kanchira-input" value={data.launchStatus} onChange={(e) => setField("launchStatus", e.target.value)}>
                {["Newly Launched", "Available", "Upcoming"].map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
          </div>
        </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="pcm-label">Seating / Berth Layout</label>
              <select className="kanchira-input" value={data.seatingLayout} onChange={(e) => setField("seatingLayout", e.target.value)}>
                {["2x2 Pushback Seater", "3x2 Standard Seater", "2x1 Sleeper Berths", "2x1 Seater + Sleeper Combo", "1x1x1 Luxury Lounge", "City Low-Floor Perimeter + Standing"].map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="pcm-label">Total Capacity (Seats + Driver)</label>
              <input className="kanchira-input" placeholder="e.g., 45 + D or 30 Berths + D" value={data.totalCapacity} onChange={(e) => setField("totalCapacity", e.target.value)} />
            </div>
            <div>
              <label className="pcm-label">Gross Vehicle Weight — GVW (kg)</label>
              <input type="number" className="kanchira-input" placeholder="e.g., 16200" value={data.gvw} onChange={(e) => setField("gvw", e.target.value)} />
            </div>
            <div>
              <label className="pcm-label">Kerb Weight / Chassis Weight (kg)</label>
              <input type="number" className="kanchira-input" placeholder="e.g., 5450" value={data.kerbWeight} onChange={(e) => setField("kerbWeight", e.target.value)} />
            </div>
            <div>
              <label className="pcm-label">Wheelbase (mm)</label>
              <input type="number" className="kanchira-input" placeholder="e.g., 5550" value={data.wheelbase} onChange={(e) => setField("wheelbase", e.target.value)} />
            </div>
            <div>
              <label className="pcm-label">Overall Bus Length</label>
              <select className="kanchira-input" value={data.overallLength} onChange={(e) => setField("overallLength", e.target.value)}>
                {["7m (Mini)", "9m (Midi)", "10.5m", "12m (Standard Coach)", "13.5m (Multi-Axle)", "15m"].map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="pcm-label">Overall Width x Height (mm)</label>
              <input className="kanchira-input" placeholder="e.g., 2600 x 3650 mm" value={data.dimensions} onChange={(e) => setField("dimensions", e.target.value)} />
            </div>
            <div>
              <label className="pcm-label">Floor Height Type</label>
              <select className="kanchira-input" value={data.floorHeightType} onChange={(e) => setField("floorHeightType", e.target.value)}>
                {["High Floor (Coach)", "Semi-Low Floor (650mm)", "Ultra-Low Floor (400mm)"].map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            {isDiesel && (
              <>
                <div>
                  <label className="pcm-label">Diesel Fuel Tank (Litres)</label>
                  <input type="number" className="kanchira-input" placeholder="e.g., 350" value={data.dieselTank} onChange={(e) => setField("dieselTank", e.target.value)} />
                </div>
                <div>
                  <label className="pcm-label">AdBlue / DEF Tank (Litres)</label>
                  <input type="number" className="kanchira-input" placeholder="e.g., 60" value={data.adBlueTank} onChange={(e) => setField("adBlueTank", e.target.value)} />
                </div>
              </>
            )}
            {isGas && (
              <div>
                <label className="pcm-label">CNG / LNG Cylinder Capacity (L)</label>
                <input className="kanchira-input" placeholder="e.g., 720 Litres Water Capacity" value={data.cngCapacity} onChange={(e) => setField("cngCapacity", e.target.value)} />
              </div>
            )}
            {isEV && (
              <>
                <div>
                  <label className="pcm-label">Battery Pack Capacity (kWh)</label>
                  <input type="number" className="kanchira-input" placeholder="e.g., 300" value={data.batteryCapacity} onChange={(e) => setField("batteryCapacity", e.target.value)} />
                </div>
                <div>
                  <label className="pcm-label">Certified Range per Charge (km)</label>
                  <input type="number" className="kanchira-input" placeholder="e.g., 280" value={data.certifiedRange} onChange={(e) => setField("certifiedRange", e.target.value)} />
                </div>
                <div>
                  <label className="pcm-label">DC Fast Charging Time</label>
                  <input className="kanchira-input" placeholder="e.g., 90 mins (20-80% @ 180kW)" value={data.dcFastCharging} onChange={(e) => setField("dcFastCharging", e.target.value)} />
                </div>
              </>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="pcm-label">Engine / Electric Motor Model</label>
              <input className="kanchira-input" placeholder="e.g., H6 Series 6-Cyl CRS BS6 Phase-2" value={data.engineModel} onChange={(e) => setField("engineModel", e.target.value)} />
            </div>
            <div>
              <label className="pcm-label">Emission Standard</label>
              <select className="kanchira-input" value={data.emissionStandard} onChange={(e) => setField("emissionStandard", e.target.value)}>
                {["BS6 Phase 2 (OBD-II)", "Zero Emission (EV)"].map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            {!isEV && (
              <>
                <div>
                  <label className="pcm-label">Engine Displacement (cc)</label>
                  <input type="number" className="kanchira-input" placeholder="e.g., 5660" value={data.displacement} onChange={(e) => setField("displacement", e.target.value)} />
                </div>
                <div>
                  <label className="pcm-label">Number of Cylinders</label>
                  <select className="kanchira-input" value={data.cylinders} onChange={(e) => setField("cylinders", e.target.value)}>
                    {["4 Cylinders", "6 Cylinders"].map((o) => <option key={o}>{o}</option>)}
                  </select>
                </div>
              </>
            )}
            <div>
              <label className="pcm-label">Max Power (HP / kW @ RPM)</label>
              <input className="kanchira-input" placeholder="e.g., 180 HP @ 2400 rpm" value={data.maxPower} onChange={(e) => setField("maxPower", e.target.value)} />
            </div>
            <div>
              <label className="pcm-label">Max Torque (Nm @ RPM)</label>
              <input className="kanchira-input" placeholder="e.g., 700 Nm @ 1200-1800 rpm" value={data.maxTorque} onChange={(e) => setField("maxTorque", e.target.value)} />
            </div>
            <div>
              <label className="pcm-label">Transmission / Gearbox</label>
              <select className="kanchira-input" value={data.transmission} onChange={(e) => setField("transmission", e.target.value)}>
                {["6-Speed Manual Overdrive", "6-Speed AMT", "ZF 6-Speed Automatic", "Allison Torque Converter AT", "Single-Speed EV Direct Drive"].map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            {!isEV && !isAT && (
              <div>
                <label className="pcm-label">Clutch Type & Diameter</label>
                <select className="kanchira-input" value={data.clutchType} onChange={(e) => setField("clutchType", e.target.value)}>
                  {["380mm Single Plate Dry Diaphragm", "395mm Organic Clutch", "430mm Ceramic Clutch"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
            )}
            <div>
              <label className="pcm-label">Axle & Engine Layout</label>
              <select className="kanchira-input" value={data.axleLayout} onChange={(e) => setField("axleLayout", e.target.value)}>
                {["4x2 Front Engine", "4x2 Rear Engine", "6x2 Multi-Axle Rear Engine"].map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="pcm-label">Front Suspension</label>
              <select className="kanchira-input" value={data.frontSuspension} onChange={(e) => setField("frontSuspension", e.target.value)}>
                {["Air Suspension", "Parabolic Leaf Spring", "Weveller Suspension", "Semi-Elliptical Leaf"].map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="pcm-label">Rear Suspension</label>
              <select className="kanchira-input" value={data.rearSuspension} onChange={(e) => setField("rearSuspension", e.target.value)}>
                {["Full Air Suspension (ECAS with Kneeling)", "Parabolic Leaf Spring", "Semi-Elliptical Multi-Leaf"].map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="pcm-label">Tyre Size & Specification</label>
              <input className="kanchira-input" placeholder="e.g., 295/80 R22.5 Tubeless Radial (6+1)" value={data.tyreSize} onChange={(e) => setField("tyreSize", e.target.value)} />
            </div>
            <div>
              <label className="pcm-label">Max Gradeability (%)</label>
              <input className="kanchira-input" placeholder="e.g., 24%" value={data.maxGradeability} onChange={(e) => setField("maxGradeability", e.target.value)} />
            </div>
            <div>
              <label className="pcm-label">Minimum Turning Radius (m)</label>
              <input className="kanchira-input" placeholder="e.g., 10.5 m" value={data.turningRadius} onChange={(e) => setField("turningRadius", e.target.value)} />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="pcm-label">Body Construction Type</label>
                <select className="kanchira-input" value={data.bodyConstruction} onChange={(e) => setField("bodyConstruction", e.target.value)}>
                  {["Factory-Built Monocoque", "Factory-Built Modular Body", "Chassis with Cowl (Third-Party Body)"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="pcm-label">Air Conditioning (HVAC)</label>
                <select className="kanchira-input" value={data.hvac} onChange={(e) => setField("hvac", e.target.value)}>
                  {["Roof-Mounted Ducted AC with Individual Louvers", "Non-AC (Forced Ventilation)", "Driver Cabin AC Only"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="pcm-label">Under-Floor Luggage Boot (Cu.M)</label>
                <input className="kanchira-input" placeholder="e.g., 6.8 Cu.M Pass-Through Boot" value={data.luggageBoot} onChange={(e) => setField("luggageBoot", e.target.value)} />
              </div>
              <div>
                <label className="pcm-label">Passenger Entry Door</label>
                <select className="kanchira-input" value={data.passengerDoor} onChange={(e) => setField("passengerDoor", e.target.value)}>
                  {["Pneumatic Jackknife Door (Front)", "Front + Rear Pneumatic Doors", "Out-Swing Luxury Coach Door", "Manual Hinged Door"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="pcm-label">Driver Seat Type</label>
                <select className="kanchira-input" value={data.driverSeat} onChange={(e) => setField("driverSeat", e.target.value)}>
                  {["Pneumatic Air-Suspended 6-Way Adjustable", "Mechanical 4-Way Adjustable"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="pcm-label">Steering System</label>
                <select className="kanchira-input" value={data.steeringSystem} onChange={(e) => setField("steeringSystem", e.target.value)}>
                  {["Hydraulic Power Tilt & Telescopic", "Electro-Hydraulic Power Steering"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="pcm-label">Driver Partition</label>
                <select className="kanchira-input" value={data.driverPartition} onChange={(e) => setField("driverPartition", e.target.value)}>
                  {["Full Acrylic / Glass Partition with Door", "Half Partition", "Open"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="pcm-label">Passenger Amenities</label>
              <div className="flex flex-wrap gap-2 mt-1">
                {AMENITY_PILLS.map((pill) => {
                  const active = data.passengerAmenities.includes(pill);
                  return (
                    <button
                      key={pill}
                      type="button"
                      onClick={() => togglePill("passengerAmenities", pill)}
                      className={`px-3 py-1.5 rounded-full text-xs border cursor-pointer ${active ? "bg-[#52378A] text-white border-[#52378A]" : "bg-white text-gray-700 border-gray-300"}`}
                    >
                      {pill}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="pcm-label">Primary Braking System</label>
                <select className="kanchira-input" value={data.primaryBraking} onChange={(e) => setField("primaryBraking", e.target.value)}>
                  {["Dual Circuit Full Air S-Cam + ABS", "All-Wheel Disc Brakes + EBS + ESC", "Hydraulic Vacuum Assisted + ABS"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="pcm-label">Auxiliary / Hill Retarder</label>
                <select className="kanchira-input" value={data.retarder} onChange={(e) => setField("retarder", e.target.value)}>
                  {["Electromagnetic Retarder", "Hydraulic Retarder", "Engine Exhaust Brake", "Regenerative Braking (EV)", "None"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="pcm-label">Fire Safety System</label>
                <select className="kanchira-input" value={data.fireSafety} onChange={(e) => setField("fireSafety", e.target.value)}>
                  {["FDSS (Engine + Passenger Fire Suppression)", "FDAS (Fire Detection & Alarm Only)", "Dry Powder Fire Extinguishers"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="pcm-label">Emergency Exits</label>
                <select className="kanchira-input" value={data.emergencyExits} onChange={(e) => setField("emergencyExits", e.target.value)}>
                  {["Rear Door + Roof Hatch + Breakable Glass", "Side Emergency Door + Hammers"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="pcm-label">Factory Speed Limiter</label>
                <select className="kanchira-input" value={data.speedLimiter} onChange={(e) => setField("speedLimiter", e.target.value)}>
                  {["60 km/h (School Bus Mandate)", "80 km/h (Highway / Stage Carriage)", "100 km/h (All-India Tourist Permit)"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="pcm-label">AIS Compliance & Surveillance</label>
              <div className="flex flex-wrap gap-2 mt-1">
                {AIS_PILLS.map((pill) => {
                  const active = data.aisCompliance.includes(pill);
                  return (
                    <button
                      key={pill}
                      type="button"
                      onClick={() => togglePill("aisCompliance", pill)}
                      className={`px-3 py-1.5 rounded-full text-xs border cursor-pointer ${active ? "bg-[#52378A] text-white border-[#52378A]" : "bg-white text-gray-700 border-gray-300"}`}
                    >
                      {pill}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-6">
            <BusImageDropzoneSection
              title="Outside / Exterior Images (Front 3/4, Rear 3/4, Grille, Sunroof)"
              images={data.exteriorImages || []}
              onAddFiles={(urls) => setField("exteriorImages", [...(data.exteriorImages || []), ...urls])}
              onRemove={(idx) =>
                setField("exteriorImages", (data.exteriorImages || []).filter((_, i) => i !== idx))
              }
            />

            <BusImageDropzoneSection
              title="Side Profile Images (Left, Right, Alloy Stance)"
              images={data.sideProfileImages || []}
              onAddFiles={(urls) => setField("sideProfileImages", [...(data.sideProfileImages || []), ...urls])}
              onRemove={(idx) =>
                setField("sideProfileImages", (data.sideProfileImages || []).filter((_, i) => i !== idx))
              }
            />

            <BusImageDropzoneSection
              title="Inside / Interior Images (Dashboard, Back Camera, Seats & Boot)"
              images={data.interiorImages || []}
              onAddFiles={(urls) => setField("interiorImages", [...(data.interiorImages || []), ...urls])}
              onRemove={(idx) =>
                setField("interiorImages", (data.interiorImages || []).filter((_, i) => i !== idx))
              }
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="pcm-label">Technical Spec Brochure PDF URL</label>
                <input className="kanchira-input" placeholder="https://..." value={data.brochurePdf} onChange={(e) => setField("brochurePdf", e.target.value)} />
              </div>
              <div>
                <label className="pcm-label">YouTube Walkaround Video URL</label>
                <input className="kanchira-input" placeholder="https://youtube.com/..." value={data.youtubeVideo} onChange={(e) => setField("youtubeVideo", e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="pcm-label">Featured Tag</label>
                  <select className="kanchira-input" value={data.featuredTag} onChange={(e) => setField("featuredTag", e.target.value)}>
                    {["None", "New Launch", "Best Seller", "EV Fleet", "School Special"].map((o) => <option key={o}>{o}</option>)}
                  </select>
                </div>
                <div>
                  <label className="pcm-label">Publish Status</label>
                  <select className="kanchira-input" value={data.publishStatus} onChange={(e) => setField("publishStatus", e.target.value)}>
                    {["Published", "Draft", "Upcoming Teaser"].map((o) => <option key={o}>{o}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="pcm-label">Bus Variants Table</label>
                <button
                  type="button"
                  onClick={() => setField("variants", [...data.variants, { variantName: "", wheelbase: "", acType: "AC", price: "" }])}
                  className="px-3 py-1 rounded bg-[#52378A] text-white text-xs cursor-pointer"
                >
                  + Add Variant
                </button>
              </div>
              <div className="space-y-2">
                {data.variants.map((v, i) => (
                  <div key={i} className="grid grid-cols-1 md:grid-cols-4 gap-2">
                    <input className="kanchira-input" placeholder="Variant Name" value={v.variantName ?? ""} onChange={(e) => {
                      const next = [...data.variants]; next[i].variantName = e.target.value; setField("variants", next);
                    }} />
                    <input className="kanchira-input" placeholder="Wheelbase" value={v.wheelbase ?? ""} onChange={(e) => {
                      const next = [...data.variants]; next[i].wheelbase = e.target.value; setField("variants", next);
                    }} />
                    <select className="kanchira-input" value={v.acType ?? "AC"} onChange={(e) => {
                      const next = [...data.variants]; next[i].acType = e.target.value; setField("variants", next);
                    }}>
                      <option>AC</option>
                      <option>Non-AC</option>
                    </select>
                    <input className="kanchira-input" placeholder="Ex-Showroom Price" value={v.price ?? ""} onChange={(e) => {
                      const next = [...data.variants]; next[i].price = e.target.value; setField("variants", next);
                    }} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-between mt-6">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="px-4 py-2 rounded-lg border border-gray-300 text-sm cursor-pointer disabled:opacity-40"
          >
            Previous
          </button>
          {step < 6 ? (
            <button
              key="bus-next-btn"
              type="button"
              onClick={(e) => {
                if (step === 1 && !e.currentTarget.form.reportValidity()) return;
                setStep((s) => Math.min(6, s + 1));
              }}
              className="px-5 py-2 rounded-lg bg-[#52378A] text-white text-sm font-medium cursor-pointer"
            >
              Save &amp; Next
            </button>
          ) : (
            <button
              key="bus-submit-btn"
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#52378A] text-white text-sm font-medium cursor-pointer"
            >
              {saving ? (isEdit ? "Updating..." : "Publishing...") : (isEdit ? "Update Bus" : "Publish Bus")}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
