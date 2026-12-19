const express = require('express');
const {
  register,
  login,
  getMe,
  logout,
  forgotPassword,
  verifyOtp,
  resetPassword,
} = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const {
  loginLimiter,
  registerLimiter,
  otpRequestLimiter,
  otpVerifyLimiter,
} = require('../middleware/rateLimitMiddleware');
const {
  registerValidator,
  loginValidator,
  forgotPasswordValidator,
  verifyOtpValidator,
  resetPasswordValidator,
} = require('../validators');

const router = express.Router();

router.post('/register', registerLimiter, registerValidator, register);
router.post('/login', loginLimiter, loginValidator, login);
router.get('/me', authenticate, getMe);
router.post('/logout', authenticate, logout);
router.post('/forgot-password', otpRequestLimiter, forgotPasswordValidator, forgotPassword);
router.post('/verify-otp', otpVerifyLimiter, verifyOtpValidator, verifyOtp);
router.post('/reset-password', otpVerifyLimiter, resetPasswordValidator, resetPassword);

module.exports = router;
