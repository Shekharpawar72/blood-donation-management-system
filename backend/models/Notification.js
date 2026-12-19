const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    recipientUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: [
        'BLOOD_REQUEST',
        'DONOR_ALERT',
        'REQUEST_ACCEPTED',
        'REQUEST_REJECTED',
        'APPOINTMENT_CONFIRMED',
        'APPOINTMENT_REMINDER',
        'DONATION_COMPLETED',
        'INVENTORY_ALERT',
        'HOSPITAL_VERIFICATION',
        'SYSTEM',
      ],
      default: 'SYSTEM',
    },
    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    relatedModel: {
      type: String,
      enum: ['BloodRequest', 'Appointment', 'Donation', 'Inventory', 'Hospital', 'DonationCamp', null],
      default: null,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ recipientUser: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
