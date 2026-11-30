const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const ApiError = require('../utils/ApiError');
const { verifyToken } = require('../utils/generateToken');

const authenticateCustomer = async (req, res, next) => {
  try {
    const token = req.cookies?.customer_session;
    if (!token) throw new ApiError(401, 'Customer authentication required.');

    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      throw new ApiError(401, 'Customer session expired or invalid.');
    }

    if (payload.role !== 'customer' || typeof payload.sub !== 'string') {
      throw new ApiError(401, 'Customer session expired or invalid.');
    }
    if (mongoose.connection.readyState !== 1) {
      throw new ApiError(503, 'Database is unavailable.');
    }

    const customer = await Customer.findById(payload.sub);
    if (!customer || !customer.isActive) {
      throw new ApiError(401, 'Customer session expired or invalid.');
    }

    const table = payload.table;
    req.customer = customer;
    req.customerTable = table &&
      typeof table.id === 'string' &&
      typeof table.identifier === 'string' &&
      typeof table.tableNumber === 'string'
      ? table
      : null;
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = { authenticateCustomer };
