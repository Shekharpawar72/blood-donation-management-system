const express = require('express');
const {
  addInventory,
  getInventory,
  updateInventory,
  deleteInventory,
} = require('../controllers/inventoryController');
const {
  authenticate,
  authorizeRoles,
  requireVerifiedHospital,
} = require('../middleware/authMiddleware');
const { inventoryValidator, mongoIdParamValidator } = require('../validators');

const router = express.Router();

router.post(
  '/',
  authenticate,
  authorizeRoles('hospital'),
  requireVerifiedHospital,
  inventoryValidator,
  addInventory
);
router.get('/', authenticate, authorizeRoles('hospital', 'admin'), getInventory);
router.put(
  '/:id',
  authenticate,
  authorizeRoles('hospital', 'admin'),
  mongoIdParamValidator('id'),
  updateInventory
);
router.delete(
  '/:id',
  authenticate,
  authorizeRoles('hospital', 'admin'),
  mongoIdParamValidator('id'),
  deleteInventory
);

module.exports = router;
