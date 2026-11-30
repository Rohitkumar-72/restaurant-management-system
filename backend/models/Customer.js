const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 100, default: '' },
    mobile: { type: String, required: true, unique: true, trim: true, match: /^[6-9]\d{9}$/ },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

customerSchema.methods.toSafeObject = function toSafeObject() {
  return {
    id: this._id.toString(),
    name: this.name,
    mobile: this.mobile,
  };
};

module.exports = mongoose.models.Customer || mongoose.model('Customer', customerSchema);
