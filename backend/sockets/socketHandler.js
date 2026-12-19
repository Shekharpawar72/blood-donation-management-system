const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { isTokenBlacklisted, setOnlineSocket, removeOnlineSocket } = require('../services/redisService');
const { setSocketIO } = require('../services/notificationService');

const initializeSockets = (io) => {
  setSocketIO(io);

  // Authenticate every Socket.IO connection with JWT
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers.authorization || '').replace('Bearer ', '').trim();

      if (!token) {
        return next(new Error('Authentication required for real-time updates'));
      }

      const blacklisted = await isTokenBlacklisted(token);
      if (blacklisted) {
        return next(new Error('Session token has been logged out'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_fallback_secret_change_me');
      const user = await User.findById(decoded.id).select('_id role name isActive isBlocked');
      if (!user || !user.isActive || user.isBlocked) {
        return next(new Error('Account unauthorized or blocked'));
      }

      socket.user = {
        id: String(user._id),
        role: user.role,
        name: user.name,
      };
      return next();
    } catch {
      return next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', async (socket) => {
    const { id, role } = socket.user;
    socket.join(`user:${id}`);
    socket.join(`role:${role}`);

    await setOnlineSocket(id, socket.id);

    socket.emit('socket:connected', {
      userId: id,
      role,
      message: 'Real-time notifications active',
    });

    socket.on('disconnect', async () => {
      await removeOnlineSocket(id);
    });
  });
};

module.exports = { initializeSockets };
