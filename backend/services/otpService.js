const crypto = require('crypto');
const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const OtpChallenge = require('../models/OtpChallenge');
const RestaurantTable = require('../models/Table');
const ApiError = require('../utils/ApiError');
const { ensureSmsConfigured, sendOtpSms } = require('./smsService');

const OTP_EXPIRY_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const SEND_WINDOW_MS = 60 * 60 * 1000;
const MAX_SENDS_PER_WINDOW = 3;
const MAX_VERIFY_ATTEMPTS = 5;
let authIndexesPromise = null;

const ensureAuthIndexes = async () => {
  if (!authIndexesPromise) {
    authIndexesPromise = Promise.all([
      Customer.createIndexes(),
      OtpChallenge.createIndexes(),
    ]);
  }
  try {
    await authIndexesPromise;
  } catch (error) {
    authIndexesPromise = null;
    throw error;
  }
};

const normalizeIndianMobile = (value) => {
  if (typeof value !== 'string') return null;
  const compact = value.trim().replace(/[\s()-]/g, '');
  const match = compact.match(/^(?:\+?91)?([6-9]\d{9})$/);
  return match ? match[1] : null;
};

const generateOtp = () => crypto.randomInt(0, 1000000).toString().padStart(6, '0');

const hashOtp = async (otp, salt = crypto.randomBytes(16).toString('hex')) => {
  const hash = await new Promise((resolve, reject) => {
    crypto.scrypt(
      otp,
      salt,
      64,
      { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, derivedKey) => (error ? reject(error) : resolve(derivedKey)),
    );
  });
  return { salt, hash: hash.toString('hex') };
};

const verifyOtpHash = async (otp, salt, expectedHash) => {
  if (!/^\d{6}$/.test(otp) || !salt || !/^[a-f0-9]{128}$/i.test(expectedHash || '')) {
    return false;
  }
  const { hash } = await hashOtp(otp, salt);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(expectedHash, 'hex'));
};

const retryError = (retryAfterSeconds) => {
  const error = new ApiError(429, 'Please wait before requesting another verification code.');
  error.retryAfterSeconds = Math.max(1, retryAfterSeconds);
  return error;
};

const getRetryAfterSeconds = (challenge, now) => {
  if (challenge?.nextSendAt && challenge.nextSendAt > now) {
    return Math.ceil((challenge.nextSendAt.getTime() - now.getTime()) / 1000);
  }
  if (challenge?.windowStartedAt && challenge.sendCount >= MAX_SENDS_PER_WINDOW) {
    return Math.ceil((challenge.windowStartedAt.getTime() + SEND_WINDOW_MS - now.getTime()) / 1000);
  }
  return Math.ceil(RESEND_COOLDOWN_MS / 1000);
};

const normalizeTableIdentifier = (value) =>
  String(value).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const sendCustomerOtp = async (mobileValue, tableIdentifierValue) => {
  const mobile = normalizeIndianMobile(mobileValue);
  if (!mobile) throw new ApiError(400, 'Enter a valid mobile number.');
  
  if (mongoose.connection.readyState !== 1) throw new ApiError(503, 'Database is unavailable.');
  await ensureAuthIndexes();

  let table = null;
  if (tableIdentifierValue !== undefined && tableIdentifierValue !== null && tableIdentifierValue !== '') {
    if (typeof tableIdentifierValue !== 'string') throw new ApiError(400, 'Invalid table identifier.');
    const tableIdentifier = normalizeTableIdentifier(tableIdentifierValue);
    if (!tableIdentifier) throw new ApiError(400, 'Invalid table identifier.');
    table = await RestaurantTable.findOne({ qrIdentifier: tableIdentifier });
    if (!table) throw new ApiError(404, 'Table not found.');
    if (!table.isActive) throw new ApiError(403, 'This table is currently inactive.');
  }

  const now = new Date();
  const prior = await OtpChallenge.findOne({ mobile }).lean();
  if (prior?.nextSendAt > now) {
    throw retryError(getRetryAfterSeconds(prior, now));
  }
  if (
    prior?.windowStartedAt &&
    now.getTime() - prior.windowStartedAt.getTime() < SEND_WINDOW_MS &&
    prior.sendCount >= MAX_SENDS_PER_WINDOW
  ) {
    throw retryError(getRetryAfterSeconds(prior, now));
  }

  const otp = generateOtp();
  const { salt, hash } = await hashOtp(otp);
  const windowExpired = !prior?.windowStartedAt
    || now.getTime() - prior.windowStartedAt.getTime() >= SEND_WINDOW_MS;
  const filter = {
    mobile,
    $and: [
      { $or: [{ nextSendAt: { $lte: now } }, { nextSendAt: { $exists: false } }] },
      {
        $or: [
          { windowStartedAt: { $lte: new Date(now.getTime() - SEND_WINDOW_MS) } },
          { sendCount: { $lt: MAX_SENDS_PER_WINDOW } },
          { sendCount: { $exists: false } },
        ],
      },
    ],
  };
  const update = {
    $set: {
      otpHash: hash,
      otpSalt: salt,
      expiresAt: new Date(now.getTime() + OTP_EXPIRY_MS),
      nextSendAt: new Date(now.getTime() + RESEND_COOLDOWN_MS),
      attempts: 0,
      tableId: table?._id || null,
      tableNumber: table?.tableNumber || null,
      tableIdentifier: table?.qrIdentifier || null,
      ...(windowExpired ? { windowStartedAt: now, sendCount: 1 } : {}),
    },
    ...(windowExpired ? {} : { $inc: { sendCount: 1 } }),
  };

  try {
    await OtpChallenge.findOneAndUpdate(filter, update, {
      upsert: true,
      new: true,
      runValidators: true,
    });
  } catch (error) {
    if (error.code === 11000) {
      const current = await OtpChallenge.findOne({ mobile }).lean();
      throw retryError(getRetryAfterSeconds(current, new Date()));
    }
    throw error;
  }

  if (process.env.NODE_ENV === 'development') {
  console.info('\n====================================');
  console.info('SAPPHIRE VISTA DEVELOPMENT OTP');
  console.info(`Mobile: ******${mobile.slice(-4)}`);
  console.info(`OTP: ${otp}`);
  console.info('This OTP is only for local development.');
  console.info('====================================\n');
} else {
  ensureSmsConfigured();
  await sendOtpSms({ mobile, otp });
}
  return {
    retryAfterSeconds: RESEND_COOLDOWN_MS / 1000,
    expiresInSeconds: OTP_EXPIRY_MS / 1000,
  };
};

