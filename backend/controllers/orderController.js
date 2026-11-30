const crypto = require('crypto');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Food = require('../models/Food');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const RestaurantTable = require('../models/Table');

const ORDER_TRANSITIONS = {
  PLACED: ['CONFIRMED', 'REJECTED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY', 'CANCELLED'],
  READY: ['SERVED', 'CANCELLED'],
  SERVED: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  REJECTED: [],
};

const requireDatabase = () => {
  if (mongoose.connection.readyState !== 1) throw new ApiError(503, 'Database is unavailable');
};

const generateOrderNumber = () => `SV-${Date.now().toString().slice(-8)}-${crypto.randomBytes(2).toString('hex').toUpper()} `;

exports.createOrder = async (req, res, next) => {
  try {
    requireDatabase();
    const idempotencyKey = req.get('Idempotency-Key') || req.body.idempotencyKey;
    if (idempotencyKey) {
      const existing = await Order.findOne({
        idempotencyKey,
        customerId: req.customer._id,
      }).select('+trackingToken');
      if (existing) return ApiResponse.success(res, 200, publicOrder(existing, true), 'Existing order returned');
    }

    const { customer, items, orderType, tableNumber, tableId, specialInstructions, paymentMethod } = req.body;
    if (!customer?.name || typeof customer.name !== 'string' || !customer.name.trim()) {
      throw new ApiError(400, 'Customer name is required');
    }
    if (!['dine-in', 'takeaway'].includes(orderType)) throw new ApiError(400, 'Invalid order type');
    if (orderType === 'dine-in' && (!tableNumber || !/^\d{1,3}$/.test(String(tableNumber)))) {
      throw new ApiError(400, 'A valid table number is required');
    }

    let validatedTable = null;
    if (orderType === 'dine-in') {
      if (!tableId || !mongoose.Types.ObjectId.isValid(tableId)) throw new ApiError(400, 'A valid table is required');
      validatedTable = await RestaurantTable.findById(tableId);
      if (!validatedTable) throw new ApiError(404, 'Table not found');
      if (!validatedTable.isActive) throw new ApiError(403, 'This table is inactive');
      if (validatedTable.tableNumber !== String(tableNumber).trim()) {
        throw new ApiError(400, 'Table number does not match the selected table');
      }
      if (
        !req.customerTable ||
        req.customerTable.id !== validatedTable._id.toString() ||
        req.customerTable.identifier !== validatedTable.qrIdentifier
      ) {
        throw new ApiError(403, 'Authenticate using this table QR code before placing a dine-in order');
      }
    }
    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      throw new ApiError(400, 'Cart must contain between 1 and 50 items');
    }

    const normalized = [];
    for (const item of items) {
      if (!item?.foodId) throw new ApiError(400, 'Invalid cart item');
      if (!mongoose.Types.ObjectId.isValid(item.foodId)) throw new ApiError(400, 'Invalid food identifier');
      if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) {
        throw new ApiError(400, 'Invalid item quantity');
      }
      normalized.push(item);
    }

    const foodIds = [...new Set(normalized.map((item) => item.foodId))];
    const foods = await Food.find({ _id: { $in: foodIds }, isAvailable: true }).lean();
    if (foods.length !== foodIds.length) throw new ApiError(400, 'One or more menu items are unavailable');

    const foodMap = new Map(foods.map((food) => [food._id.toString(), food]));
    let subtotal = 0;
    let discount = 0;
    const snapshots = normalized.map((item) => {
      const food = foodMap.get(item.foodId);
      const unitPrice = food.price;
      const itemTotal = Number((unitPrice * item.quantity).toFixed(2));
      subtotal += itemTotal;
      if (food.originalPrice && food.originalPrice > unitPrice) {
        discount += Number(((food.originalPrice - unitPrice) * item.quantity).toFixed(2));
      }
      return {
        foodId: food._id,
        name: food.name,
        image: food.image || '',
        unitPrice,
        quantity: item.quantity,
        itemTotal,
      };
    });

    const customerName = customer.name.trim().slice(0, 100);
    req.customer.name = customerName;
    await req.customer.save();

    const order = await Order.create({
      orderNumber: generateOrderNumber().trim(),
      trackingToken: crypto.randomBytes(24).toString('hex'),
      idempotencyKey: idempotencyKey?.slice(0, 100),
      customerId: req.customer._id,
      customer: {
        name: customerName,
        mobile: req.customer.mobile,
      },
      items: snapshots,
      subtotal: Number(subtotal.toFixed(2)),
      discount: Number(discount.toFixed(2)),
      total: Number(subtotal.toFixed(2)),
      orderType,
      tableNumber: orderType === 'dine-in' ? String(tableNumber).trim() : null,
      tableId: validatedTable?._id || null,
      specialInstructions: typeof specialInstructions === 'string' ? specialInstructions.trim().slice(0, 1000) : '',
      paymentMethod: ['cash', 'pay_at_counter', 'not_required', 'razorpay'].includes(paymentMethod)
        ? paymentMethod
        : 'pay_at_counter',
      paymentStatus: paymentMethod === 'razorpay' ? 'PENDING' : 'not_required',
      orderStatus: 'PLACED',
      estimatedMinutes: 25,
    });

    if (validatedTable) {
      validatedTable.status = 'ORDERING';
      await validatedTable.save();
    }

    if (order.paymentMethod !== 'razorpay') {
      req.app.get('io')?.to('admins').emit('order:new', publicOrder(order));
    }
    return ApiResponse.success(res, 201, publicOrder(order, true), 'Order created');
  } catch (error) {
    if (error.code === 11000) {
      const key = req.get('Idempotency-Key') || req.body.idempotencyKey;
      const existing = key
        ? await Order.findOne({ idempotencyKey: key, customerId: req.customer._id }).select('+trackingToken')
        : null;
      if (existing) return ApiResponse.success(res, 200, publicOrder(existing, true), 'Existing order returned');
      return next(new ApiError(409, 'This order request was already processed'));
    }
    return next(error);
  }
};

