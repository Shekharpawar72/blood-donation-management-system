const express = require('express');
const {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} = require('../controllers/notificationController');
const { authenticate } = require('../middleware/authMiddleware');
const { mongoIdParamValidator } = require('../validators');

const router = express.Router();

router.get('/', authenticate, getMyNotifications);
router.put('/read-all', authenticate, markAllNotificationsRead);
router.put('/:id/read', authenticate, mongoIdParamValidator('id'), markNotificationRead);

module.exports = router;