const verifyCustomerOtp = async (mobileValue, otpValue) => {
  const mobile = normalizeIndianMobile(mobileValue);
  if (!mobile) throw new ApiError(400, 'Enter a valid Indian mobile number.');
  if (typeof otpValue !== 'string' || !/^\d{6}$/.test(otpValue)) {
    throw new ApiError(400, 'Enter the 6-digit verification code.');
  }
  if (mongoose.connection.readyState !== 1) throw new ApiError(503, 'Database is unavailable.');
  await ensureAuthIndexes();

  const now = new Date();
  const challenge = await OtpChallenge.findOneAndUpdate(
    { mobile, expiresAt: { $gt: now }, attempts: { $lt: MAX_VERIFY_ATTEMPTS } },
    { $inc: { attempts: 1 } },
    { new: true },
  ).select('+otpHash +otpSalt');

  if (!challenge) {
    const existing = await OtpChallenge.findOne({ mobile }).select('attempts').lean();
    if (existing?.attempts >= MAX_VERIFY_ATTEMPTS) {
      throw new ApiError(429, 'Too many incorrect codes. Request a new verification code.');
    }
    throw new ApiError(400, 'The verification code is invalid or expired.');
  }

  const matches = await verifyOtpHash(otpValue, challenge.otpSalt, challenge.otpHash);
  if (!matches) {
    if (challenge.attempts >= MAX_VERIFY_ATTEMPTS) {
      throw new ApiError(429, 'Too many incorrect codes. Request a new verification code.');
    }
    throw new ApiError(400, 'The verification code is invalid or expired.');
  }

  const consumed = await OtpChallenge.deleteOne({
    _id: challenge._id,
    otpHash: challenge.otpHash,
    expiresAt: { $gt: now },
  });
  if (consumed.deletedCount !== 1) {
    throw new ApiError(409, 'The verification code has already been used.');
  }

  let table = null;
  if (challenge.tableId) {
    table = await RestaurantTable.findById(challenge.tableId);
    if (!table || !table.isActive || table.qrIdentifier !== challenge.tableIdentifier) {
      throw new ApiError(403, 'This table is no longer available. Scan its QR code again.');
    }
  }

  let customer;
  try {
    customer = await Customer.findOneAndUpdate(
      { mobile },
      { $setOnInsert: { name: '' } },
      { upsert: true, new: true, runValidators: true },
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
    customer = await Customer.findOne({ mobile });
  }

  if (!customer || !customer.isActive) throw new ApiError(403, 'This customer account is unavailable.');
  return {
    customer,
    table: table
      ? {
          id: table._id.toString(),
          tableNumber: table.tableNumber,
          identifier: table.qrIdentifier,
        }
      : null,
  };
};

module.exports = {
  sendCustomerOtp,
  verifyCustomerOtp,
  normalizeIndianMobile,
  generateOtp,
  hashOtp,
  verifyOtpHash,
};