const publicOrder = (order, includeTrackingToken = false) => {
  const value = order.toObject ? order.toObject() : { ...order };
  const { trackingToken, idempotencyKey, customerId, __v, ...safe } = value;
  if (includeTrackingToken && trackingToken) safe.trackingToken = trackingToken;
  return safe;
};

exports.trackOrder = async (req, res, next) => {
  try {
    requireDatabase();
    const order = await Order.findOne({
      orderNumber: req.params.orderNumber,
      'customer.mobile': String(req.query.mobile || '').replace(/\D/g, '').slice(-10),
    }).select('+trackingToken');
    if (!order) throw new ApiError(404, 'Order not found');
    if (req.query.token && req.query.token !== order.trackingToken) throw new ApiError(403, 'Invalid tracking token');
    if (!req.query.token) throw new ApiError(400, 'Tracking token is required');
    return ApiResponse.success(res, 200, publicOrder(order), 'Order fetched successfully');
  } catch (error) {
    return next(error);
  }
};

exports.listOrders = async (req, res, next) => {
  try {
    requireDatabase();
    const filter = {};
    if (req.query.status) {
      const status = String(req.query.status).toUpperCase();
      if (!Object.keys(ORDER_TRANSITIONS).includes(status)) throw new ApiError(400, 'Invalid order status');
      filter.orderStatus = status;
    }
    if (req.query.search) filter.orderNumber = { $regex: req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    const items = await Order.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    return ApiResponse.success(res, 200, items, 'Orders fetched successfully');
  } catch (error) {
    return next(error);
  }
};

exports.updateOrderStatus = async (req, res, next) => {
  try {
    requireDatabase();
    const status = String(req.body.status || '').toUpperCase();
    if (!['CONFIRMED', 'PREPARING', 'READY', 'SERVED', 'COMPLETED', 'CANCELLED', 'REJECTED'].includes(status)) {
      throw new ApiError(400, 'Invalid order status');
    }
    const order = await Order.findById(req.params.id);
    if (!order) throw new ApiError(404, 'Order not found');
    if (status === 'CONFIRMED' && order.paymentMethod === 'razorpay' && order.paymentStatus !== 'PAID') {
      throw new ApiError(409, 'Online payment must be verified before confirming this order');
    }
    if (!ORDER_TRANSITIONS[order.orderStatus]?.includes(status)) {
      throw new ApiError(400, `Cannot transition from ${order.orderStatus} to ${status}`);
    }
    order.orderStatus = status;
    if (status === 'REJECTED' || status === 'CANCELLED') {
      order.rejectionReason = typeof req.body.reason === 'string' ? req.body.reason.slice(0, 300) : '';
    }
    await order.save();

    if (order.tableId) {
      const table = await RestaurantTable.findById(order.tableId);
      if (table) {
        if (['COMPLETED', 'CANCELLED', 'REJECTED'].includes(status)) {
          const activeOrder = await Order.findOne({
            tableId: table._id,
            orderStatus: { $nin: ['COMPLETED', 'CANCELLED', 'REJECTED'] },
            _id: { $ne: order._id },
          }).lean();
          table.status = activeOrder ? 'OCCUPIED' : 'AVAILABLE';
        } else {
          table.status = 'OCCUPIED';
        }
        await table.save();
      }
    }
    const safe = publicOrder(order);
    req.app.get('io')?.to('admins').emit('order:status-changed', safe);
    req.app.get('io')?.to(`order:${order._id}`).emit('order:status-changed', safe);
    return ApiResponse.success(res, 200, safe, 'Order status updated');
  } catch (error) {
    return next(error);
  }
};