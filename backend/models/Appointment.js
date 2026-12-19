const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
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
    scheduledDate: {
      type: Date,
      required: [true, 'Scheduled date is required'],
    },
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['Scheduled', 'Verified', 'Completed', 'Cancelled', 'NoShow'],
      default: 'Scheduled',
    },
    appointmentCode: {
      type: String,
      required: true,
      unique: true,
    },
    qrTokenHash: {
      type: String,
      required: true,
      select: false,
    },
    qrCodeDataUrl: {
      type: String,
      required: true,
    },
    qrTokenUsed: {
      type: Boolean,
      default: false,
    },
    qrVerifiedAt: {
      type: Date,
      default: null,
    },
    qrVerifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

appointmentSchema.index({ donorUser: 1, scheduledDate: -1 });
appointmentSchema.index({ hospital: 1, scheduledDate: 1 });
// Prevent duplicate active appointments for the same donor and blood request
appointmentSchema.index(
  { donor: 1, bloodRequest: 1 },
  {
    unique: true,
    partialFilterExpression: {
      bloodRequest: { $type: 'objectId' },
      status: { $in: ['Scheduled', 'Verified', 'Completed'] },
    },
  }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
