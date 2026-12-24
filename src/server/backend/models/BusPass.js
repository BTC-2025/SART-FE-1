const mongoose = require("mongoose");

const busPassSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    state: { type: String, required: true },
    durationType: {
      type: String,
      enum: ["Daily", "Weekly", "Monthly"],
      required: true,
    },
    validityDays: { type: Number, required: true },
    busType: {
      type: String,
      enum: ["Ordinary", "AC"],
      required: true,
    },
    allowedBusTypes: [{ type: String }],
    scope: { type: String, default: "STATE_LOCAL_ONLY" },
    price: { type: Number, required: true },
    exclusionNote: { type: String, default: "" },
    approvalStatus: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },
    rejectionReason: { type: String, default: "" },
    isActive: { type: Boolean, default: false },
    createdBy: { type: String, required: true },
    approvedBy: { type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.models.BusPass || mongoose.model("BusPass", busPassSchema);
