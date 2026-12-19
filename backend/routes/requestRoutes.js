const express = require('express');
const {
  createBloodRequest,
  getBloodRequests,
  getBloodRequestById,
  respondToBloodRequest,
  updateBloodRequestStatus,
  expandSearchRadius,
  getNearbyDonorsForRequest,
} = require('../controllers/requestController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');
const { apiWriteLimiter } = require('../middleware/rateLimitMiddleware');
const { createBloodRequestValidator, mongoIdParamValidator } = require('../validators');

const router = express.Router();

router.get('/nearby-donors', authenticate, getNearbyDonorsForRequest);
router.post(
  '/',
  authenticate,
  authorizeRoles('patient', 'hospital'),
  apiWriteLimiter,
  createBloodRequestValidator,
  createBloodRequest
);
router.get('/', authenticate, getBloodRequests);
router.get('/:id', authenticate, mongoIdParamValidator('id'), getBloodRequestById);
router.put(
  '/:id/respond',
  authenticate,
  authorizeRoles('donor'),
  mongoIdParamValidator('id'),
  respondToBloodRequest
);
router.put(
  '/:id/status',
  authenticate,
  authorizeRoles('patient', 'hospital', 'admin'),
  mongoIdParamValidator('id'),
  updateBloodRequestStatus
);
router.post(
  '/:id/expand',
  authenticate,
  authorizeRoles('patient', 'hospital', 'admin'),
  mongoIdParamValidator('id'),
  expandSearchRadius
);

module.exports = router;
