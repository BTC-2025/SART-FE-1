const mongoose = require("mongoose");

const BusinessUserSchema = new mongoose.Schema(
  {
    accountType: {
      type: String,
      enum: ["secondary", "primary"],
      default: "secondary",
    },
    businessType: { type: String, default: "Small Owners / Individual" },
    firstName: { type: String, default: "" },
    lastName: { type: String, default: "" },
    fullName: { type: String, default: "" },
    businessName: { type: String, default: "" },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    password: { type: String, default: "" },
    currentPassword: { type: String, default: "" },
    panNumber: { type: String, default: "" },
    gstin: { type: String, default: "" },
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    isVerified: { type: Boolean, default: false },
    token: { type: String, default: "" },
  },
  { timestamps: true },
);

module.exports =
  mongoose.models.BusinessUser ||
  mongoose.model("BusinessUser", BusinessUserSchema);
