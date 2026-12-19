const express = require('express');
const {
  bookAppointment,
  getAppointments,
  updateAppointmentStatus,
  verifyQrAndCompleteDonation,
  getMyDonations,
  getDonationCertificate,
} = require('../controllers/appointmentController');
const {
  authenticate,
  authorizeRoles,
  requireVerifiedHospital,
} = require('../middleware/authMiddleware');
const { appointmentValidator, mongoIdParamValidator } = require('../validators');

const router = express.Router();

router.post('/', authenticate, authorizeRoles('donor'), appointmentValidator, bookAppointment);
router.get('/', authenticate, authorizeRoles('donor', 'hospital', 'admin'), getAppointments);
router.post(
  '/verify-qr',
  authenticate,
  authorizeRoles('hospital'),
  requireVerifiedHospital,
  verifyQrAndCompleteDonation
);
router.get('/donations/history', authenticate, authorizeRoles('donor', 'hospital'), getMyDonations);
router.get(
  '/donations/:id/certificate',
  authenticate,
  mongoIdParamValidator('id'),
  getDonationCertificate
);
router.put(
  '/:id/status',
  authenticate,
  authorizeRoles('donor', 'hospital', 'admin'),
  mongoIdParamValidator('id'),
  updateAppointmentStatus
);

module.exports = router;
