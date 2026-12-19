const mongoose = require('mongoose');
const { BLOOD_GROUPS } = require('../utils/bloodCompatibility');

const donationSchema = new mongoose.Schema(
  {
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donor',
      required: true,
    },
    donorUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
    },
    bloodRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodRequest',
      default: null,
    },
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      required: true,
      unique: true, // Prevents duplicate donation records for a single appointment
    },
    bloodGroup: {
      type: String,
      enum: BLOOD_GROUPS,
      required: true,
    },
    unitsDonated: {
      type: Number,
      default: 1,
      min: 1,
      max: 2,
    },
    donationDate: {
      type: Date,
      default: Date.now,
    },
    hemoglobinAtDonation: {
      type: Number,
      default: null,
    },
    bloodPressure: {
      type: String,
      default: '120/80 mmHg',
    },
    verifiedByStaffName: {
      type: String,
      default: 'Authorized Blood Bank Staff',
    },
    certificateNumber: {
      type: String,
      required: true,
      unique: true,
    },
    notes: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['Completed'],
      default: 'Completed',
    },
  },
  {
    timestamps: true,
  }
);

donationSchema.index({ donorUser: 1, donationDate: -1 });
donationSchema.index({ hospital: 1, donationDate: -1 });

module.exports = mongoose.model('Donation', donationSchema);
