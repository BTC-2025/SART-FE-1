import React, { useState } from "react";
import VehicleSelector from "./VehicleSelector";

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
  vehicleType,
  onVehicleTypeChange,
  categories = [],
  subCategories = [],
  onSubmitProduct,
  saving = false,
}) {
  const [step, setStep] = useState(1);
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
    brochurePdf: "",
    youtubeVideo: "",
    featuredTag: "None",
    publishStatus: "Published",
    variants: [{ variantName: "", wheelbase: "", acType: "AC", price: "" }],
  });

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

  const handlePublish = (e) => {
    e.preventDefault();
    // Type / brand / model / product name are filled on step 1 - send the admin back if they are missing.
    if (!data.categoryId || !data.subCategoryId || !String(data.name || "").trim()) {
      setStep(1);
      return;
    }
    if (onSubmitProduct) onSubmitProduct(data);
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
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="pcm-label">Primary Transparent Hero Image URL</label>
                <input className="kanchira-input" placeholder="https://..." value={data.heroImage} onChange={(e) => setField("heroImage", e.target.value)} />
              </div>
              <div>
                <label className="pcm-label">Exterior Gallery Images (comma-separated URLs)</label>
                <input className="kanchira-input" placeholder="https://..., https://..." value={data.exteriorGallery} onChange={(e) => setField("exteriorGallery", e.target.value)} />
              </div>
              <div>
                <label className="pcm-label">Interior / Cabin Gallery Images (comma-separated URLs)</label>
                <input className="kanchira-input" placeholder="https://..., https://..." value={data.interiorGallery} onChange={(e) => setField("interiorGallery", e.target.value)} />
              </div>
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
                    <input className="kanchira-input" placeholder="Variant Name" value={v.variantName} onChange={(e) => {
                      const next = [...data.variants]; next[i].variantName = e.target.value; setField("variants", next);
                    }} />
                    <input className="kanchira-input" placeholder="Wheelbase" value={v.wheelbase} onChange={(e) => {
                      const next = [...data.variants]; next[i].wheelbase = e.target.value; setField("variants", next);
                    }} />
                    <select className="kanchira-input" value={v.acType} onChange={(e) => {
                      const next = [...data.variants]; next[i].acType = e.target.value; setField("variants", next);
                    }}>
                      <option>AC</option>
                      <option>Non-AC</option>
                    </select>
                    <input className="kanchira-input" placeholder="Ex-Showroom Price" value={v.price} onChange={(e) => {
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
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#52378A] text-white text-sm font-medium cursor-pointer"
            >
              {saving ? "Publishing..." : "Publish Bus"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
