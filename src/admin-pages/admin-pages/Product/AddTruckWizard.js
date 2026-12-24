import React, { useState } from "react";

const TRUCK_BRANDS = {
  "Tata Motors": ["Prima 2830.K", "Signa 5530.S", "Signa 3523.TK", "Ultra T.7", "LPT 1918", "Ace Gold", "Yodha 2.0"],
  "Ashok Leyland": ["AVTR 2820-6x4", "AVTR 5525-4x2", "Ecomet 1615 HE", "Boss 1215", "Bada Dost i4", "Dost+"],
  Mahindra: ["Blazo X 35", "Blazo X 28 Tipper", "Furio 14", "Jayo", "Bolero Pik-Up ExtraLong", "Jeeto Strong"],
  Eicher: ["Pro 6048XP", "Pro 6028TM", "Pro 3019", "Pro 2110XP", "Pro 2049"],
  BharatBenz: ["2823R", "3528CM Tipper", "5528TT Tractor", "1617R", "1217C"],
  "Volvo Trucks": ["FMX 460 8x4 Tipper", "FH 520 Puller", "FM 420 4x2 Tractor"],
};

const TRUCK_STEPS = [
  "1. Truck Category & Brand",
  "2. Payload & Axle Specs",
  "3. Engine, Gearbox & Chassis",
  "4. Cabin & Cargo Body",
  "5. Braking, Gradeability & Safety",
  "6. Fleet Media & Publish",
];

const BODY_STYLE_OPTIONS = [
  "CBC (Cabin with Chassis)",
  "FSD (Fixed Side Deck)",
  "HSD (High Side Deck)",
  "DSD (Drop Side Deck)",
  "Closed Container",
  "Reefer / Refrigerated Box",
  "Rock / Box Tipper",
  "Flatbed Trailer",
];

const TRUCK_SAFETY_OPTIONS = [
  "AIS-140 GPS & Fleet Telematics",
  "Driver Drowsiness Alert",
  "Electronic Stability Control (ESC)",
  "TPMS (Tyre Pressure Monitor)",
  "Hill Start Aid (HSA)",
  "Front & Rear Anti-Roll Bar",
  "Reverse Parking Camera & Buzzer",
];

