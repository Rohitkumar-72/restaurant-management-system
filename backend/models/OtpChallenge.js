const mongoose = require('mongoose');

const otpChallengeSchema = new mongoose.Schema(
  {
    mobile: { type: String, required: true, unique: true, trim: true },
    otpHash: { type: String, required: true, select: false },
    otpSalt: { type: String, required: true, select: false },
    expiresAt: { type: Date, required: true },
    nextSendAt: { type: Date, required: true },
    attempts: { type: Number, required: true, default: 0 },
    sendCount: { type: Number, required: true, default: 0 },
    windowStartedAt: { type: Date, required: true },
    tableId: { type: mongoose.Schema.Types.ObjectId, ref: 'Table', default: null },
    tableNumber: { type: String, trim: true, maxlength: 20, default: null },
    tableIdentifier: { type: String, trim: true, lowercase: true, maxlength: 80, default: null },
  },
  { timestamps: true },
);

otpChallengeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.models.OtpChallenge
  || mongoose.model('OtpChallenge', otpChallengeSchema);
