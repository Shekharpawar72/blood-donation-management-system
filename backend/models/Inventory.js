const mongoose = require('mongoose');
const { BLOOD_GROUPS } = require('../utils/bloodCompatibility');

const stockTransactionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['ADD', 'REMOVE', 'DONATION', 'ISSUE', 'EXPIRED', 'ADJUSTMENT'],
      required: true,
    },
    unitsChange: {
      type: Number,
      required: true,
    },
    previousUnits: {
      type: Number,
      required: true,
    },
    newUnits: {
      type: Number,
      required: true,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const inventorySchema = new mongoose.Schema(
  {
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
    },
    bloodGroup: {
      type: String,
      enum: BLOOD_GROUPS,
      required: [true, 'Blood group is required'],
    },
    componentType: {
      type: String,
      enum: ['Whole Blood', 'Packed RBC', 'Platelets', 'Plasma'],
      default: 'Whole Blood',
    },
    batchNumber: {
      type: String,
      required: [true, 'Batch number is required'],
      trim: true,
    },
    unitsAvailable: {
      type: Number,
      required: true,
      min: [0, 'Units available cannot be negative'],
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0,
    },
    collectionDate: {
      type: Date,
      required: [true, 'Collection date is required'],
      default: Date.now,
    },
    expiryDate: {
      type: Date,
      required: [true, 'Expiry date is required'],
    },
    status: {
      type: String,
      enum: ['Available', 'Low', 'Expired', 'Depleted'],
      default: 'Available',
    },
    transactions: [stockTransactionSchema],
  },
  {
    timestamps: true,
  }
);

inventorySchema.index({ hospital: 1, bloodGroup: 1, expiryDate: 1 });
inventorySchema.index({ hospital: 1, batchNumber: 1 }, { unique: true });

inventorySchema.pre('save', function updateInventoryStatus(next) {
  const now = new Date();
  if (this.expiryDate <= now) {
    this.status = 'Expired';
  } else if (this.unitsAvailable <= 0) {
    this.status = 'Depleted';
  } else if (this.unitsAvailable <= this.lowStockThreshold) {
    this.status = 'Low';
  } else {
    this.status = 'Available';
  }
  next();
});

module.exports = mongoose.model('Inventory', inventorySchema);
