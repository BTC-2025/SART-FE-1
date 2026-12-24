import React from "react";

export const CAR_STEPS_CONFIG = [
  {
    id: 2,
    label: "2. Key Specs & Pricing",
    sections: [
      {
        heading: "Pricing & Car Body",
        fields: [
          { name: "bodyType", label: "Body Type", inputType: "select", options: ["Hatchback", "Compact SUV", "Mid-Size SUV", "Sedan", "MUV / MPV", "Luxury"] },
          { name: "fuelType", label: "Fuel Type", inputType: "select", options: ["Petrol", "Diesel", "CNG", "Electric (EV)", "Hybrid"] },
          { name: "exShowroomPrice", label: "Ex-Showroom Price", inputType: "number", unit: "₹", placeholder: "734000" },
          { name: "onRoadPrice", label: "On-Road Price", inputType: "number", unit: "₹", placeholder: "845000" },
          { name: "mileage", label: "ARAI Mileage / EV Range", inputType: "text", placeholder: "22.35 kmpl" },
          { name: "seatingCapacity", label: "Seating Capacity", inputType: "select", options: ["4 Seater", "5 Seater", "6 Seater", "7 Seater"] },
        ],
      },
    ],
  },
  {
    id: 3,
    label: "3. Engine & Transmission",
    sections: [
      {
        heading: "Powertrain & Drivetrain",
        fields: [
          { name: "displacement", label: "Engine Displacement", inputType: "number", unit: "cc", placeholder: "1197" },
          { name: "maxPower", label: "Max Power", inputType: "text", placeholder: "88.5 bhp @ 6000 rpm" },
          { name: "maxTorque", label: "Max Torque", inputType: "text", placeholder: "113 Nm @ 4400 rpm" },
          { name: "transmission", label: "Transmission", inputType: "select", options: ["Manual", "AMT", "Automatic (AT)", "CVT", "DCT"] },
          { name: "driveType", label: "Drive Type", inputType: "select", options: ["FWD", "RWD", "AWD", "4WD / 4x4"] },
        ],
      },
    ],
  },
  {
    id: 4,
    label: "4. Cabin & Dimensions",
    sections: [
      {
        heading: "Dimensions & Cabin Comfort",
        fields: [
          { name: "bootSpace", label: "Boot Space", inputType: "number", unit: "Litres", placeholder: "318" },
          { name: "groundClearance", label: "Ground Clearance", inputType: "number", unit: "mm", placeholder: "170" },
          { name: "sunroof", label: "Sunroof", inputType: "select", options: ["None", "Single-Pane Sunroof", "Panoramic Sunroof"] },
          { name: "acType", label: "Air Conditioning", inputType: "select", options: ["Manual AC", "Automatic Climate Control", "Dual-Zone Climate Control"] },
          { name: "camera360", label: "360-Degree Camera", inputType: "checkbox" },
          { name: "hud", label: "Heads-Up Display (HUD)", inputType: "checkbox" },
        ],
      },
    ],
  },
  {
    id: 5,
    label: "5. Safety & ADAS",
    sections: [
      {
        heading: "Active & Passive Safety",
        fields: [
          { name: "airbags", label: "Number of Airbags", inputType: "select", options: ["2 Airbags", "4 Airbags", "6 Airbags", "7+ Airbags"] },
          { name: "ncapRating", label: "NCAP Safety Rating", inputType: "select", options: ["5 Star", "4 Star", "3 Star", "Not Tested"] },
          { name: "adasLevel", label: "ADAS Suite", inputType: "select", options: ["None", "Level 1 ADAS", "Level 2 ADAS"] },
          { name: "esp", label: "Electronic Stability Control (ESC)", inputType: "checkbox" },
          { name: "tpms", label: "Tyre Pressure Monitoring (TPMS)", inputType: "checkbox" },
        ],
      },
    ],
  },
];

export default function CarStepsContent({ step, specs, onSpecChange, Card, bottomActions }) {
  const activeStep = CAR_STEPS_CONFIG.find((s) => s.id === step);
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
