const express = require('express');
const {
  getCustomerSession,
  logoutCustomer,
  sendCustomerOtp,
  verifyCustomerOtp,
} = require('../controllers/customerController');
const {
  customerOtpSendLimiter,
  customerOtpVerifyLimiter,
} = require('../middleware/rateLimitMiddleware');
const { authenticateCustomer } = require('../middleware/customerAuthMiddleware');

const router = express.Router();

router.post('/send-otp', customerOtpSendLimiter, sendCustomerOtp);
router.post('/verify-otp', customerOtpVerifyLimiter, verifyCustomerOtp);
router.get('/me', authenticateCustomer, getCustomerSession);
router.post('/logout', logoutCustomer);

module.exports = router;