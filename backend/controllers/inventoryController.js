const Inventory = require('../models/Inventory');
const Hospital = require('../models/Hospital');
const { createNotification } = require('../services/notificationService');
const { deleteCacheByPattern } = require('../services/redisService');
const { BLOOD_GROUPS } = require('../utils/bloodCompatibility');
const { AppError, sendSuccess, asyncHandler } = require('../utils/apiResponse');

const addInventory = asyncHandler(async (req, res) => {
  const hospital = req.hospital || (await Hospital.findOne({ user: req.user._id }));
  if (!hospital) {
    throw new AppError('Hospital profile not found.', 404);
  }

  const {
    bloodGroup,
    componentType = 'Whole Blood',
    batchNumber,
    unitsAvailable,
    collectionDate,
    expiryDate,
    lowStockThreshold = 5,
    reason = 'Initial stock addition',
  } = req.body;

  const colDate = collectionDate ? new Date(collectionDate) : new Date();
  const expDate = new Date(expiryDate);
  if (expDate <= colDate) {
    throw new AppError('Expiry date must be after the collection date.', 400);
  }

  const units = Number(unitsAvailable);

  const item = await Inventory.create({
    hospital: hospital._id,
    bloodGroup,
    componentType,
    batchNumber,
    unitsAvailable: units,
    lowStockThreshold: Number(lowStockThreshold),
    collectionDate: colDate,
    expiryDate: expDate,
    transactions: [
      {
        type: 'ADD',
        unitsChange: units,
        previousUnits: 0,
        newUnits: units,
        reason,
        performedBy: req.user._id,
      },
    ],
  });

  if (item.status === 'Low') {
    await createNotification({
      recipientUser: req.user._id,
      title: `Low Stock Alert: ${bloodGroup}`,
      message: `Batch ${batchNumber} (${bloodGroup}) has only ${units} unit(s) available.`,
      type: 'INVENTORY_ALERT',
      relatedId: item._id,
      relatedModel: 'Inventory',
    });
  }

  await Promise.all([deleteCacheByPattern('hospitals:*'), deleteCacheByPattern('stats:*')]);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Blood inventory batch added.',
    data: item,
  });
});

const getInventory = asyncHandler(async (req, res) => {
  const { hospitalId, bloodGroup } = req.query;
  const query = {};

  if (req.user.role === 'hospital') {
    const hospital = req.hospital || (await Hospital.findOne({ user: req.user._id }));
    if (!hospital) throw new AppError('Hospital profile not found.', 404);
    query.hospital = hospital._id;
  } else if (hospitalId) {
    query.hospital = hospitalId;
  }

  if (bloodGroup) query.bloodGroup = bloodGroup;

  const items = await Inventory.find(query)
    .populate('hospital', 'name city')
    .sort({ expiryDate: 1 })
    .lean();

  const summaryByGroup = Object.fromEntries(BLOOD_GROUPS.map((bg) => [bg, 0]));
  const now = new Date();
  const expiryThreshold = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  items.forEach((item) => {
    if (new Date(item.expiryDate) > now) {
      summaryByGroup[item.bloodGroup] =
        (summaryByGroup[item.bloodGroup] || 0) + item.unitsAvailable;
    }
  });

  const lowStockAlerts = BLOOD_GROUPS.filter((bg) => summaryByGroup[bg] <= 5).map((bg) => ({
    bloodGroup: bg,
    unitsAvailable: summaryByGroup[bg],
  }));

  const expiryAlerts = items.filter(
    (item) =>
      item.unitsAvailable > 0 &&
      new Date(item.expiryDate) <= expiryThreshold &&
      new Date(item.expiryDate) > now
  );

  return sendSuccess(res, {
    data: {
      items,
      summaryByGroup,
      lowStockAlerts,
      expiryAlerts,
    },
  });
});

const updateInventory = asyncHandler(async (req, res) => {
  const item = await Inventory.findById(req.params.id);
  if (!item) {
    throw new AppError('Inventory batch not found.', 404);
  }

  if (req.user.role === 'hospital' && String(item.hospital) !== String(req.hospital?._id)) {
    throw new AppError('You can only update your own hospital inventory.', 403);
  }

  const { action = 'ADJUSTMENT', unitsDelta, unitsAvailable, reason = 'Manual stock update', lowStockThreshold } = req.body;

  const previousUnits = item.unitsAvailable;
  let newUnits = previousUnits;

  if (unitsDelta !== undefined) {
    newUnits = previousUnits + Number(unitsDelta);
  } else if (unitsAvailable !== undefined) {
    newUnits = Number(unitsAvailable);
  } else {
    throw new AppError('Provide unitsDelta or unitsAvailable to update inventory.', 400);
  }

  if (newUnits < 0 || Number.isNaN(newUnits)) {
    throw new AppError('Insufficient stock: units available cannot become negative.', 400);
  }

  if (lowStockThreshold !== undefined) {
    item.lowStockThreshold = Number(lowStockThreshold);
  }

  const actualDelta = newUnits - previousUnits;
  item.unitsAvailable = newUnits;
  item.transactions.push({
    type: ['ADD', 'REMOVE', 'DONATION', 'ISSUE', 'EXPIRED', 'ADJUSTMENT'].includes(action)
      ? action
      : actualDelta >= 0
      ? 'ADD'
      : 'REMOVE',
    unitsChange: actualDelta,
    previousUnits,
    newUnits,
    reason,
    performedBy: req.user._id,
  });

  await item.save();

  if (item.status === 'Low' || item.status === 'Depleted') {
    await createNotification({
      recipientUser: req.user._id,
      title: `${item.status === 'Depleted' ? 'Stock Depleted' : 'Low Stock Alert'}: ${item.bloodGroup}`,
      message: `Batch ${item.batchNumber} (${item.bloodGroup}) now has ${item.unitsAvailable} unit(s).`,
      type: 'INVENTORY_ALERT',
      relatedId: item._id,
      relatedModel: 'Inventory',
    });
  }

  await Promise.all([deleteCacheByPattern('hospitals:*'), deleteCacheByPattern('stats:*')]);

  return sendSuccess(res, {
    message: 'Inventory updated successfully.',
    data: item,
  });
});

const deleteInventory = asyncHandler(async (req, res) => {
  const item = await Inventory.findById(req.params.id);
  if (!item) {
    throw new AppError('Inventory batch not found.', 404);
  }

  if (req.user.role === 'hospital' && String(item.hospital) !== String(req.hospital?._id)) {
    throw new AppError('You can only delete your own hospital inventory.', 403);
  }

  await item.deleteOne();
  await Promise.all([deleteCacheByPattern('hospitals:*'), deleteCacheByPattern('stats:*')]);

  return sendSuccess(res, {
    message: 'Inventory batch removed.',
  });
});

module.exports = {
  addInventory,
  getInventory,
  updateInventory,
  deleteInventory,
};
