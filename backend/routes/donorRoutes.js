const express = require('express');
const {
  searchDonors,
  getDonorById,
  getMyDonorDashboard,
  updateDonorProfile,
  toggleAvailability,
} = require('../controllers/donorController');
const { authenticate, optionalAuth, authorizeRoles } = require('../middleware/authMiddleware');
const { mongoIdParamValidator } = require('../validators');

const router = express.Router();

router.get('/', optionalAuth, searchDonors);
router.get('/me/dashboard', authenticate, authorizeRoles('donor'), getMyDonorDashboard);
router.put('/profile', authenticate, authorizeRoles('donor'), updateDonorProfile);
router.put('/availability', authenticate, authorizeRoles('donor'), toggleAvailability);
router.get('/:id', optionalAuth, mongoIdParamValidator('id'), getDonorById);

module.exports = router;
