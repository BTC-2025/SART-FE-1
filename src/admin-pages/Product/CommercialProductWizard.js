import React, { useState } from "react";
import VehicleSelector from "./VehicleSelector";

const STEPS = [
  "1. Commercial Van & Brand",
  "2. Payload & Seating",
  "3. Engine & Powertrain",
  "4. Cabin & Cargo",
  "5. Safety & Compliance",
  "6. Media & Publish",
];

export default function CommercialProductWizard({ categories = [], subCategories = [], vehicleType, onVehicleTypeChange, onSubmitProduct, initialData, isEdit }) {
  const [step, setStep] = useState(0);
  const [data, setData] = useState({
    vehicleType: vehicleType || "commercial vans",
    categoryId: "",
    subCategoryId: "",
    brandName: "",
    brandModel: "",
    name: "",
    fuelType: "Diesel",
    priceMin: "",
    priceMax: "",
    gvw: "",
    payload: "",
    seatingCapacity: "",
    engineModel: "",
    maxPower: "",
    heroImage: "",
    publishStatus: "Published",
  });

  React.useEffect(() => {
    if (initialData && typeof initialData === "object") {
      setData((prev) => ({
        ...prev,
        ...initialData,
        vehicleType: initialData.vehicleType || prev.vehicleType,
      }));
    }
  }, [initialData]);

  const setField = (k, v) => setData((p) => ({ ...p, [k]: v }));

  // Vehicle Type -> Brand -> Model changes (also tells the page which wizard to show)
  const applyVehicle = (patch) => {
    setData((p) => ({ ...p, ...patch }));
    if (patch.vehicleType !== undefined && onVehicleTypeChange) onVehicleTypeChange(patch.vehicleType);
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (step < 5) setStep((s) => s + 1);
    else if (!data.categoryId || !data.subCategoryId || !String(data.name || "").trim()) setStep(0); // brand / model / name missing -> back to step 1
    else if (onSubmitProduct) onSubmitProduct(data);
  };

  return (
    <div className="pcm-wrap">
      <form onSubmit={handleNext} className="pcm-card space-y-4">
        {step === 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <VehicleSelector
              categories={categories}
              subCategories={subCategories}
              value={data}
              onChange={applyVehicle}
            />
            <input className="kanchira-input" required placeholder="Product / Variant Title" value={data.name} onChange={(e) => setField("name", e.target.value)} />
            <select className="kanchira-input" value={data.fuelType} onChange={(e) => setField("fuelType", e.target.value)}>
              <option>Diesel</option>
              <option>CNG</option>
              <option>Electric (EV)</option>
            </select>
            <input className="kanchira-input" placeholder="Min Price (₹ Lakh)" value={data.priceMin} onChange={(e) => setField("priceMin", e.target.value)} />
            <input className="kanchira-input" placeholder="Max Price (₹ Lakh)" value={data.priceMax} onChange={(e) => setField("priceMax", e.target.value)} />
          </div>
        )}
        {step === 1 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input className="kanchira-input" placeholder="GVW (kg)" value={data.gvw} onChange={(e) => setField("gvw", e.target.value)} />
            <input className="kanchira-input" placeholder="Payload (kg)" value={data.payload} onChange={(e) => setField("payload", e.target.value)} />
            <input className="kanchira-input" placeholder="Seating Capacity" value={data.seatingCapacity} onChange={(e) => setField("seatingCapacity", e.target.value)} />
          </div>
        )}
        {step === 2 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input className="kanchira-input" placeholder="Engine / Motor Model" value={data.engineModel} onChange={(e) => setField("engineModel", e.target.value)} />
            <input className="kanchira-input" placeholder="Max Power" value={data.maxPower} onChange={(e) => setField("maxPower", e.target.value)} />
          </div>
        )}
        {step === 3 && (
          <input className="kanchira-input" placeholder="Cabin & Cargo Body Details" onChange={(e) => setField("cabinDetails", e.target.value)} />
        )}
        {step === 4 && (
          <input className="kanchira-input" placeholder="Safety & Compliance (ABS, AIS-140)" onChange={(e) => setField("safetyDetails", e.target.value)} />
        )}
        {step === 5 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input className="kanchira-input" placeholder="Hero Image URL" value={data.heroImage} onChange={(e) => setField("heroImage", e.target.value)} />
            <select className="kanchira-input" value={data.publishStatus} onChange={(e) => setField("publishStatus", e.target.value)}>
              <option>Published</option>
              <option>Draft</option>
            </select>
          </div>
        )}
        <div className="flex justify-between pt-4">
          <button type="button" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))} className="px-4 py-2 rounded-lg border border-gray-300 text-sm cursor-pointer disabled:opacity-40">Previous</button>
          <button type="submit" className="px-5 py-2 rounded-lg bg-[#52378A] text-white text-sm font-medium cursor-pointer">{step === 5 ? (isEdit ? "Update Commercial Vehicle" : "Publish Commercial Vehicle") : "Save & Next"}</button>
        </div>
      </form>
    </div>
  );
}
