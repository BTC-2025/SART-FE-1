import React from "react";

export const BIKE_STEPS_CONFIG = [
  {
    id: 2,
    label: "2. Key Highlights & Mileage",
    sections: [
      {
        heading: "Pricing & Two-Wheeler Category",
        fields: [
          { name: "category", label: "Two-Wheeler Category", inputType: "select", options: ["Scooter", "Commuter Bike", "Sports Bike", "Cruiser", "Adventure", "Electric"] },
          { name: "fuelType", label: "Fuel Type", inputType: "select", options: ["Petrol", "Electric", "Flex-Fuel"] },
          { name: "exShowroomPrice", label: "Ex-Showroom Price", inputType: "number", unit: "₹", placeholder: "84350" },
          { name: "onRoadPrice", label: "On-Road Price", inputType: "number", unit: "₹", placeholder: "98500" },
          { name: "mileage", label: "Overall / ARAI Mileage", inputType: "text", placeholder: "61.2 kmpl" },
          { name: "topSpeed", label: "Claimed Top Speed", inputType: "number", unit: "kmph", placeholder: "95" },
        ],
      },
    ],
  },
  {
    id: 3,
    label: "3. Engine, Brakes & Tyres",
    sections: [
      {
        heading: "Engine & Transmission",
        fields: [
          { name: "displacement", label: "Displacement", inputType: "number", unit: "cc", placeholder: "149.7" },
          { name: "maxPower", label: "Max Power", inputType: "text", placeholder: "13.2 PS @ 8000 rpm" },
          { name: "maxTorque", label: "Max Torque", inputType: "text", placeholder: "14.2 Nm @ 6500 rpm" },
          { name: "coolingSystem", label: "Cooling System", inputType: "select", options: ["Air Cooled", "Oil Cooled", "Liquid Cooled"] },
          { name: "gearbox", label: "Gearbox", inputType: "select", options: ["Automatic (CVT)", "4-Speed Manual", "5-Speed Manual", "6-Speed Manual"] },
          { name: "startingSystem", label: "Starting System", inputType: "select", options: ["Self Start Only", "Kick & Self Start", "Silent ACG Start"] },
        ],
      },
      {
        heading: "Brakes & Tyres",
        fields: [
          { name: "brakingType", label: "Braking System", inputType: "select", options: ["Combi Brake System (CBS)", "Single-Channel ABS", "Dual-Channel ABS", "Drum"] },
          { name: "frontBrake", label: "Front Brake Type", inputType: "select", options: ["Disc", "Petal Disc", "Drum"] },
          { name: "rearBrake", label: "Rear Brake Type", inputType: "select", options: ["Disc", "Drum"] },
          { name: "tyreType", label: "Tyre Type", inputType: "select", options: ["Tubeless", "Tube"] },
        ],
      },
    ],
  },
  {
    id: 4,
    label: "4. Dimensions & Storage",
    sections: [
      {
        heading: "Dimensions & Capacity",
        fields: [
          { name: "seatHeight", label: "Seat / Saddle Height", inputType: "number", unit: "mm", placeholder: "790" },
          { name: "groundClearance", label: "Ground Clearance", inputType: "number", unit: "mm", placeholder: "163" },
          { name: "kerbWeight", label: "Kerb Weight", inputType: "number", unit: "kg", placeholder: "106" },
          { name: "fuelTank", label: "Fuel Tank Capacity", inputType: "number", unit: "Litres", placeholder: "5.8" },
          { name: "underseatStorage", label: "Underseat Storage", inputType: "number", unit: "Litres", placeholder: "22" },
        ],
      },
    ],
  },
  {
    id: 5,
    label: "5. Console & Electricals",
    sections: [
      {
        heading: "Features & Lighting",
        fields: [
          { name: "consoleType", label: "Instrument Console", inputType: "select", options: ["Analogue", "Semi-Digital", "Full Digital LCD", "Full Color TFT"] },
          { name: "headlight", label: "Headlight Type", inputType: "select", options: ["LED", "LED Projector", "Halogen"] },
          { name: "usbCharging", label: "USB Charging Port", inputType: "select", options: ["Yes", "Optional", "No"] },
          { name: "bluetooth", label: "Bluetooth & Turn-by-Turn Navigation", inputType: "checkbox" },
          { name: "externalFuelFill", label: "External Fuel Filling", inputType: "checkbox" },
        ],
      },
    ],
  },
];

export default function BikeStepsContent({ step, specs, onSpecChange, Card, bottomActions }) {
  const activeStep = BIKE_STEPS_CONFIG.find((s) => s.id === step);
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
