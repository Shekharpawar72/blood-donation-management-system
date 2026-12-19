const mongoose = require('mongoose');
const { BLOOD_GROUPS } = require('../utils/bloodCompatibility');

const matchedDonorSchema = new mongoose.Schema(
  {
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donor',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    distanceKm: {
      type: Number,
      required: true,
    },
    radiusKm: {
      type: Number,
      default: 25,
    },
    notifiedAt: {
      type: Date,
      default: Date.now,
    },
    responseStatus: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected'],
      default: 'Pending',
    },
    respondedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const bloodRequestSchema = new mongoose.Schema(
  {
    requesterUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    requesterRole: {
      type: String,
      enum: ['patient', 'hospital'],
      required: true,
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      default: null,
    },
    patientName: {
      type: String,
      required: [true, 'Patient name is required'],
      trim: true,
    },
    patientAge: {
      type: Number,
      min: 0,
      max: 120,
      default: null,
    },
    bloodGroup: {
      type: String,
      enum: BLOOD_GROUPS,
      required: [true, 'Required blood group is required'],
    },
    unitsRequired: {
      type: Number,
      required: [true, 'Units required must be specified'],
      min: [1, 'At least 1 unit is required'],
      max: [20, 'Maximum 20 units per single request'],
    },
    unitsFulfilled: {
      type: Number,
      default: 0,
      min: 0,
    },
    urgency: {
      type: String,
      enum: ['Critical', 'High', 'Normal'],
      default: 'Normal',
    },
    hospitalName: {
      type: String,
      required: [true, 'Hospital name is required'],
      trim: true,
    },
    contactPhone: {
      type: String,
      required: [true, 'Contact phone is required'],
      trim: true,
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
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: true,
        default: [77.209, 28.6139],
      },
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    status: {
      type: String,
      enum: ['Pending', 'Matched', 'Accepted', 'Partially_Fulfilled', 'Fulfilled', 'Cancelled', 'Expired'],
      default: 'Pending',
    },
    matchedDonors: [matchedDonorSchema],
    acceptedByDonors: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Donor',
      },
    ],
    searchRadiusKm: {
      type: Number,
      default: 25,
    },
    expansionRound: {
      type: Number,
      default: 1,
    },
    medicalDisclaimerAccepted: {
      type: Boolean,
      default: true,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  },
  {
    timestamps: true,
  }
);

bloodRequestSchema.index({ location: '2dsphere' });
bloodRequestSchema.index({ status: 1, urgency: 1, bloodGroup: 1 });
bloodRequestSchema.index({ requesterUser: 1, createdAt: -1 });

module.exports = mongoose.model('BloodRequest', bloodRequestSchema);
