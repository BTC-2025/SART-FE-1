const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  name: { type: String },
  dob: { type: String },
  phone: { type: String, required: true },
  email: {
    type: String, 
  },
  password: {
    type: String, 
  },
  currentPassword: {
    type: String,
  },
  role: {
    type: String,
    enum: ["SUPER_ADMIN", "ADMIN", "BUSINESS", "CAPTAIN", "USER"],
    default: "USER",
  },
  captainProfile: {
    vehicleCategory: {
      type: String,
      enum: ["BIKE", "AUTO", "CAR"],
    },
    fullName: { type: String },
    dateOfBirth: { type: String },
    generatedEmail: { type: String, lowercase: true, trim: true },
    mobileNumber: { type: String },
    aadhaarNumber: { type: String },
    vehicleNumber: { type: String },
    rcNumber: { type: String },
    licenseNumber: { type: String },
    livePhotoUrl: { type: String },
    verificationStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"],
      default: "PENDING",
    },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "user", default: null },
    approvedAt: { type: Date, default: null },
    isOnline: { type: Boolean, default: false },
  },
  approvalStatus: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
  },
  token: {
    type: String
  }
  ,
  createdAt: { type: Date, default: Date.now },
  newPhone: { type: String },
  newEmail: {
    type: String
  },
  OTP: { type: String },
  isVerified: {
    type: Boolean,
    default: false, 
  },
  OTPExpires: { type: Date },
});

module.exports = mongoose.models.user || mongoose.model("user", UserSchema);
