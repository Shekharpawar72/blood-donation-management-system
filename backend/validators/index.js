const { body, param, validationResult } = require('express-validator');
const { BLOOD_GROUPS } = require('../utils/bloodCompatibility');
const { sendError } = require('../utils/apiResponse');

const validateRequest = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return sendError(res, {
      statusCode: 400,
      message: 'Input validation failed',
      errors: result.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  return next();
};

const registerValidator = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 6, max: 100 })
    .withMessage('Password must be at least 6 characters'),
  body('role')
    .isIn(['donor', 'patient', 'hospital'])
    .withMessage('Role must be donor, patient, or hospital'),
  body('phone').trim().isLength({ min: 7, max: 20 }).withMessage('Valid phone number is required'),
  body('city').optional().trim().isLength({ max: 100 }),
  // Donor specific optional checks when role === 'donor'
  body('bloodGroup')
    .if(body('role').equals('donor'))
    .isIn(BLOOD_GROUPS)
    .withMessage('Valid blood group is required for donors'),
  body('age')
    .if(body('role').equals('donor'))
    .isInt({ min: 18, max: 65 })
    .withMessage('Donor age must be between 18 and 65'),
  body('weightKg')
    .if(body('role').equals('donor'))
    .isFloat({ min: 45, max: 250 })
    .withMessage('Donor weight must be at least 45 kg'),
  validateRequest,
];

const loginValidator = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
  validateRequest,
];

const forgotPasswordValidator = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  validateRequest,
];

const verifyOtpValidator = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('otp').trim().isLength({ min: 6, max: 6 }).isNumeric().withMessage('6-digit numeric OTP is required'),
  validateRequest,
];

const resetPasswordValidator = [
  body('resetToken').notEmpty().withMessage('Reset token is required'),
  body('newPassword')
    .isLength({ min: 6, max: 100 })
    .withMessage('New password must be at least 6 characters'),
  validateRequest,
];

const createBloodRequestValidator = [
  body('patientName').trim().isLength({ min: 2, max: 120 }).withMessage('Patient name is required'),
  body('bloodGroup').isIn(BLOOD_GROUPS).withMessage('Valid blood group is required'),
  body('unitsRequired').isInt({ min: 1, max: 20 }).withMessage('Units required must be between 1 and 20'),
  body('urgency').isIn(['Critical', 'High', 'Normal']).withMessage('Urgency must be Critical, High, or Normal'),
  body('hospitalName').trim().isLength({ min: 2, max: 150 }).withMessage('Hospital name is required'),
  body('contactPhone').trim().isLength({ min: 7, max: 20 }).withMessage('Contact phone is required'),
  body('city').trim().isLength({ min: 2, max: 100 }).withMessage('City is required'),
  validateRequest,
];

const inventoryValidator = [
  body('bloodGroup').isIn(BLOOD_GROUPS).withMessage('Valid blood group is required'),
  body('unitsAvailable').isInt({ min: 0, max: 1000 }).withMessage('Units must be a non-negative integer'),
  body('componentType')
    .optional()
    .isIn(['Whole Blood', 'Packed RBC', 'Platelets', 'Plasma'])
    .withMessage('Invalid blood component type'),
  body('batchNumber').trim().isLength({ min: 2, max: 60 }).withMessage('Batch number is required'),
  body('expiryDate').isISO8601().withMessage('Valid expiry date is required'),
  validateRequest,
];

const appointmentValidator = [
  body('hospitalId').isMongoId().withMessage('Valid hospital ID is required'),
  body('scheduledDate').isISO8601().withMessage('Valid scheduled date is required'),
  body('timeSlot').trim().notEmpty().withMessage('Time slot is required'),
  validateRequest,
];

const mongoIdParamValidator = (paramName = 'id') => [
  param(paramName).isMongoId().withMessage(`Invalid ${paramName}`),
  validateRequest,
];

module.exports = {
  validateRequest,
  registerValidator,
  loginValidator,
  forgotPasswordValidator,
  verifyOtpValidator,
  resetPasswordValidator,
  createBloodRequestValidator,
  inventoryValidator,
  appointmentValidator,
  mongoIdParamValidator,
};
