const express = require('express');
const {
  getConfig,
  createPaymentOrder,
  verifyPayment,
  paymentFailure,
  refundPayment,
} = require('../controllers/paymentController');
const { authenticateAdmin } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/adminMiddleware');
const { authenticateCustomer } = require('../middleware/customerAuthMiddleware');

const router = express.Router();

router.get('/config', getConfig);
router.post('/create/:orderId', authenticateCustomer, createPaymentOrder);
router.post('/verify', authenticateCustomer, verifyPayment);
router.post('/failure', authenticateCustomer, paymentFailure);
router.post('/:orderId/refund', authenticateAdmin, requireAdmin, refundPayment);

module.exports = router;