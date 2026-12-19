const mongoose = require('mongoose');

const donationCampSchema = new mongoose.Schema(
  {
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Camp title is required'],
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    campDate: {
      type: Date,
      required: [true, 'Camp date is required'],
    },
    startTime: {
      type: String,
      required: true,
      default: '09:00 AM',
    },
    endTime: {
      type: String,
      required: true,
      default: '04:00 PM',
    },
    venue: {
      type: String,
      required: [true, 'Venue is required'],
      trim: true,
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
        default: [77.209, 28.6139],
      },
    },
    targetUnits: {
      type: Number,
      default: 50,
      min: 5,
    },
    registeredDonors: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    status: {
      type: String,
      enum: ['Upcoming', 'Ongoing', 'Completed', 'Cancelled'],
      default: 'Upcoming',
    },
  },
  {
    timestamps: true,
  }
);

donationCampSchema.index({ campDate: 1, status: 1, city: 1 });

module.exports = mongoose.model('DonationCamp', donationCampSchema);
