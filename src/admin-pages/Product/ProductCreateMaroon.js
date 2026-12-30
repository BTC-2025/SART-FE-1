import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import {
  createProduct,
  updateProduct,
  getProducts,
  getProductById,
  getCategories,
  getSubCategories,
  uploadImage,
} from "../../services/api";
import "./ProductCreateMaroon.css";
import BusProductWizard from "./BusProductWizard";
import TruckProductWizard from "./TruckProductWizard";
import BikeProductWizard from "./BikeProductWizard";
import CarProductWizard from "./CarProductWizard";
import CommercialProductWizard from "./CommercialProductWizard";
import VehicleSelector from "./VehicleSelector";

const getStepsForType = (vt = "") => {
  const t = String(vt).toLowerCase();
  if (t.includes("bus")) {
    return [
      { id: 1, label: "1. Bus Type & Brand" },
      { id: 2, label: "2. Seating & GVW Specs" },
      { id: 3, label: "3. Powertrain & Suspension" },
      { id: 4, label: "4. Coach Cabin & Passenger" },
      { id: 5, label: "5. Passenger Safety & Compliance" },
      { id: 6, label: "6. Coach Media & Publish" },
    ];
  }
  if (t.includes("truck")) {
    return [
      { id: 1, label: "1. Truck Category & Brand" },
      { id: 2, label: "2. Payload & Axle Specs" },
      { id: 3, label: "3. Engine, Gearbox & Chassis" },
      { id: 4, label: "4. Cabin & Cargo Body" },
      { id: 5, label: "5. Braking, Gradeability & Safety" },
      { id: 6, label: "6. Fleet Media & Publish" },
    ];
  }
  if (t.includes("bike") || t.includes("scooter")) {
    return [
      { id: 1, label: "1. Bike / Scooter & Brand" },
      { id: 2, label: "2. Engine / Battery Specs" },
      { id: 3, label: "3. Mileage, Brakes & Tyres" },
      { id: 4, label: "4. Features & Console" },
      { id: 5, label: "5. Safety & Lighting" },
      { id: 6, label: "6. Media & Publish" },
    ];
  }
  if (t.includes("car") || t.includes("suv")) {
    return [
      { id: 1, label: "1. Car / SUV, Identity & Pricing" },
      { id: 2, label: "2. Headline Specs & Performance" },
      { id: 3, label: "3. Engine, Ride & Dimensions" },
      { id: 4, label: "4. Sunroof, Comfort & Tech" },
      { id: 5, label: "5. Camera, Safety & ADAS" },
      { id: 6, label: "6. Media, Variants & Extra Specs" },
    ];
  }
  return STEPS;
};
const STEPS = [
  { id: 1, label: "1. Vehicle Type & Brand" },
  { id: 2, label: "2. Key Specs" },
  { id: 3, label: "3. Engine & Transmission" },
  { id: 4, label: "4. Cabin & Seating" },
  { id: 5, label: "5. Performance & Safety" },
  { id: 6, label: "6. Media & Publish" },
];


// Display-only category / sub-category shown in the summary card (steps 2-6)
const CATEGORY_BY_TYPE = {
  Bus: ["Commercial Vehicles", "Buses"],
  Truck: ["Commercial Vehicles", "Trucks"],
  Auto: ["Commercial Vehicles", "Auto Rickshaws"],
  Car: ["Passenger Vehicles", "Cars"],
  Bike: ["Two Wheelers", "Bikes"],
  JCB: ["Construction Equipment", "JCB"],
  Tractors: ["Agricultural Vehicles", "Tractors"],
  "Farming Vehicles": ["Agricultural Vehicles", "Farming Vehicles"],
};

const OPT = {
  bodyOption: ["Fully Built", "Semi Built", "Sleeper Coach"],
  chassisType: ["Chassis with Cabin", "Cowl Chassis"],
  cylinders: ["3", "4", "5", "6", "8"],
  transmission: ["Manual", "AMT", "Automatic"],
  clutch: ["Single Plate", "Dual Plate", "Diaphragm Type"],
  emission: ["BS-VI", "BS-VI Phase 2", "BS-IV", "EV"],
  fuelType: ["Diesel", "CNG", "Electric", "Hybrid", "Petrol"],
  cabinConfig: ["Seater Only", "Sleeper / Berth Only", "Seater + Berth Combo"],
  seatingLayout: ["3x2", "2x2", "2x1", "1x1"],
  seatType: ["High Head Rest / Push Back", "Push Back", "Sleeper Berth", "Standard"],
  acType: ["AC", "Non-AC", "AC Sleeper / AC Seater"],
  toilet: ["Western WC", "Bio-Toilet", "None"],
  suspension: ["Semi-Elliptical Leaf Spring", "Air Suspension", "Parabolic Spring"],
  braking: ["Air Brakes", "Hydraulic / Disc", "Full Air Dual Circuit"],
  parkingBrake: ["Pneumatic", "Mechanical", "Electronic"],
  yesNo: ["Yes", "No"],
  frontBrakes: ["Disc", "Drum"],
  rearBrakes: ["Drum", "Disc"],
  frontSusp: ["Wishbone / Leaf Spring", "Leaf Spring", "Air Suspension"],
  rearSusp: ["Air Suspension", "Leaf Spring"],
  rearAxle: ["Single Reduction", "Double Reduction", "Hub Reduction"],
  display: ["Digital", "Analog", "None"],
  passengerDoor: ["Pneumatic / Outward", "Manual / Outward", "Pneumatic / Sliding"],
  lights: ["LED", "Halogen", "LED or Halogen"],
  tyres: ["295/80 R 22.5", "295/80 R 22.5 (Dual)", "275/80 R 22.5", "10.00 R 20", "9.00 R 20"],
};

const CABIN_CHECKS = [
  ["readingLights", "Reading Lights"],
  ["usbCharging", "USB Charging"],
  ["privacyCurtains", "Privacy Curtains"],
  ["tvEntertainment", "TV Entertainment"],
];

const REQUIRED = {
  1: [
    ["vehicleType", "Vehicle Type"],
    ["categoryId", "Brand Name"],
    ["subCategoryId", "Brand Model"],
    ["name", "Product Name"],
  ],
  2: [
    ["maxPower", "Max Power"],
    ["gvw", "GVW / GCW"],
    ["fuelTank", "Fuel Tank"],
    ["payload", "Payload"],
    ["chassisType", "Chassis Type"],
  ],
  3: [["engine", "Engine"]],
  4: [["cabinConfig", "Cabin Configuration"]],
  5: [],
  6: [
    ["featuredImage", "Featured Image"],
    ["wheelbase", "Wheelbase"],
    ["length", "Overall Length"],
    ["frontTyre", "Front Tyre"],
    ["rearTyre", "Rear Tyre"],
  ],
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const INITIAL_FORM = {
  // 1
  vehicleType: "",
  brandName: "",
  categoryId: "",
  subCategoryId: "",
  model: "",
  name: "",
  // 2
  fuelType: "",
  emissionNorms: "",
  maxPower: "",
  gvw: "",
  kerbWeight: "",
  payload: "",
  fuelTank: "",
  bodyOption: "",
  chassisType: "",
  // 3
  engine: "",
  engineCylinders: "",
  gearBox: "",
  transmission: "",
  clutch: "",
  maxTorque: "",
  hasAltFuelTank: false,
  altFuelTank: "",
  // 4
  cabinConfig: "",
  seatingLayout: "",
  seatType: "",
  acType: "",
  acTonnage: "",
  seatingCapacity: "",
  lowerBerthCount: "",
  upperBerthCount: "",
  hasToilet: false,
  toiletWashroom: "None",
  readingLights: false,
  usbCharging: false,
  privacyCurtains: false,
  tvEntertainment: false,
  luggageBootCapacity: "",
  // 5
  turningCircleRadius: "",
  groundClearance: "",
  suspensionType: "",
  frontSuspension: "",
  rearSuspension: "",
  rearAxle: "",
  brakingSystem: "",
  frontBrakes: "",
  rearBrakes: "",
  abs: false,
  airConditioning: false,
  rearViewCamera: false,
  parkingBrakes: false,
  parkingBrakeType: "",
  powerSteering: "",
  seatBelts: false,
  tubelessTyres: false,
  firstAidKit: false,
  emergencyExit: false,
  hatrack: "",
  driverDisplay: "",
  adjustableDriverSeat: "",
  passengerDoor: "",
  battery: "",
  lights: "",
  alternator: "",
  sideWindows: "",
  luggageBoot: "",
  // 6
  featuredImage: "",
  interiorGallery: [],
  exteriorGallery: [],
  wheelbase: "",
  length: "",
  width: "",
  height: "",
  frontOverhang: "",
  rearOverhang: "",
  frontTyre: "",
  rearTyre: "",
  price: "",
  colorName: "",
  colorCode: "#1e3a8a",
  description: "",
  status: "active",
  customSpecs: [],
};

/* ------------------------------------------------------------------ */
/* Small presentational pieces                                         */
/* ------------------------------------------------------------------ */
function SeatPreview({ layout }) {
  const m = /^(\d)x(\d)$/.exec(layout || "");
  if (!m) return null;
  const left = Number(m[1]);
  const right = Number(m[2]);
  const rows = [0, 1];
  return (
    <div className="pcm-seat-preview" aria-hidden="true">
      <div className="pcm-seat-rows">
        {rows.map((r) => (
          <div className="pcm-seat-row" key={r}>
            {Array.from({ length: left }).map((_, i) => (
              <span className="pcm-seat" key={`l${i}`} />
            ))}
            <span className="pcm-seat-gap" />
            {Array.from({ length: right }).map((_, i) => (
              <span className="pcm-seat" key={`r${i}`} />
            ))}
          </div>
        ))}
      </div>
      <span className="pcm-seat-caption">{layout}</span>
    </div>
  );
}

const UploadIcon = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 16V4" />
    <path d="M7 9l5-5 5 5" />
    <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
  </svg>
);

const CameraIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
    <circle cx="12" cy="13" r="4" />
  </svg>
);

function Card({ title, onAdd, children }) {
  return (
    <section className="pcm-card">
      <div className="pcm-card-head">
        <h3 className="pcm-card-title">{title}</h3>
        {onAdd && (
          <button type="button" className="pcm-btn pcm-btn-gold" onClick={onAdd}>
            + Add Specs
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function DropZone({ label, required, error, urls, multiple, onFiles, onRemove }) {
  const [over, setOver] = useState(false);
  const fileRef = useRef(null);
  const camRef = useRef(null);
  const shown = urls.slice(0, 3);

  const pick = (e) => {
    onFiles(Array.from(e.target.files || []));
    e.target.value = "";
  };

  return (
    <div className={`pcm-field ${error ? "has-error" : ""}`}>
      <label className="pcm-label">
        {label}
        {required && <span className="pcm-req">*</span>}
      </label>
      <div
        className={`pcm-drop ${over ? "is-over" : ""}`}
        role="button"
        tabIndex={0}
        onClick={() => fileRef.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          onFiles(Array.from(e.dataTransfer.files || []));
        }}
      >
        <UploadIcon />
        <span>Click or Drag files to upload</span>
        <small>(Max 5MB, JPG/PNG)</small>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg" multiple={multiple} hidden onChange={pick} />
      </div>
      <div className="pcm-thumbs">
        {shown.length === 0 && <div className="pcm-thumb" />}
        {shown.map((u, i) => (
          <div className="pcm-thumb" key={u + i}>
            <img src={u} alt="" />
            <button type="button" className="pcm-thumb-x" aria-label="Remove image" onClick={() => onRemove(i)}>
              &times;
            </button>
          </div>
        ))}
        {urls.length > 3 && <span className="pcm-hint">+{urls.length - 3} more</span>}
        <button type="button" className="pcm-camera" aria-label="Take photo" onClick={() => camRef.current?.click()}>
          <CameraIcon />
        </button>
        <input ref={camRef} type="file" accept="image/png,image/jpeg" capture="environment" hidden onChange={pick} />
      </div>
      {error && <span className="pcm-error-text">{label} is required</span>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function ProductCreateMaroon() {
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const editId = searchParams.get("id") || location.state?.item?._id || "";
  const isViewMode = location.state?.mode === "view" || location.pathname.endsWith("/view");

  const normalizeProductItem = (item) => {
    if (!item || typeof item !== "object") return null;
    const idOf = (v) => (v && typeof v === "object" ? v._id : v) || "";
    const catId = idOf(item.categoryId);
    const subId = idOf(item.subcategoryId || item.subCategoryId);
    const vt = item.vehicleType || item.categoryId?.vehicleType || "";
    const bn = item.brandName || item.brand || item.categoryId?.name || "";
    const bm = item.brandModel || item.model || item.subcategoryId?.name || "";

    const pr = item.pricing || {};
    const sp = item.specifications || {};
    const flatSpecs = {
      ...(typeof item.specs === "object" && item.specs ? item.specs : {}),
      ...(typeof item.truckSpecs === "object" && item.truckSpecs ? item.truckSpecs : {}),
      ...(sp.payloadGvwAndAxle || {}),
      ...(sp.engineGearboxSuspensionAndDimensions || {}),
      ...(sp.cabinComfortAndLoadBody || {}),
      ...(sp.brakingTelematicsAndSafety || {}),
      ...(sp.performanceAndDimensions || {}),
      ...(sp.engineTransmissionAndChassis || {}),
      ...(sp.ergonomicsConsoleAndLighting || {}),
      ...(sp.brakesTyresAndSafety || {}),
      ...(sp.headlineSpecsAndPerformance || {}),
      ...(sp.engineTransmissionAndDimensions || {}),
      ...(sp.sunroofComfortAndInfotainment || {}),
      ...(sp.cameraSafetyAndAdas || {}),
      ...(sp.capacityDimensionsAndFuel || {}),
      ...(sp.enginePowertrainAndSuspension || {}),
      ...(sp.bodyHvacAndPassengerComfort || {}),
      ...(sp.brakingSafetyAndCompliance || {}),
    };

    const catImgs = item.categorizedImages || {};
    const toImgObjs = (arr) =>
      Array.isArray(arr)
        ? arr.map((x) => (typeof x === "string" ? { url: x } : x)).filter((x) => x && x.url)
        : [];
    const fallbackImgObjs = toImgObjs(
      Array.isArray(item.galleryImages) && item.galleryImages.length
        ? item.galleryImages
        : item.image
          ? [item.image]
          : []
    );

    const exteriorImages =
      toImgObjs(item.exteriorImages).length > 0
        ? toImgObjs(item.exteriorImages)
        : toImgObjs(catImgs.outsideExterior || catImgs.outsideThreeQuarter).length > 0
          ? toImgObjs(catImgs.outsideExterior || catImgs.outsideThreeQuarter)
          : fallbackImgObjs;
    const sideProfileImages =
      toImgObjs(item.sideProfileImages).length > 0
        ? toImgObjs(item.sideProfileImages)
        : toImgObjs(catImgs.sideProfileAndLoadDeck || catImgs.sideProfile);
    const interiorImages =
      toImgObjs(item.interiorImages).length > 0
        ? toImgObjs(item.interiorImages)
        : toImgObjs(catImgs.cabinInterior || catImgs.insideInterior || catImgs.cockpitCloseUp);

    const pick = (...vals) => vals.find((v) => v !== undefined && v !== null && v !== "");

    const normalizedVariants = Array.isArray(item.variants)
      ? item.variants.map((v) => ({
        ...v,
        name: v.name || v.variantName || v.variantOrDeckLength || (v.color === "Standard" ? "" : v.color) || "",
        variantName: v.variantName || v.name || (v.color === "Standard" ? "" : v.color) || "",
        brakesConsole: v.brakesConsole || v.brakesOrConsole || "",
        gvwGearbox: v.gvwGearbox || v.gvwOrGearbox || "",
        acType: v.acType || v.ac || "AC",
        price: v.exShowroomPrice !== undefined && v.exShowroomPrice !== "" ? String(v.exShowroomPrice) : v.price !== undefined && v.price !== null ? String(v.price) : "",
      }))
      : item.variants;

    const normalizedExtraSpecs = Array.isArray(item.extraSpecs)
      ? item.extraSpecs.map((s) => ({
        ...s,
        tab: s.tab || s.tabName || "Basic Information",
        key: s.key || s.specName || "",
        value: s.value || s.specValue || "",
      }))
      : item.extraSpecs;

    return {
      ...flatSpecs,
      ...item,
      ...(Array.isArray(normalizedVariants) ? { variants: normalizedVariants } : {}),
      ...(Array.isArray(normalizedExtraSpecs) ? { extraSpecs: normalizedExtraSpecs } : {}),
      categoryId: catId,
      subCategoryId: subId,
      subcategoryId: subId,
      vehicleType: vt,
      brandName: bn,
      brand: bn,
      brandModel: bm,
      model: bm,
      featuredImage: item.featuredImage || item.image || "",
      heroImage: item.heroImage || item.image || "",
      primaryHeroImageUrl: item.primaryHeroImageUrl || catImgs.heroTransparent || item.image || "",
      exteriorImages,
      sideProfileImages,
      interiorImages,
      priceMin: pick(item.priceMin, pr.exShowroomMin, item.price ? String(item.price) : ""),
      priceMax: pick(item.priceMax, pr.exShowroomMax, ""),
      minPrice: pick(item.minPrice, pr.exShowroomMinLakh ? String(pr.exShowroomMinLakh) : "", item.price ? String(item.price) : ""),
      maxPrice: pick(item.maxPrice, pr.exShowroomMaxLakh ? String(pr.exShowroomMaxLakh) : "", ""),
      onRoadPrice: pick(item.onRoadPrice, pr.onRoadEstimate, ""),
      startingEmi: pick(item.startingEmi, pr.startingEmi, ""),
      monthlyEmi: pick(item.monthlyEmi, pr.startingMonthlyEmi ? String(pr.startingMonthlyEmi) : "", ""),
      warranty: pick(item.warranty, pr.warranty, ""),
      launchStatus: pick(item.launchStatus, pr.launchStatus, ""),
      cargoApplication: pick(item.cargoApplication, pr.primaryCargoApplication, ""),
      // Truck spec aliases
      gvw: pick(item.gvw, flatSpecs.grossVehicleWeight, ""),
      payload: pick(item.payload, flatSpecs.ratedPayloadCapacity, ""),
      kerbWeight: pick(item.kerbWeight, flatSpecs.kerbChassisWeight, ""),
      axleConfig: pick(item.axleConfig, flatSpecs.axleConfiguration, ""),
      tyreCount: pick(item.tyreCount, flatSpecs.numberOfTyres, ""),
      deckLengthOrTipper: pick(item.deckLengthOrTipper, flatSpecs.cargoDeckLengthOrTipperVolume, ""),
      mileage: pick(item.mileage, flatSpecs.overallMileageOrEvRange, flatSpecs.mileageOrRange, flatSpecs.mileageOrEvRange, ""),
      fuelAndAdblue: pick(item.fuelAndAdblue, flatSpecs.fuelTankAdBlueOrBatteryCapacity, ""),
      gradeability: pick(item.gradeability, flatSpecs.maxGradeability, ""),
      engineModel: pick(item.engineModel, flatSpecs.engineOrMotorModel, flatSpecs.engineOrMotorCode, ""),
      displacementCylinders: pick(item.displacementCylinders, flatSpecs.engineDisplacementAndCylinders, flatSpecs.engineDisplacementOrBattery, ""),
      gearbox: pick(item.gearbox, flatSpecs.gearboxAndCrawlerSpeeds, flatSpecs.transmissionGearbox, ""),
      clutchType: pick(item.clutchType, flatSpecs.clutchTypeAndDiameter, ""),
      axleType: pick(item.axleType, flatSpecs.frontAndRearAxleType, ""),
      dimensionsLwh: pick(item.dimensionsLwh, flatSpecs.overallLengthWidthHeight, flatSpecs.lengthWidthHeight, ""),
      groundClearanceTurning: pick(item.groundClearanceTurning, flatSpecs.groundClearanceAndTurningRadius, flatSpecs.groundClearanceAndWheelbase, ""),
      tiltMechanism: pick(item.tiltMechanism, flatSpecs.tiltableCabinMechanism, ""),
      loadBodyStyles: pick(item.loadBodyStyles, flatSpecs.availableLoadBodyStyles, ""),
      driveModes: pick(item.driveModes, flatSpecs.loadBasedDriveModes, ""),
      driverSeat: pick(item.driverSeat, flatSpecs.driverSeatAndSeatingCapacity, ""),
      steeringCruise: pick(item.steeringCruise, flatSpecs.steeringAndCruiseControl, ""),
      instrumentInfotainment: pick(item.instrumentInfotainment, flatSpecs.instrumentDisplayAndInfotainment, ""),
      serviceParkingBrakes: pick(item.serviceParkingBrakes, flatSpecs.serviceAndParkingBrakes, ""),
      absEsc: pick(item.absEsc, flatSpecs.absAndElectronicStability, ""),
      auxiliaryBrake: pick(item.auxiliaryBrake, flatSpecs.auxiliaryOrExhaustBrake, ""),
      hillStartDiffLock: pick(item.hillStartDiffLock, flatSpecs.hillStartAidAndDifferentialLock, ""),
      fleetTelematics: pick(item.fleetTelematics, flatSpecs.fleetTelematicsAndGps, ""),
      driverSafetyReverse: pick(item.driverSafetyReverse, flatSpecs.driverSafetyAndReverseAssist, ""),
      // Bike spec aliases
      displacement: pick(item.displacement, flatSpecs.engineDisplacementOrBattery, ""),
      fuelTankOrBoot: pick(item.fuelTankOrBoot, flatSpecs.fuelTankOrBootCapacity, ""),
      accelerationOrCharge: pick(item.accelerationOrCharge, flatSpecs.accelerationOrChargingTime, ""),
      engineType: pick(item.engineType, flatSpecs.engineOrMotorType, ""),
      boreStrokeRatio: pick(item.boreStrokeRatio, flatSpecs.boreStrokeAndCompression, ""),
      fuelDeliveryNorm: pick(item.fuelDeliveryNorm, flatSpecs.fuelDeliveryAndEmission, ""),
      chassisType: pick(item.chassisType, flatSpecs.chassisFrameType, ""),
      groundClearanceWheelbase: pick(item.groundClearanceWheelbase, flatSpecs.groundClearanceAndWheelbase, ""),
      consoleType: pick(item.consoleType, flatSpecs.instrumentConsoleType, ""),
      lightingSetup: pick(item.lightingSetup, flatSpecs.headlampTailAndIndicators, ""),
      chargingKeyless: pick(item.chargingKeyless, flatSpecs.chargingPortAndKeyless, ""),
      seatPillionComfort: pick(item.seatPillionComfort, flatSpecs.seatAndPillionComfort, ""),
      absBraking: pick(item.absBraking, flatSpecs.absBrakingSystem, ""),
      frontBrake: pick(item.frontBrake, flatSpecs.frontBrakeTypeAndSize, ""),
      rearBrake: pick(item.rearBrake, flatSpecs.rearBrakeTypeAndSize, ""),
      tyreSize: pick(item.tyreSize, flatSpecs.frontAndRearTyreSize, ""),
      wheelTyreType: pick(item.wheelTyreType, flatSpecs.wheelAndTyreType, ""),
      riderAidsSafety: pick(item.riderAidsSafety, flatSpecs.electronicRiderAidsAndSafety, ""),
      // Car spec aliases
      seatingCapacity: pick(item.seatingCapacity, flatSpecs.seatingCapacityAndRows, ""),
      bootSpace: pick(item.bootSpace, flatSpecs.bootSpaceVolume, ""),
      fuelTank: pick(item.fuelTank, flatSpecs.fuelTankOrChargingTime, ""),
      acceleration: pick(item.acceleration, flatSpecs.zeroToHundredAcceleration, ""),
      engineCode: pick(item.engineCode, flatSpecs.engineOrMotorCode, ""),
      cylindersValves: pick(item.cylindersValves, flatSpecs.cylindersAndValves, ""),
      aspiration: pick(item.aspiration, flatSpecs.aspirationOrTurboType, ""),
      drivetrain: pick(item.drivetrain, flatSpecs.drivetrainType, ""),
      tyreWheelSize: pick(item.tyreWheelSize, flatSpecs.tyreAndAlloyWheelSize, ""),
      sunroofType: pick(item.sunroofType, flatSpecs.sunroofOrConvertibleType, ""),
      sunroofControls: pick(item.sunroofControls, flatSpecs.roofSunroofControls, ""),
      seatUpholstery: pick(item.seatUpholstery, flatSpecs.seatUpholsteryAndColor, ""),
      ventilatedSeats: pick(item.ventilatedSeats, flatSpecs.ventilatedAndPoweredSeats, ""),
      climateControl: pick(item.climateControl, flatSpecs.climateControlAndRearAc, ""),
      infotainment: pick(item.infotainment, flatSpecs.infotainmentTouchscreen, ""),
      digitalCluster: pick(item.digitalCluster, flatSpecs.digitalInstrumentCluster, ""),
      carPlayAndroidAuto: pick(item.carPlayAndroidAuto, flatSpecs.carPlayAndAndroidAuto, ""),
      audioSystem: pick(item.audioSystem, flatSpecs.audioAndSpeakerSystem, ""),
      advanceInternet: pick(item.advanceInternet, flatSpecs.connectedTech, ""),
      wirelessChargerUsb: pick(item.wirelessChargerUsb, flatSpecs.wirelessChargerAndUsb, ""),
      ambientAirPurifier: pick(item.ambientAirPurifier, flatSpecs.ambientLightingAndAirPurifier, ""),
      backCamera: pick(item.backCamera, flatSpecs.backOrSurroundCamera, ""),
      airbags: pick(item.airbags, flatSpecs.airbagsCountAndCoverage, ""),
      escHillAssist: pick(item.escHillAssist, flatSpecs.electronicStabilityAndHillAssist, ""),
      adasFeatures: pick(item.adasFeatures, flatSpecs.adasFeaturesIncluded, ""),
      tpmsIsofixEpb: pick(item.tpmsIsofixEpb, flatSpecs.tpmsIsofixAndParkingBrake, ""),
      // Bus spec aliases
      seatingLayout: pick(item.seatingLayout, flatSpecs.seatingOrBerthLayout, "2x2 Pushback Seater"),
      totalCapacity: pick(item.totalCapacity, flatSpecs.totalCapacity, ""),
      overallLength: pick(item.overallLength, flatSpecs.overallBusLength, "12m (Standard Coach)"),
      dimensions: pick(item.dimensions, flatSpecs.overallWidthAndHeight, ""),
      dieselTank: pick(item.dieselTank, flatSpecs.dieselFuelTankLitres ? String(flatSpecs.dieselFuelTankLitres) : "", ""),
      adBlueTank: pick(item.adBlueTank, flatSpecs.adBlueDefTankLitres ? String(flatSpecs.adBlueDefTankLitres) : "", ""),
      cylinders: pick(item.cylinders, flatSpecs.numberOfCylinders, "6 Cylinders"),
      axleLayout: pick(item.axleLayout, flatSpecs.axleAndEngineLayout, "4x2 Front Engine"),
      bodyConstruction: pick(item.bodyConstruction, flatSpecs.bodyConstructionType, "Factory-Built Monocoque"),
      hvac: pick(item.hvac, flatSpecs.airConditioningHvac, "Roof-Mounted Ducted AC with Individual Louvers"),
      luggageBoot: pick(item.luggageBoot, flatSpecs.underFloorLuggageBoot, ""),
      passengerDoor: pick(item.passengerDoor, flatSpecs.passengerEntryDoor, "Pneumatic Jackknife Door (Front)"),
      steeringSystem: pick(item.steeringSystem, flatSpecs.steeringSystem, "Hydraulic Power Tilt & Telescopic"),
      primaryBraking: pick(item.primaryBraking, flatSpecs.primaryBrakingSystem, "Dual Circuit Full Air S-Cam + ABS"),
      retarder: pick(item.retarder, flatSpecs.auxiliaryOrHillRetarder, "Electromagnetic Retarder"),
      fireSafety: pick(item.fireSafety, flatSpecs.fireSafetySystem, "FDSS (Engine + Passenger Fire Suppression)"),
      speedLimiter: pick(item.speedLimiter, flatSpecs.factorySpeedLimiter, "80 km/h (Highway / Stage Carriage)"),
      aisCompliance: item.aisCompliance || flatSpecs.aisComplianceAndSurveillance || [],
      exteriorGallery: item.exteriorGallery || (Array.isArray(catImgs.exteriorGallery) ? catImgs.exteriorGallery.join(", ") : ""),
      interiorGallery: item.interiorGallery || (Array.isArray(catImgs.interiorGallery) ? catImgs.interiorGallery.join(", ") : ""),
      brochurePdf: item.brochurePdf || item.mediaLinks?.technicalSpecBrochurePdfUrl || "",
      youtubeVideo: item.youtubeVideo || item.mediaLinks?.youtubeWalkaroundVideoUrl || "",
    };
  };

  const [editItem, setEditItem] = useState(() => normalizeProductItem(location.state?.item));
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [form, setForm] = useState(() => ({
    ...INITIAL_FORM,
    ...(normalizeProductItem(location.state?.item) || {}),
  }));
  const [errors, setErrors] = useState({});
  const [terms, setTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);

  useEffect(() => {
    if (!editId) return;
    getProductById(editId)
      .then((res) => {
        const found = res?.data?.product || res?.data?.data || null;
        if (found) {
          const norm = normalizeProductItem(found);
          setEditItem(norm);
          setForm((prev) => ({ ...prev, ...norm }));
          return;
        }
        return getProducts().then((allRes) => {
          const list = allRes?.data?.products || allRes?.data?.data || allRes?.data || [];
          const fallbackFound = Array.isArray(list) ? list.find((p) => String(p._id) === String(editId)) : null;
          if (fallbackFound) {
            const norm = normalizeProductItem(fallbackFound);
            setEditItem(norm);
            setForm((prev) => ({ ...prev, ...norm }));
          }
        });
      })
      .catch(() => { });
  }, [editId]);

  useEffect(() => {
    if (!editItem || editItem.vehicleType || categories.length === 0) return;
    const cat = categories.find((c) => String(c._id) === String(editItem.categoryId));
    if (cat?.vehicleType) {
      setEditItem((prev) => (prev ? { ...prev, vehicleType: cat.vehicleType, brandName: prev.brandName || cat.name || "" } : prev));
      setForm((prev) => ({ ...prev, vehicleType: cat.vehicleType, brandName: prev.brandName || cat.name || "" }));
    }
  }, [categories, editItem]);

  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: false } : prev));
  };

  /* ----- data loading -----
     Category    = vehicle type + brand   (category.name / category.brandName)
     SubCategory = vehicle model          (subCategory.categoryId -> category._id)
     Load both once, up front, so every wizard (Bus / Truck / Bike / Car / Commercial)
     can build its Type -> Brand -> Model dropdowns from the same data. */
  useEffect(() => {
    getCategories()
      .then((res) => {
        const raw = res?.data?.categories || res?.data?.data || res?.data || [];
        setCategories(Array.isArray(raw) ? raw : []);
      })
      .catch(() => {
        setCategories([]);
        toast.error("Failed to load vehicle types & brands.");
      });
    getSubCategories()
      .then((res) => {
        const raw =
          res?.data?.SubCategories || res?.data?.subCategories || res?.data?.data || res?.data || [];
        setSubCategories(Array.isArray(raw) ? raw : []);
      })
      .catch(() => {
        setSubCategories([]);
        toast.error("Failed to load vehicle models.");
      });
  }, []);

  // Selector reports { brandModel } (wizard naming); this page's form calls it `model`.
  const applyVehicle = (patch) => {
    const { brandModel, ...rest } = patch;
    setForm((p) => ({ ...p, ...rest, ...(brandModel !== undefined ? { model: brandModel } : {}) }));
    setErrors((p) => ({ ...p, vehicleType: false, categoryId: false, subCategoryId: false, name: false }));
  };

  // Called by a wizard when its Vehicle Type dropdown changes -> may swap to another wizard.
  const handleVehicleTypeChange = (vt) => {
    setForm((f) => ({ ...f, vehicleType: vt }));
    setStep(1);
  };

  // Wizards save `brandName` / `brandModel` / `subCategoryId`; the product list and the
  // storefront read `brand` / `model` / `subcategoryId`, so send both spellings.
  const withVehicleIdentity = (d) => {
    const { specs: _dropSpecs, __v: _dropV, createdAt: _dropC, updatedAt: _dropU, ...clean } = d || {};
    return {
      ...clean,
      brand: clean.brandName,
      model: clean.brandModel,
      subcategoryId: clean.subCategoryId,
    };
  };

  const productSuggestions = [
    `${form.brandName} ${form.model}`.trim(),
    `${form.brandName} ${form.model} ${form.vehicleType}`.trim(),
  ].filter((s, i, a) => s && a.indexOf(s) === i);

  /* ----- uploads ----- */
  const uploadFiles = async (files, field, multiple) => {
    const valid = files.filter((f) => {
      if (!/^image\/(png|jpe?g)$/i.test(f.type)) {
        toast.error(`${f.name}: only JPG / PNG allowed`);
        return false;
      }
      if (f.size > MAX_IMAGE_BYTES) {
        toast.error(`${f.name}: larger than 5MB`);
        return false;
      }
      return true;
    });
    if (!valid.length) return;
    try {
      const uploaded = await Promise.all(
        valid.map(async (file) => {
          const fd = new FormData();
          fd.append("file", file);
          const res = await uploadImage(fd);
          return res?.data?.imageUrl || res?.data?.url || res?.data?.data?.url || "";
        })
      );
      const urls = uploaded.filter(Boolean);
      if (!urls.length) throw new Error("no url");
      if (multiple) {
        setForm((prev) => ({ ...prev, [field]: [...(prev[field] || []), ...urls] }));
      } else {
        set(field, urls[0]);
      }
      toast.success("Image uploaded");
    } catch {
      toast.error("Image upload failed");
    }
  };

  /* ----- custom specs ("+ Add Specs") ----- */
  const addSpec = (section) =>
    setForm((prev) => ({
      ...prev,
      customSpecs: [...prev.customSpecs, { id: Date.now() + Math.random(), section, key: "", value: "" }],
    }));
  const updateSpec = (id, patch) =>
    setForm((prev) => ({
      ...prev,
      customSpecs: prev.customSpecs.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  const removeSpec = (id) =>
    setForm((prev) => ({ ...prev, customSpecs: prev.customSpecs.filter((s) => s.id !== id) }));

  const renderSpecs = (section) =>
    form.customSpecs
      .filter((s) => s.section === section)
      .map((s) => (
        <div className="pcm-spec-row" key={s.id}>
          <div className="pcm-field">
            <label className="pcm-label">Spec Name</label>
            <input className="pcm-input" placeholder="e.g. Wheel Size" value={s.key} onChange={(e) => updateSpec(s.id, { key: e.target.value })} />
          </div>
          <div className="pcm-field">
            <label className="pcm-label">Value</label>
            <input className="pcm-input" placeholder="e.g. 22.5 inch" value={s.value} onChange={(e) => updateSpec(s.id, { value: e.target.value })} />
          </div>
          <button type="button" className="pcm-icon-btn" aria-label="Remove spec" onClick={() => removeSpec(s.id)}>
            &times;
          </button>
        </div>
      ));

  /* ----- field helpers (plain functions -> no remount / focus loss) ----- */
  const wrap = (key, label, required, control, hint) => (
    <div className={`pcm-field ${errors[key] ? "has-error" : ""}`} key={key}>
      <label className="pcm-label">
        {label}
        {required && <span className="pcm-req">*</span>}
        {hint && <span className="pcm-hint"> {hint}</span>}
      </label>
      {control}
      {errors[key] && <span className="pcm-error-text">{label} is required</span>}
    </div>
  );

  const text = (key, label, { required, placeholder, type = "text", hint } = {}) =>
    wrap(
      key,
      label,
      required,
      <input
        className="pcm-input"
        type={type}
        placeholder={placeholder || ""}
        value={form[key]}
        onChange={(e) => set(key, e.target.value)}
      />,
      hint
    );

  const select = (key, label, options, { required, placeholder = "Select", disabled } = {}) =>
    wrap(
      key,
      label,
      required,
      <select className="pcm-select" value={form[key]} disabled={disabled} onChange={(e) => set(key, e.target.value)}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );

  const toggle = (key, label, extra) => (
    <div className="pcm-field" key={key}>
      <label className="pcm-label">{label}</label>
      <div className="pcm-toggle-row">
        <button
          type="button"
          role="switch"
          aria-checked={Boolean(form[key])}
          aria-label={label}
          className={`pcm-toggle ${form[key] ? "is-on" : ""}`}
          onClick={() => set(key, !form[key])}
        >
          {form[key] ? "Yes" : "No"}
        </button>
        {extra}
      </div>
    </div>
  );

  const check = (key, label) => (
    <label className="pcm-check" key={key}>
      <input type="checkbox" checked={Boolean(form[key])} onChange={(e) => set(key, e.target.checked)} />
      <span>{label}</span>
    </label>
  );

  /* ----- navigation / validation ----- */
  const validate = (n) => {
    const missing = REQUIRED[n].filter(([k]) => {
      const v = form[k];
      return Array.isArray(v) ? v.length === 0 : !String(v || "").trim();
    });
    const next = {};
    missing.forEach(([k]) => (next[k] = true));
    setErrors((prev) => ({ ...prev, ...next }));
    if (missing.length) {
      toast.error(`Please fill: ${missing.map(([, l]) => l).join(", ")}`);
      return false;
    }
    return true;
  };

  const goNext = () => {
    if (!validate(step)) return;
    setStep((s) => Math.min(6, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const goBack = () => setStep((s) => Math.max(1, s - 1));

  const handleSubmit = async (status) => {
    if (status === "draft") {
      if (!form.name.trim()) {
        setErrors((p) => ({ ...p, name: true }));
        toast.error("Please enter Product Name");
        setStep(1);
        return;
      }
    } else {
      for (let n = 1; n <= 6; n += 1) {
        if (!validate(n)) {
          setStep(n);
          return;
        }
      }
      if (!form.description.trim()) {
        setErrors((p) => ({ ...p, description: true }));
        toast.error("Please enter a Description");
        return;
      }
      if (!terms) {
        setTermsError(true);
        toast.error("Please accept the Terms & Conditions");
        return;
      }
    }

    setLoading(true);
    try {
      const { hasToilet, hasAltFuelTank, customSpecs, ...rest } = form;
      const slug = form.name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      const payload = {
        ...rest,
        brand: form.brandName,
        slug: slug || `product-${Date.now()}`,
        subcategoryId: form.subCategoryId,
        image: form.featuredImage,
        variants:
          form.colorName.trim() || form.price.trim()
            ? [
              {
                color: form.colorName.trim() || "Standard",
                colorCode: form.colorCode || "#1e3a8a",
                price: Number(form.price) || 0,
                images: form.featuredImage ? [{ url: form.featuredImage, alt: form.name }] : [],
              },
            ]
            : editItem?.variants || [],
        toiletWashroom: hasToilet ? form.toiletWashroom : "None",
        altFuelTank: hasAltFuelTank ? form.altFuelTank : "",
        customSpecs: customSpecs
          .filter((s) => s.key.trim())
          .map(({ section, key, value }) => ({ section, key, value })),
        status,
      };
      if (editItem?._id) {
        await updateProduct({ _id: editItem._id, ...payload });
        toast.success("Product updated successfully");
      } else {
        await createProduct(payload);
        toast.success(status === "draft" ? "Product saved as draft" : "Product created successfully");
      }
      const p = window.location.pathname;
      const listPath = p.includes("/superadmin/vehicles-services/new-vehicles-catalog")
        ? "/superadmin/vehicles-services/new-vehicles-catalog"
        : p.includes("/superadmin/vehicles-services/catalog-products")
          ? "/superadmin/vehicles-services/catalog-products"
          : p.includes("/superadmin/dashboard")
            ? "/superadmin/dashboard/New/category/sub-category/products"
            : "/dashboard/New/category/sub-category/products";
      navigate(listPath);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to create product");
    } finally {
      setLoading(false);
    }
  };

  const showSeater = form.cabinConfig !== "Sleeper / Berth Only";
  const showBerth = form.cabinConfig === "Sleeper / Berth Only" || form.cabinConfig === "Seater + Berth Combo";
  const [catLabel, subCatLabel] = CATEGORY_BY_TYPE[form.vehicleType] || ["", ""];

  const nextBtn = (
    <button type="button" className="pcm-btn pcm-btn-primary" onClick={goNext}>
      Save &amp; Next
    </button>
  );
  const bottomActions = (
    <div className="pcm-actions">
      {step > 1 && (
        <button type="button" className="pcm-btn pcm-btn-ghost" onClick={goBack}>
          Back
        </button>
      )}
      {nextBtn}
    </div>
  );

  /* ------------------------------------------------------------------ */
  return (
    <div className="pcm-page">
      <header className="pcm-header">
        <button type="button" className="pcm-back" onClick={() => navigate(-1)} aria-label="Back">
          &larr;
        </button>
        <h1 className="pcm-title">
          {editItem?._id ? (isViewMode ? "View / Edit Product" : "Edit Product") : "Create Product"}
        </h1>
      </header>

      <nav className="pcm-stepper-wrap" aria-label="Create product steps">
        <div className="pcm-stepper">
          {getStepsForType(form.vehicleType).map((s) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <div key={s.id} className={`pcm-step ${active ? "is-active" : done ? "is-done" : ""}`} style={{ zIndex: active ? 2 : 1 }}>
                <button type="button" className="pcm-step-btn" aria-current={active ? "step" : undefined} onClick={() => setStep(s.id)}>
                  <span>{s.label}</span>
                  {done && <span className="pcm-step-check">&#10003;</span>}
                </button>
                {active && <span className="pcm-step-dot" />}
              </div>
            );
          })}
        </div>
      </nav>

      {String(form?.vehicleType || "").toLowerCase().includes("bus") ? (
        <BusProductWizard
          activeStep={step}
          onStepChange={setStep}
          vehicleType={form.vehicleType}
          onVehicleTypeChange={handleVehicleTypeChange}
          categories={categories}
          subCategories={subCategories}
          initialData={editItem}
          isEdit={Boolean(editItem?._id)}
          onSubmitProduct={async (busData) => {
            try {
              const payload = withVehicleIdentity(busData);
              if (editItem?._id) {
                await updateProduct({ _id: editItem._id, ...payload });
                toast.success("Bus product updated!");
              } else {
                await createProduct(payload);
                toast.success("Bus product published!");
              }
              const p = window.location.pathname;
      const listPath = p.includes("/superadmin/vehicles-services/new-vehicles-catalog")
        ? "/superadmin/vehicles-services/new-vehicles-catalog"
        : p.includes("/superadmin/vehicles-services/catalog-products")
          ? "/superadmin/vehicles-services/catalog-products"
          : p.includes("/superadmin/dashboard")
            ? "/superadmin/dashboard/New/category/sub-category/products"
            : "/dashboard/New/category/sub-category/products";
      navigate(listPath);
            } catch (err) {
              console.error("Bus submit error:", err);
              const msg = err?.response?.data?.message || err?.message;
              toast.error(msg || (editItem?._id ? "Failed to update bus product." : "Failed to publish bus product."));
            }
          }}
        />
      ) : String(form?.vehicleType || "").toLowerCase().includes("truck") ? (
        <TruckProductWizard
          activeStep={step}
          onStepChange={setStep}
          categories={categories}
          subCategories={subCategories}
          vehicleType={form.vehicleType}
          onVehicleTypeChange={handleVehicleTypeChange}
          initialData={editItem}
          isEdit={Boolean(editItem?._id)}
          onSubmitProduct={async (truckData) => {
            try {
              const payload = withVehicleIdentity(truckData);
              if (editItem?._id) {
                await updateProduct({ _id: editItem._id, ...payload });
                toast.success("Truck product updated!");
              } else {
                await createProduct(payload);
                toast.success("Truck product published!");
              }
              const p = window.location.pathname;
      const listPath = p.includes("/superadmin/vehicles-services/new-vehicles-catalog")
        ? "/superadmin/vehicles-services/new-vehicles-catalog"
        : p.includes("/superadmin/vehicles-services/catalog-products")
          ? "/superadmin/vehicles-services/catalog-products"
          : p.includes("/superadmin/dashboard")
            ? "/superadmin/dashboard/New/category/sub-category/products"
            : "/dashboard/New/category/sub-category/products";
      navigate(listPath);
            } catch (err) {
              toast.error(
                err?.response?.data?.message ||
                  err?.response?.data?.error ||
                  (editItem?._id ? "Failed to update truck product." : "Failed to publish truck product.")
              );
            }
          }}
        />
      ) : String(form?.vehicleType || "").toLowerCase().includes("bike") || String(form?.vehicleType || "").toLowerCase().includes("scooter") ? (
        <BikeProductWizard
          activeStep={step}
          onStepChange={setStep}
          categories={categories}
          subCategories={subCategories}
          vehicleType={form.vehicleType}
          onVehicleTypeChange={handleVehicleTypeChange}
          initialData={editItem}
          isEdit={Boolean(editItem?._id)}
          onSubmitProduct={async (bikeData) => {
            try {
              const payload = withVehicleIdentity(bikeData);
              if (editItem?._id) {
                await updateProduct({ _id: editItem._id, ...payload });
                toast.success("Bike product updated!");
              } else {
                await createProduct(payload);
                toast.success("Bike product published!");
              }
              const p = window.location.pathname;
      const listPath = p.includes("/superadmin/vehicles-services/new-vehicles-catalog")
        ? "/superadmin/vehicles-services/new-vehicles-catalog"
        : p.includes("/superadmin/vehicles-services/catalog-products")
          ? "/superadmin/vehicles-services/catalog-products"
          : p.includes("/superadmin/dashboard")
            ? "/superadmin/dashboard/New/category/sub-category/products"
            : "/dashboard/New/category/sub-category/products";
      navigate(listPath);
            } catch {
              toast.error(editItem?._id ? "Failed to update bike product." : "Failed to publish bike product.");
            }
          }}
        />
      ) : String(form?.vehicleType || "").toLowerCase().includes("car") || String(form?.vehicleType || "").toLowerCase().includes("suv") ? (
        <CarProductWizard
          activeStep={step}
          onStepChange={setStep}
          categories={categories}
          subCategories={subCategories}
          vehicleType={form.vehicleType}
          onVehicleTypeChange={handleVehicleTypeChange}
          initialData={editItem}
          isEdit={Boolean(editItem?._id)}
          onSubmitProduct={async (carData) => {
            try {
              const payload = withVehicleIdentity(carData);
              if (editItem?._id) {
                await updateProduct({ _id: editItem._id, ...payload });
                toast.success("Car product updated!");
              } else {
                await createProduct(payload);
                toast.success("Car product published!");
              }
              const p = window.location.pathname;
      const listPath = p.includes("/superadmin/vehicles-services/new-vehicles-catalog")
        ? "/superadmin/vehicles-services/new-vehicles-catalog"
        : p.includes("/superadmin/vehicles-services/catalog-products")
          ? "/superadmin/vehicles-services/catalog-products"
          : p.includes("/superadmin/dashboard")
            ? "/superadmin/dashboard/New/category/sub-category/products"
            : "/dashboard/New/category/sub-category/products";
      navigate(listPath);
            } catch {
              toast.error(editItem?._id ? "Failed to update car product." : "Failed to publish car product.");
            }
          }}
        />
      ) : String(form?.vehicleType || "").toLowerCase().includes("commercial") || String(form?.vehicleType || "").toLowerCase().includes("van") ? (
        <CommercialProductWizard
          categories={categories}
          subCategories={subCategories}
          vehicleType={form.vehicleType}
          onVehicleTypeChange={handleVehicleTypeChange}
          initialData={editItem}
          isEdit={Boolean(editItem?._id)}
          onSubmitProduct={async (commData) => {
            try {
              const payload = withVehicleIdentity(commData);
              if (editItem?._id) {
                await updateProduct({ _id: editItem._id, ...payload });
                toast.success("Commercial vehicle updated!");
              } else {
                await createProduct(payload);
                toast.success("Commercial vehicle published!");
              }
              const p = window.location.pathname;
      const listPath = p.includes("/superadmin/vehicles-services/new-vehicles-catalog")
        ? "/superadmin/vehicles-services/new-vehicles-catalog"
        : p.includes("/superadmin/vehicles-services/catalog-products")
          ? "/superadmin/vehicles-services/catalog-products"
          : p.includes("/superadmin/dashboard")
            ? "/superadmin/dashboard/New/category/sub-category/products"
            : "/dashboard/New/category/sub-category/products";
      navigate(listPath);
            } catch {
              toast.error(editItem?._id ? "Failed to update commercial vehicle." : "Failed to publish commercial vehicle.");
            }
          }}
        />
      ) : (
        <div className="pcm-container">
          {/* ---------- Vehicle / brand / model card (all steps) ---------- */}
          {step === 1 ? (
            <Card title="Vehicle Type & Brand & Model">
              <div className="pcm-grid-4">
                <VehicleSelector
                  categories={categories}
                  subCategories={subCategories}
                  value={{ ...form, brandModel: form.model }}
                  onChange={applyVehicle}
                  fieldClassName="pcm-field"
                  selectClassName="pcm-select"
                />
                {wrap(
                  "name",
                  "Product Name",
                  true,
                  <>
                    <input
                      className="pcm-input"
                      list="pcm-product-names"
                      placeholder="Select or type product name"
                      value={form.name}
                      onChange={(e) => set("name", e.target.value)}
                    />
                    <datalist id="pcm-product-names">
                      {productSuggestions.map((s) => (
                        <option key={s} value={s} />
                      ))}
                    </datalist>
                  </>
                )}
              </div>
              <div className="pcm-actions pcm-mt">{nextBtn}</div>
            </Card>
          ) : (
            <Card title="Vehicle Type & Brand & Model">
              <div className="pcm-summary">
                {[
                  ["Vehicle Type", form.vehicleType],
                  ["Brand Name", form.brandName],
                  ["Category", catLabel],
                  ["Model", form.model],
                  ["Product Name", form.name],
                  ["Sub-Category", subCatLabel],
                  ["Sub-SubCategory", "-"],
                ].map(([l, v]) => (
                  <div key={l}>
                    <div className="pcm-summary-label">{l}</div>
                    <div className="pcm-summary-value">{v || "-"}</div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* ---------- STEP 2 ---------- */}
          {step === 2 && (
            <Card title="Key Specs">
              <div className="pcm-with-side">
                <div className="pcm-grid-3">
                  {text("maxPower", "Max Power", { required: true, placeholder: "e.g. 197 hp" })}
                  {text("gvw", "GVW / GCW", { required: true, placeholder: "e.g. 16200 kg" })}
                  {select("bodyOption", "Body Option", OPT.bodyOption)}
                  {text("fuelTank", "Fuel Tank", { required: true, placeholder: "e.g. 185 Ltr" })}
                  {text("payload", "Payload", { required: true, placeholder: "e.g. 12070" })}
                  {select("chassisType", "Chassis Type", OPT.chassisType, { required: true })}
                </div>
                <div className="pcm-side">
                  <button type="button" className="pcm-btn pcm-btn-primary" onClick={() => addSpec("keySpecs")}>
                    + Add Specs
                  </button>
                  {nextBtn}
                </div>
              </div>
              <div className="pcm-grid-3 pcm-mt">
                {select("fuelType", "Fuel Type", OPT.fuelType)}
                {select("emissionNorms", "Emission Norms", OPT.emission)}
                {text("kerbWeight", "Kerb Weight", { placeholder: "e.g. 4130 kg" })}
              </div>
              {renderSpecs("keySpecs")}
            </Card>
          )}

          {/* ---------- STEP 3 ---------- */}
          {step === 3 && (
            <>
              <Card title="Engine & Transmission" onAdd={() => addSpec("engine")}>
                <div className="pcm-grid-4">
                  {text("engine", "Engine", { required: true, placeholder: "e.g. H series, CRS" })}
                  {select("engineCylinders", "Engine Cylinders", OPT.cylinders)}
                  {text("gearBox", "Gear Box", { placeholder: "e.g. 6-Speed" })}
                  {select("transmission", "Transmission", OPT.transmission)}
                  {select("clutch", "Clutch", OPT.clutch)}
                  {select("emissionNorms", "Emission Norms", OPT.emission)}
                  {select("fuelType", "Fuel Type", OPT.fuelType)}
                </div>
                {renderSpecs("engine")}
              </Card>

              <Card title="Engine Output & Capacity">
                <div className="pcm-grid-4">
                  {text("maxTorque", "Max Torque", { placeholder: "e.g. 700 Nm" })}
                  {text("maxPower", "Max Power", { placeholder: "e.g. 197 hp" })}
                  {text("fuelTank", "Fuel Tank Capacity", { placeholder: "e.g. 185 Ltr" })}
                  {toggle(
                    "hasAltFuelTank",
                    "Alternate Tank (optional)",
                    <input
                      className="pcm-input"
                      placeholder="e.g. 239 Ltr"
                      disabled={!form.hasAltFuelTank}
                      value={form.altFuelTank}
                      onChange={(e) => set("altFuelTank", e.target.value)}
                    />
                  )}
                </div>
              </Card>
              {bottomActions}
            </>
          )}

          {/* ---------- STEP 4 ---------- */}
          {step === 4 && (
            <>
              <Card title="Cabin Type & Seating Layout" onAdd={() => addSpec("cabin")}>
                <div className="pcm-grid-4">
                  {select("cabinConfig", "Cabin Configuration", OPT.cabinConfig, { required: true })}
                  {wrap(
                    "seatingLayout",
                    "Seating Layout",
                    false,
                    <div className="pcm-layout-wrap">
                      <select className="pcm-select" value={form.seatingLayout} onChange={(e) => set("seatingLayout", e.target.value)}>
                        <option value="">Select</option>
                        {OPT.seatingLayout.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                      <SeatPreview layout={form.seatingLayout} />
                    </div>
                  )}
                  {select("seatType", "Seat Type", OPT.seatType)}
                  {select("acType", "AC / Non-AC", OPT.acType)}
                </div>
                {renderSpecs("cabin")}
              </Card>

              <Card title="Capacity & Count Details">
                <div className="pcm-grid-4">
                  {showSeater && text("seatingCapacity", "Seating Capacity", { placeholder: "e.g. 32+D" })}
                  {showBerth && text("lowerBerthCount", "Lower Berth Count", { type: "number", placeholder: "0" })}
                  {showBerth && text("upperBerthCount", "Upper Berth Count", { type: "number", placeholder: "0" })}
                  {text("luggageBootCapacity", "Luggage Boot Capacity", { placeholder: "e.g. 5 cu.m" })}
                </div>

                <h4 className="pcm-subtitle pcm-mt">Amenities</h4>
                <div className="pcm-grid-4">
                  {toggle(
                    "hasToilet",
                    "Toilet / Washroom",
                    <select
                      className="pcm-select"
                      value={form.toiletWashroom}
                      disabled={!form.hasToilet}
                      onChange={(e) => set("toiletWashroom", e.target.value)}
                    >
                      {OPT.toilet.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <div className="pcm-checks pcm-mt">{CABIN_CHECKS.map(([k, l]) => check(k, l))}</div>
              </Card>
              {bottomActions}
            </>
          )}

          {/* ---------- STEP 5 ---------- */}
          {step === 5 && (
            <>
              <Card title="Performance, Safety & Comfort" onAdd={() => addSpec("safety")}>
                <div className="pcm-grid-4">
                  {select("suspensionType", "Suspension Type", OPT.suspension)}
                  {select("brakingSystem", "Braking System", OPT.braking)}
                  {select("powerSteering", "Power Steering", OPT.yesNo)}
                  {toggle(
                    "parkingBrakes",
                    "Parking Brakes",
                    <select
                      className="pcm-select"
                      value={form.parkingBrakeType}
                      disabled={!form.parkingBrakes}
                      onChange={(e) => set("parkingBrakeType", e.target.value)}
                    >
                      <option value="">Type</option>
                      {OPT.parkingBrake.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <div className="pcm-checks pcm-mt">
                  {check("abs", "ABS")}
                  {check("airConditioning", "Air Conditioning")}
                  {check("rearViewCamera", "Rear View Camera")}
                  {check("seatBelts", "Seat Belts")}
                </div>
                {renderSpecs("safety")}
              </Card>

              <Card title="Safety & Comfort">
                <div className="pcm-grid-4">
                  {select("frontBrakes", "Front Brakes", OPT.frontBrakes)}
                  {select("rearBrakes", "Rear Brakes", OPT.rearBrakes)}
                  {toggle("tubelessTyres", "Tubeless Tyres")}
                  {toggle("firstAidKit", "First Aid Kit")}
                  {select("frontSuspension", "Front Suspension", OPT.frontSusp)}
                  {select("rearSuspension", "Rear Suspension", OPT.rearSusp)}
                  {select("rearAxle", "Rear Axle", OPT.rearAxle)}
                  {select("hatrack", "Hatrack", OPT.yesNo)}
                </div>
              </Card>

              <Card title="Electrics & Mechanicals">
                <div className="pcm-grid-4">
                  {select("driverDisplay", "Driver Information Display", OPT.display)}
                  {select("adjustableDriverSeat", "Adjustable Driver Seat", OPT.yesNo)}
                  {select("passengerDoor", "Passenger Door", OPT.passengerDoor)}
                  {text("battery", "Battery", { placeholder: "e.g. 24V - 150Ah" })}
                  {toggle("emergencyExit", "Emergency Exit")}
                  {select("lights", "Lights", OPT.lights)}
                  {text("alternator", "Alternator", { placeholder: "e.g. 85 Amps" })}
                  {select("sideWindows", "Side Windows", OPT.yesNo)}
                  {select("luggageBoot", "Luggage Boot", OPT.yesNo)}
                  {text("groundClearance", "Ground Clearance", { placeholder: "e.g. 220 mm" })}
                  {text("turningCircleRadius", "Turning Circle Radius", { placeholder: "e.g. 9.5 m" })}
                </div>
              </Card>
              {bottomActions}
            </>
          )}

          {/* ---------- STEP 6 ---------- */}
          {step === 6 && (
            <>
              <Card title="Media Upload">
                <div className="pcm-grid-3">
                  <DropZone
                    label="Featured Image"
                    required
                    error={errors.featuredImage}
                    urls={form.featuredImage ? [form.featuredImage] : []}
                    multiple={false}
                    onFiles={(f) => uploadFiles(f.slice(0, 1), "featuredImage", false)}
                    onRemove={() => set("featuredImage", "")}
                  />
                  <DropZone
                    label="Interior Gallery"
                    urls={form.interiorGallery}
                    multiple
                    onFiles={(f) => uploadFiles(f, "interiorGallery", true)}
                    onRemove={(i) => set("interiorGallery", form.interiorGallery.filter((_, x) => x !== i))}
                  />
                  <DropZone
                    label="Exterior Gallery"
                    urls={form.exteriorGallery}
                    multiple
                    onFiles={(f) => uploadFiles(f, "exteriorGallery", true)}
                    onRemove={(i) => set("exteriorGallery", form.exteriorGallery.filter((_, x) => x !== i))}
                  />
                </div>
                <p className="pcm-note">Allowed file formats: JPG, PNG. Aspect ratio 16:9 recommended.</p>
              </Card>

              <Card title="Physical Dimensions">
                <div className="pcm-grid-4">
                  {text("wheelbase", "Wheelbase (mm)", { required: true, placeholder: "e.g. 5340" })}
                  {text("length", "Overall Length (mm)", { required: true, placeholder: "e.g. 10800" })}
                  {text("frontOverhang", "Front Overhang (mm)", { placeholder: "e.g. 1820" })}
                  {text("rearOverhang", "Rear Overhang (mm)", { placeholder: "e.g. 3210" })}
                  {text("width", "Overall Width (mm)", { placeholder: "e.g. 2550" })}
                  {text("height", "Overall Height (mm)", { placeholder: "e.g. 3450" })}
                  {select("frontTyre", "Front Tyre", OPT.tyres, { required: true })}
                  {select("rearTyre", "Rear Tyre", OPT.tyres, { required: true })}
                </div>
              </Card>

              <Card title="Pricing & Description">
                <div className="pcm-grid-4">
                  {text("price", "Price (₹)", { type: "number", placeholder: "e.g. 2450000" })}
                  {text("colorName", "Color Name", { placeholder: "e.g. White, Blue" })}
                  {wrap(
                    "colorCode",
                    "Color Code",
                    false,
                    <input
                      className="pcm-input"
                      type="color"
                      value={form.colorCode}
                      onChange={(e) => set("colorCode", e.target.value)}
                    />
                  )}
                </div>
                <div className={`pcm-field pcm-mt ${errors.description ? "has-error" : ""}`}>
                  <label className="pcm-label">
                    Description<span className="pcm-req">*</span>
                  </label>
                  <textarea
                    className="pcm-textarea"
                    rows={3}
                    placeholder="Enter product description"
                    value={form.description}
                    onChange={(e) => set("description", e.target.value)}
                  />
                  {errors.description && <span className="pcm-error-text">Description is required</span>}
                </div>
              </Card>

              <Card title="Approval & Finalize">
                <div className={`pcm-approval ${termsError ? "has-error" : ""}`}>
                  <label className="pcm-check">
                    <input
                      type="checkbox"
                      checked={terms}
                      onChange={(e) => {
                        setTerms(e.target.checked);
                        setTermsError(false);
                      }}
                    />
                    <span>Accept Terms and Conditions &amp; Compliance Checks</span>
                  </label>
                  <div className="pcm-actions">
                    <button type="button" className="pcm-btn pcm-btn-ghost" onClick={goBack}>
                      Back
                    </button>
                    <button type="button" className="pcm-btn pcm-btn-primary" disabled={loading} onClick={() => handleSubmit("draft")}>
                      Save Draft
                    </button>
                    <button type="button" className="pcm-btn pcm-btn-gold" disabled={loading} onClick={() => handleSubmit("active")}>
                      {loading ? "Publishing..." : "Publish Product"}
                    </button>
                  </div>
                </div>
              </Card>
            </>
          )}
        </div>
      )}
    </div>
  );
}
