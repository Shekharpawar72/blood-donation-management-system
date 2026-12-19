const mongoose = require('mongoose');
const { BLOOD_GROUPS } = require('../utils/bloodCompatibility');

const donorSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    bloodGroup: {
      type: String,
      enum: BLOOD_GROUPS,
      required: [true, 'Blood group is required'],
    },
    dateOfBirth: {
      type: Date,
      default: null,
    },
    age: {
      type: Number,
      required: [true, 'Age is required'],
      min: [18, 'Donor must be at least 18 years old'],
      max: [65, 'Donor age cannot exceed 65 years'],
    },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other'],
      default: 'Male',
    },
    weightKg: {
      type: Number,
      required: [true, 'Weight in kg is required'],
      min: [45, 'Weight must be at least 45 kg'],
    },
    hemoglobinLevel: {
      type: Number,
      default: 13.5,
      min: [8, 'Hemoglobin level is out of valid range'],
      max: [22, 'Hemoglobin level is out of valid range'],
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    lastDonationDate: {
      type: Date,
      default: null,
    },
    nextEligibleDate: {
      type: Date,
      default: null,
    },
    totalDonations: {
      type: Number,
      default: 0,
      min: 0,
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    state: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        // GeoJSON order: [longitude, latitude]
        type: [Number],
        required: true,
        default: [77.209, 28.6139],
        validate: {
          validator(coords) {
            return (
              Array.isArray(coords) &&
              coords.length === 2 &&
              coords[0] >= -180 &&
              coords[0] <= 180 &&
              coords[1] >= -90 &&
              coords[1] <= 90
            );
          },
          message: 'Coordinates must be [longitude, latitude]',
        },
      },
    },
    medicalNotes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    consentToShareContactOnAcceptance: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

donorSchema.index({ location: '2dsphere' });
donorSchema.index({ bloodGroup: 1, isAvailable: 1, city: 1 });
donorSchema.index({ nextEligibleDate: 1 });

module.exports = mongoose.model('Donor', donorSchema);
