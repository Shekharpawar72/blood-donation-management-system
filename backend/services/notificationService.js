const Notification = require('../models/Notification');
const User = require('../models/User');

let ioInstance = null;

const setSocketIO = (io) => {
  ioInstance = io;
};

const getSocketIO = () => ioInstance;

const emitToUser = (userId, event, payload) => {
  if (ioInstance && userId) {
    ioInstance.to(`user:${String(userId)}`).emit(event, payload);
  }
};

const emitToRole = (role, event, payload) => {
  if (ioInstance && role) {
    ioInstance.to(`role:${role}`).emit(event, payload);
  }
};

const createNotification = async ({
  recipientUser,
  title,
  message,
  type = 'SYSTEM',
  relatedId = null,
  relatedModel = null,
  metadata = {},
  socketEvent = 'notification:new',
}) => {
  const notification = await Notification.create({
    recipientUser,
    title,
    message,
    type,
    relatedId,
    relatedModel,
    metadata,
  });

  emitToUser(recipientUser, socketEvent, notification);
  return notification;
};

const notifyManyUsers = async (recipientUserIds, payloadBuilder) => {
  const uniqueIds = [...new Set(recipientUserIds.map((id) => String(id)))];
  if (uniqueIds.length === 0) return [];

  const docs = uniqueIds.map((uid) => ({
    recipientUser: uid,
    ...payloadBuilder(uid),
  }));

  const created = await Notification.insertMany(docs);
  created.forEach((notification) => {
    emitToUser(notification.recipientUser, 'notification:new', notification);
  });
  return created;
};

const notifyAdmins = async ({ title, message, type = 'SYSTEM', relatedId = null, relatedModel = null, metadata = {} }) => {
  const admins = await User.find({ role: 'admin', isActive: true, isBlocked: false }).select('_id');
  if (admins.length === 0) return [];
  return notifyManyUsers(
    admins.map((a) => a._id),
    () => ({ title, message, type, relatedId, relatedModel, metadata })
  );
};

module.exports = {
  setSocketIO,
  getSocketIO,
  emitToUser,
  emitToRole,
  createNotification,
  notifyManyUsers,
  notifyAdmins,
};