export default function AddTruckWizard({ onSubmitProduct }) {
  const [activeStep, setActiveStep] = useState(0);
  const [truckData, setTruckData] = useState({
    vehicleType: "trucks / lorries",
    brandName: "",
    brandModel: "",
    productName: "",
    segment: "M&HCV Haulage (16T - 49T)",
    fuelType: "Diesel",
    application: "Market Load & E-Commerce",
    priceMin: "",
    priceMax: "",
    launchStatus: "Newly Launched",
    gvw: "",
    payload: "",
    kerbWeight: "",
    axleConfig: "6x2 (10-Tyre Single Drive)",
    wheelbase: "",
    deckLength: "",
    tipperVolume: "16 Cu.M Rock Scoop",
    dieselTank: "",
    adBlueTank: "",
    cngCapacity: "",
    batteryKwh: "",
    evRange: "",
    engineModel: "",
    displacement: "",
    cylinders: "6 Cylinders",
    maxPower: "",
    maxTorque: "",
    gearbox: "6-Speed Overdrive Manual",
    clutchDiameter: "380mm Organic",
    frontSuspension: "Parabolic Leaf Spring",
    rearSuspension: "Semi-Elliptical Leaf Spring with Helper",
    tyreSize: "",
    cabinType: "Sleeper Cabin (Single Berth)",
    cabinTilt: "Hydraulic Tiltable Cabin",
    cabinAc: "Factory AC + Heater + Blower",
    driveModes: "3-Mode Fuel Coaching (Light / Medium / Heavy)",
    driverSeat: "Pneumatic Air-Suspended Seat",
    bodyStyles: ["CBC (Cabin with Chassis)", "HSD (High Side Deck)"],
    gradeability: "",
    turningRadius: "",
    groundClearance: "",
    brakes: "Dual Circuit Full Air S-Cam + ABS",
    exhaustBrake: "Engine Exhaust Brake",
    diffLock: "None",
    safetyFeatures: ["AIS-140 GPS & Fleet Telematics", "Hill Start Aid (HSA)"],
    heroImageUrl: "",
    cabinImageUrl: "",
    brochureUrl: "",
    publishStatus: "Published",
    variants: [
      { name: "22 ft HSD Sleeper AC", gvw: "28,000 kg", ac: "AC", price: "34.20 Lakh" },
    ],
  });

  const updateField = (field, value) => {
    setTruckData((prev) => ({
      ...prev,
      [field]: value,
      ...(field === "brandName" ? { brandModel: "" } : {}),
    }));
  };

  const toggleArrayItem = (field, item) => {
    setTruckData((prev) => {
      const exists = prev[field].includes(item);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((i) => i !== item) : [...prev[field], item],
      };
    });
  };

  const addVariantRow = () => {
    setTruckData((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        { name: "", gvw: prev.gvw ? `${prev.gvw} kg` : "", ac: "AC", price: "" },
      ],
    }));
  };

  const updateVariantRow = (idx, key, val) => {
    setTruckData((prev) => {
      const updated = [...prev.variants];
      updated[idx] = { ...updated[idx], [key]: val };
      return { ...prev, variants: updated };
    });
  };

  const removeVariantRow = (idx) => {
    setTruckData((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== idx),
    }));
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (activeStep < 5) {
      setActiveStep((s) => s + 1);
    } else if (onSubmitProduct) {
      onSubmitProduct(truckData);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF6EA] p-6 font-sans text-[#3E130E]">
      <div className="max-w-7xl mx-auto">

        <form onSubmit={handleNext} className="bg-[#FDFBF7] border border-[#E5DEC9] rounded-xl p-7 shadow-sm">
          {activeStep === 0 && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold">1. Truck Category, Brand &amp; Pricing</h2>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
                <div>
                  <label className="block text-sm font-bold mb-1.5">Brand Name *</label>
                  <select required value={truckData.brandName} onChange={(e) => updateField("brandName", e.target.value)} className="w-full px-3.5 py-2.5 bg-white border border-[#D4CBB3] rounded-lg text-sm">
                    <option value="">Select Truck Brand</option>
                    {Object.keys(TRUCK_BRANDS).map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1.5">Brand Model *</label>
                  <select required disabled={!truckData.brandName} value={truckData.brandModel} onChange={(e) => updateField("brandModel", e.target.value)} className="w-full px-3.5 py-2.5 bg-white border border-[#D4CBB3] rounded-lg text-sm disabled:bg-[#F5F1E6]">
                    <option value="">{truckData.brandName ? "Select Model" : "Select Brand first"}</option>
                    {(TRUCK_BRANDS[truckData.brandName] || []).map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1.5">Product / Variant Title *</label>
                  <input type="text" required value={truckData.productName} onChange={(e) => updateField("productName", e.target.value)} placeholder="e.g., Prima 2830.K 6x4 Tipper" className="w-full px-3.5 py-2.5 bg-white border border-[#D4CBB3] rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1.5">Truck Body / Segment *</label>
                  <select value={truckData.segment} onChange={(e) => updateField("segment", e.target.value)} className="w-full px-3.5 py-2.5 bg-white border-2 border-[#5C1414] rounded-lg text-sm font-semibold">
                    <option>Mini Truck / SCV (&lt; 3.5T)</option>
                    <option>Pickup Truck</option>
                    <option>LCV (3.5T - 7.5T)</option>
                    <option>ICV (7.5T - 16T)</option>
                    <option>M&amp;HCV Haulage (16T - 49T)</option>
                    <option>Tipper / Dumper</option>
                    <option>Tractor-Trailer (Prime Mover)</option>
                    <option>Bulker / Tanker / Transit Mixer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1.5">Fuel / Powertrain *</label>
                  <select value={truckData.fuelType} onChange={(e) => updateField("fuelType", e.target.value)} className="w-full px-3.5 py-2.5 bg-white border-2 border-[#5C1414] rounded-lg text-sm font-semibold">
                    <option value="Diesel">Diesel</option>
                    <option value="CNG">CNG</option>
                    <option value="LNG">LNG</option>
                    <option value="Electric (EV)">Electric (EV)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1.5">Primary Cargo Application</label>
                  <select value={truckData.application} onChange={(e) => updateField("application", e.target.value)} className="w-full px-3.5 py-2.5 bg-white border border-[#D4CBB3] rounded-lg text-sm">
                    <option>Market Load &amp; E-Commerce</option>
                    <option>Mining, Quarrying &amp; Construction</option>
                    <option>Cement, Steel &amp; Heavy Industrial</option>
                    <option>Containers &amp; Port Logistics</option>
                    <option>Agriculture, Fruits &amp; Dairy</option>
                    <option>FMCG &amp; Cold Chain / Reefer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1.5">Ex-Showroom Min (₹ Lakh)</label>
                  <input type="text" value={truckData.priceMin} onChange={(e) => updateField("priceMin", e.target.value)} placeholder="e.g., 32.50" className="w-full px-3.5 py-2.5 bg-white border border-[#D4CBB3] rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1.5">Ex-Showroom Max (₹ Lakh)</label>
                  <input type="text" value={truckData.priceMax} onChange={(e) => updateField("priceMax", e.target.value)} placeholder="e.g., 38.00" className="w-full px-3.5 py-2.5 bg-white border border-[#D4CBB3] rounded-lg text-sm" />
                </div>
              </div>
            </div>
          )}

          {activeStep === 1 && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold">2. GVW, Payload, Axle &amp; Fuel Tank Specs</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className="block text-sm font-bold mb-1.5">GVW / GCW (kg) *</label>
                  <input type="number" required value={truckData.gvw} onChange={(e) => updateField("gvw", e.target.value)} placeholder="e.g., 28000" className="w-full px-3.5 py-2.5 bg-white border border-[#D4CBB3] rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1.5">Rated Payload Capacity (kg) *</label>
                  <input type="number" required value={truckData.payload} onChange={(e) => updateField("payload", e.target.value)} placeholder="e.g., 18500" className="w-full px-3.5 py-2.5 bg-white border border-[#D4CBB3] rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1.5">Axle Configuration *</label>
                  <select value={truckData.axleConfig} onChange={(e) => updateField("axleConfig", e.target.value)} className="w-full px-3.5 py-2.5 bg-white border border-[#D4CBB3] rounded-lg text-sm">
                    <option>4x2 (4-Tyre / 6-Tyre)</option>
                    <option>4x4 (All-Wheel Drive)</option>
                    <option>6x2 (10-Tyre Single Drive)</option>
                    <option>6x4 (10-Tyre Tandem Drive)</option>
                    <option>8x2 (12-Tyre)</option>
                    <option>8x4 (12-Tyre Tipper/RMC)</option>
                    <option>10x2 (14-Tyre)</option>
                    <option>10x4 (14-Tyre)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1.5">Wheelbase Options (mm) *</label>
                  <input type="text" required value={truckData.wheelbase} onChange={(e) => updateField("wheelbase", e.target.value)} placeholder="e.g., 3880 mm / 4580 mm" className="w-full px-3.5 py-2.5 bg-white border border-[#D4CBB3] rounded-lg text-sm" />
                </div>
              </div>
            </div>
          )}

          {activeStep === 2 && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold">3. Heavy-Duty Engine, Gearbox &amp; Suspension</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className="block text-sm font-bold mb-1.5">Engine / Motor Model</label>
                  <input type="text" value={truckData.engineModel} onChange={(e) => updateField("engineModel", e.target.value)} placeholder="e.g., Cummins ISBe 6.7L" className="w-full px-3.5 py-2.5 bg-white border border-[#D4CBB3] rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1.5">Max Power (HP / kW @ RPM)</label>
                  <input type="text" value={truckData.maxPower} onChange={(e) => updateField("maxPower", e.target.value)} placeholder="e.g., 300 HP @ 2200 rpm" className="w-full px-3.5 py-2.5 bg-white border border-[#D4CBB3] rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1.5">Max Torque (Nm @ RPM)</label>
                  <input type="text" value={truckData.maxTorque} onChange={(e) => updateField("maxTorque", e.target.value)} placeholder="e.g., 1100 Nm @ 1100-1700 rpm" className="w-full px-3.5 py-2.5 bg-white border border-[#D4CBB3] rounded-lg text-sm" />
                </div>
              </div>
            </div>
          )}

          {activeStep === 3 && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold">4. Driver Cabin, HVAC &amp; Cargo Body Options</h2>
              <div className="flex flex-wrap gap-2.5">
                {BODY_STYLE_OPTIONS.map((item) => {
                  const checked = truckData.bodyStyles.includes(item);
                  return (
                    <button type="button" key={item} onClick={() => toggleArrayItem("bodyStyles", item)} className={`px-3.5 py-2 rounded-lg text-xs font-bold border cursor-pointer ${checked ? "bg-[#5C1414] text-white border-[#5C1414]" : "bg-white text-[#3E130E] border-[#D4CBB3]"}`}>
                      {checked ? "✓ " : "+ "} {item}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeStep === 4 && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold">5. Gradeability, Braking System &amp; Fleet Safety</h2>
              <div className="flex flex-wrap gap-2.5">
                {TRUCK_SAFETY_OPTIONS.map((item) => {
                  const checked = truckData.safetyFeatures.includes(item);
                  return (
                    <button type="button" key={item} onClick={() => toggleArrayItem("safetyFeatures", item)} className={`px-3.5 py-2 rounded-lg text-xs font-bold border cursor-pointer ${checked ? "bg-[#5C1414] text-white border-[#5C1414]" : "bg-white text-[#3E130E] border-[#D4CBB3]"}`}>
                      {checked ? "✓ " : "+ "} {item}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeStep === 5 && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold">6. Truck Media, Deck/GVW Variants &amp; Publish</h2>
              <div className="border border-[#E5DEC9] rounded-lg p-4 bg-white">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold">Truck Variants</h3>
                  <button type="button" onClick={addVariantRow} className="px-3 py-1.5 text-xs font-bold rounded bg-[#F3E8CC] text-[#5C1414] cursor-pointer">+ Add Truck Variant</button>
                </div>
                <div className="space-y-2.5">
                  {truckData.variants.map((v, idx) => (
                    <div key={idx} className="grid grid-cols-1 md:grid-cols-5 gap-3 items-center">
                      <input type="text" placeholder="Variant" value={v.name} onChange={(e) => updateVariantRow(idx, "name", e.target.value)} className="md:col-span-2 px-3 py-2 border border-[#D4CBB3] rounded text-sm" />
                      <input type="text" placeholder="GVW" value={v.gvw} onChange={(e) => updateVariantRow(idx, "gvw", e.target.value)} className="px-3 py-2 border border-[#D4CBB3] rounded text-sm" />
                      <input type="text" placeholder="Price" value={v.price} onChange={(e) => updateVariantRow(idx, "price", e.target.value)} className="px-3 py-2 border border-[#D4CBB3] rounded text-sm" />
                      <button type="button" onClick={() => removeVariantRow(idx)} className="px-3 py-2 text-xs font-bold text-red-700 rounded cursor-pointer">Remove</button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between mt-8 pt-4 border-t border-[#ECE5D3]">
            {activeStep > 0 ? (
              <button type="button" onClick={() => setActiveStep((s) => s - 1)} className="px-6 py-2.5 rounded-lg border border-[#5C1414] text-[#5C1414] text-sm font-bold cursor-pointer">
                ← Previous Step
              </button>
            ) : (
              <div />
            )}
            <button type="submit" className="px-7 py-2.5 rounded-lg bg-[#5C1414] hover:bg-[#430D0D] text-white text-sm font-bold shadow-sm cursor-pointer">
              {activeStep === 5 ? "Publish Truck" : "Save & Next"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
