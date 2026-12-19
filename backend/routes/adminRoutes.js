const express = require('express');
const {
  getAdminDashboard,
  getPublicOverviewStats,
  getAllUsers,
  toggleBlockUser,
  verifyHospital,
  getAnalytics,
  getEligibilitySettings,
  updateEligibilitySettings,
} = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');
const { mongoIdParamValidator } = require('../validators');

const router = express.Router();

router.get('/public-stats', getPublicOverviewStats);
router.get('/dashboard', authenticate, authorizeRoles('admin'), getAdminDashboard);
router.get('/users', authenticate, authorizeRoles('admin'), getAllUsers);
router.put('/users/:id/block', authenticate, authorizeRoles('admin'), mongoIdParamValidator('id'), toggleBlockUser);
router.put('/hospitals/:id/verify', authenticate, authorizeRoles('admin'), mongoIdParamValidator('id'), verifyHospital);
router.get('/analytics', authenticate, authorizeRoles('admin'), getAnalytics);
router.get('/eligibility', authenticate, authorizeRoles('admin'), getEligibilitySettings);
router.put('/eligibility', authenticate, authorizeRoles('admin'), updateEligibilitySettings);

module.exports = router;
