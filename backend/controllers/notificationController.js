const Notification = require('../models/Notification');
const { AppError, sendSuccess, asyncHandler } = require('../utils/apiResponse');

const getMyNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ recipientUser: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return sendSuccess(res, {
    data: {
      notifications,
      unreadCount,
    },
  });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipientUser: req.user._id },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  );

  if (!notification) {
    throw new AppError('Notification not found.', 404);
  }

  return sendSuccess(res, { data: notification });
});

const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipientUser: req.user._id, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  return sendSuccess(res, { message: 'All notifications marked as read.' });
});

module.exports = {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
