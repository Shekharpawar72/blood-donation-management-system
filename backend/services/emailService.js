const nodemailer = require('nodemailer');
const { AppError } = require('../utils/apiResponse');

let cachedTransporter = null;

const isSmtpConfigured = () =>
  Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

const getTransporter = () => {
  if (!isSmtpConfigured()) {
    return null;
  }

  if (!cachedTransporter) {
    const port = Number(process.env.SMTP_PORT) || 587;
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  return cachedTransporter;
};

const sendOtpEmail = async ({ to, name = 'User', otp, expiryMinutes = 5 }) => {
  if (process.env.NODE_ENV === 'test') {
    return { sent: true, mode: 'test' };
  }

  const transporter = getTransporter();
  if (!transporter) {
    throw new AppError(
      'Email service is not configured yet. Please add SMTP_USER and SMTP_PASS (Gmail App Password) in backend/.env and restart the backend server.',
      503
    );
  }

  const fromAddress = process.env.SMTP_FROM || `VitalLink Blood Network <${process.env.SMTP_USER}>`;

  try {
    await transporter.sendMail({
      from: fromAddress,
      to,
      subject: 'VitalLink Password Reset OTP',
      text: `Hello ${name},\n\nYour 6-digit OTP to reset your VitalLink password is: ${otp}\n\nThis code expires in ${expiryMinutes} minute(s). Do not share this code with anyone.\n\nIf you did not request a password reset, please ignore this email.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; border: 1px solid #E5E7EB; border-radius: 10px; overflow: hidden;">
          <div style="background: #C62828; color: #FFFFFF; padding: 18px 24px;">
            <h2 style="margin: 0; font-size: 18px;">VitalLink Blood Donation Network</h2>
          </div>
          <div style="padding: 24px; color: #1F2937;">
            <p style="margin-top: 0;">Hello <strong>${name}</strong>,</p>
            <p style="font-size: 14px; color: #4B5563;">Use the following 6-digit verification code to reset your password:</p>
            <div style="margin: 20px 0; padding: 16px; background: #FEF2F2; border: 1px solid #FECACA; border-radius: 8px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #C62828;">
              ${otp}
            </div>
            <p style="font-size: 13px; color: #64748B;">This OTP is valid for <strong>${expiryMinutes} minute(s)</strong> and can only be used once.</p>
            <p style="font-size: 12px; color: #94A3B8; margin-bottom: 0;">If you did not request this reset, you can safely ignore this message.</p>
          </div>
        </div>
      `,
    });
    return { sent: true, mode: 'smtp' };
  } catch (err) {
    console.error('[EmailService] Failed to deliver OTP email:', err.message);
    throw new AppError(
      'Unable to send OTP email via SMTP. Check SMTP_USER and Gmail App Password in backend/.env.',
      502
    );
  }
};

module.exports = {
  isSmtpConfigured,
  sendOtpEmail,
};
