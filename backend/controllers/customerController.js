const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { generateToken } = require('../utils/generateToken');
const { sendCustomerOtp, verifyCustomerOtp } = require('../services/otpService');

const CUSTOMER_SESSION_MAX_AGE = 8 * 60 * 60 * 1000;

const customerCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  maxAge: CUSTOMER_SESSION_MAX_AGE,
  path: '/',
});

exports.sendCustomerOtp = async (req, res, next) => {
  try {
    if (!process.env.JWT_SECRET) throw new ApiError(500, 'Authentication is not configured.');
    const result = await sendCustomerOtp(req.body?.mobile, req.body?.tableIdentifier);
    return ApiResponse.success(res, 200, result, 'Verification code request accepted.');
  } catch (error) {
    if (error.statusCode === 429 && error.retryAfterSeconds) {
      res.set('Retry-After', String(error.retryAfterSeconds));
      return ApiResponse.error(res, 429, error.message, {
        retryAfterSeconds: error.retryAfterSeconds,
      });
    }
    return next(error);
  }
};

exports.verifyCustomerOtp = async (req, res, next) => {
  try {
    if (!process.env.JWT_SECRET) throw new ApiError(500, 'Authentication is not configured.');

    const result = await verifyCustomerOtp(req.body?.mobile, req.body?.otp);
    const tableClaims = result.table
      ? {
          table: {
            id: result.table.id,
            tableNumber: result.table.tableNumber,
            identifier: result.table.identifier,
          },
        }
      : { table: null };
    const token = generateToken(
      { _id: result.customer._id, role: 'customer' },
      tableClaims,
    );

    res.cookie('customer_session', token, customerCookieOptions());
    return ApiResponse.success(res, 200, {
      customer: result.customer.toSafeObject(),
      table: result.table,
    }, 'Customer authentication successful.');
  } catch (error) {
    return next(error);
  }
};

exports.getCustomerSession = async (req, res) =>
  ApiResponse.success(res, 200, {
    customer: req.customer.toSafeObject(),
    table: req.customerTable,
  }, 'Customer session verified.');

exports.logoutCustomer = (req, res) => {
  res.clearCookie('customer_session', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    path: '/',
  });
  return ApiResponse.success(res, 200, null, 'Logged out successfully.');
};