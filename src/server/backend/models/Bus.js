const mongoose = require('mongoose');

const busSchema = new mongoose.Schema(
  {
    busId: { type: String, required: true, unique: true, trim: true }, // e.g., "KA-01-F-1234"
    busNumber: { type: String, required: true, trim: true },           // e.g., "335E"
    state: { type: String, required: true, trim: true },               // e.g., "Karnataka"
    isLocal: { type: Boolean, default: true },
    isAC: { type: Boolean, default: false },
    isAirportBus: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Bus || mongoose.model('Bus', busSchema);
