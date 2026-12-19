const mongoose = require('mongoose');

const eligibilityConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    minAge: {
      type: Number,
      default: Number(process.env.MIN_DONOR_AGE) || 18,
      min: 18,
      max: 30,
    },
    maxAge: {
      type: Number,
      default: Number(process.env.MAX_DONOR_AGE) || 65,
      min: 45,
      max: 75,
    },
    minWeightKg: {
      type: Number,
      default: Number(process.env.MIN_DONOR_WEIGHT_KG) || 50,
      min: 45,
      max: 80,
    },
    minHemoglobinMale: {
      type: Number,
      default: 13.0,
    },
    minHemoglobinFemale: {
      type: Number,
      default: 12.5,
    },
    minHemoglobinDefault: {
      type: Number,
      default: 12.5,
    },
    donationCooldownDays: {
      type: Number,
      default: Number(process.env.DONATION_COOLDOWN_DAYS) || 90,
      min: 56,
      max: 180,
    },
    defaultSearchRadiusKm: {
      type: Number,
      default: Number(process.env.DEFAULT_SEARCH_RADIUS_KM) || 25,
      min: 5,
      max: 200,
    },
    maxSearchRadiusKm: {
      type: Number,
      default: 100,
      min: 25,
      max: 500,
    },
    lowStockThresholdUnits: {
      type: Number,
      default: 5,
      min: 1,
      max: 50,
    },
    expiryAlertDays: {
      type: Number,
      default: 7,
      min: 1,
      max: 30,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('EligibilityConfig', eligibilityConfigSchema);
