import React from "react";

export const TRUCK_STEPS_CONFIG = [
  {
    id: 2,
    label: "2. Key Specs & Payload",
    sections: [
      {
        heading: "Load Capacity & Pricing",
        fields: [
          { name: "truckCategory", label: "Truck Category", inputType: "select", options: ["Mini Truck / SCV", "Pickup", "LCV", "ICV", "M&HCV", "Tipper", "Trailer"] },
          { name: "fuelType", label: "Fuel Type", inputType: "select", options: ["Diesel", "CNG", "LNG", "Electric"] },
          { name: "exShowroomPrice", label: "Ex-Showroom Price", inputType: "text", placeholder: "₹24.15 - ₹26.21 Lakh" },
          { name: "gvw", label: "GVW / GCW", inputType: "number", unit: "Kgs", placeholder: "18500" },
          { name: "payload", label: "Payload Capacity", inputType: "number", unit: "Kgs", placeholder: "12500" },
          { name: "mileage", label: "Mileage", inputType: "text", placeholder: "6.5 kmpl" },
        ],
      },
    ],
  },
  {
    id: 3,
    label: "3. Engine, Gearbox & Axles",
    sections: [
      {
        heading: "Heavy-Duty Powertrain & Brakes",
        fields: [
          { name: "engineModel", label: "Engine Model", inputType: "text", placeholder: "E494 4-Cyl CRS BS VI" },
          { name: "maxPower", label: "Max Power", inputType: "text", placeholder: "180 HP @ 2400 rpm" },
          { name: "maxTorque", label: "Max Torque", inputType: "text", placeholder: "600 Nm @ 1200-1800 rpm" },
          { name: "axleConfig", label: "Axle Configuration", inputType: "select", options: ["4x2", "6x2", "6x4", "8x2", "10x2"] },
          { name: "tyreCount", label: "Number of Tyres", inputType: "select", options: ["4 Tyres", "6 Tyres", "10 Tyres", "12 Tyres", "14 Tyres", "16 Tyres"] },
          { name: "brakes", label: "Brake System", inputType: "select", options: ["Dual Circuit Full Air S-Cam Brakes", "Hydraulic Brakes", "Disc Brakes"] },
        ],
      },
    ],
  },
  {
    id: 4,
    label: "4. Chassis, Cabin & Deck",
    sections: [
      {
        heading: "Body & Dimensions",
        fields: [
          { name: "bodyOption", label: "Body Option", inputType: "select", options: ["Cab Chassis (CBC)", "High Side Deck (HSD)", "Container / Box", "Tipper", "Reefer"] },
          { name: "cabinType", label: "Cabin Type", inputType: "select", options: ["Day Cabin", "Sleeper Cabin", "Day & Sleeper Cabin", "AC Cabin"] },
          { name: "wheelbase", label: "Wheelbase", inputType: "number", unit: "mm", placeholder: "5490" },
          { name: "loadingLength", label: "Cargo Deck Length", inputType: "text", placeholder: "20 ft / 22 ft" },
          { name: "tiltableCabin", label: "Tiltable Cabin", inputType: "checkbox" },
        ],
      },
    ],
  },
  {
    id: 5,
    label: "5. Fleet Tech & Warranty",
    sections: [
      {
        heading: "Telematics, Safety & Warranty",
        fields: [
          { name: "steering", label: "Power Steering", inputType: "select", options: ["Tilt & Telescopic Power Steering", "Hydraulic Power Steering", "Manual"] },
          { name: "warranty", label: "Standard Warranty", inputType: "text", placeholder: "4 Years / Unlimited Km" },
          { name: "telematics", label: "Live GPS Telematics & Geo-Fencing", inputType: "checkbox" },
          { name: "hillStartAssist", label: "Hill Start Assist", inputType: "checkbox" },
          { name: "abs", label: "ABS Brakes", inputType: "checkbox" },
        ],
      },
    ],
  },
];

export default function TruckStepsContent({ step, specs, onSpecChange, Card, bottomActions }) {
  const activeStep = TRUCK_STEPS_CONFIG.find((s) => s.id === step);
  if (!activeStep) return null;

  return (
    <>
      {activeStep.sections.map((section) => (
        <Card key={section.heading} title={section.heading}>
          <div className="pcm-grid-3">
            {section.fields.map((field) =>
              field.inputType === "checkbox" ? (
                <div className="pcm-field" key={field.name}>
                  <label className="pcm-check" style={{ marginTop: "22px" }}>
                    <input
                      type="checkbox"
                      checked={Boolean(specs[field.name])}
                      onChange={(e) => onSpecChange(field.name, e.target.checked)}
                    />
                    <span>{field.label}</span>
                  </label>
                </div>
              ) : (
                <div className="pcm-field" key={field.name}>
                  <label className="pcm-label">
                    {field.label} {field.unit ? `(${field.unit})` : ""}
                  </label>
                  {field.inputType === "select" ? (
                    <select
                      className="pcm-select"
                      value={specs[field.name] || ""}
                      onChange={(e) => onSpecChange(field.name, e.target.value)}
                    >
                      <option value="">Select {field.label}</option>
                      {(field.options || []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className="pcm-input"
                      type={field.inputType}
                      placeholder={field.placeholder || ""}
                      value={specs[field.name] || ""}
                      onChange={(e) => onSpecChange(field.name, e.target.value)}
                    />
                  )}
                </div>
              )
            )}
          </div>
        </Card>
      ))}
      {bottomActions}
    </>
  );
}
