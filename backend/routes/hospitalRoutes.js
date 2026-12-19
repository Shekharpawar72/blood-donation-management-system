const express = require('express');
const { register } = require('../controllers/authController');
const {
  getHospitals,
  getHospitalDashboard,
  updateHospitalProfile,
  createDonationCamp,
  getDonationCamps,
  registerForCamp,
} = require('../controllers/hospitalController');
const {
  authenticate,
  authorizeRoles,
  requireVerifiedHospital,
} = require('../middleware/authMiddleware');
const { registerLimiter } = require('../middleware/rateLimitMiddleware');
const { mongoIdParamValidator } = require('../validators');

const router = express.Router();

router.post(
  '/register',
  registerLimiter,
  (req, res, next) => {
    req.body.role = 'hospital';
    next();
  },
  register
);
router.get('/', getHospitals);
router.get('/camps', getDonationCamps);
router.post(
  '/camps',
  authenticate,
  authorizeRoles('hospital'),
  requireVerifiedHospital,
  createDonationCamp
);
router.post(
  '/camps/:id/register',
  authenticate,
  authorizeRoles('donor'),
  mongoIdParamValidator('id'),
  registerForCamp
);
router.get(
  '/dashboard',
  authenticate,
  authorizeRoles('hospital'),
  requireVerifiedHospital,
  getHospitalDashboard
);
router.put(
  '/profile',
  authenticate,
  authorizeRoles('hospital'),
  requireVerifiedHospital,
  updateHospitalProfile
);

module.exports = router;
