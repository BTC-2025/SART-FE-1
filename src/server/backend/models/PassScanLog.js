const mongoose = require('mongoose');

const passScanLogSchema = new mongoose.Schema(
  {
    passId: { type: mongoose.Schema.Types.ObjectId, ref: 'UserBusPass', required: true },
    userId: { type: String, required: true },
    busId: { type: String, required: true },
    busNumber: String,
    state: String,
    isAC: Boolean,
    result: { type: String, enum: ['VALID', 'INVALID'], required: true },
    reason: { type: String, default: 'Verified' },
  },
  { timestamps: true }
);

module.exports = mongoose.models.PassScanLog || mongoose.model('PassScanLog', passScanLogSchema);
