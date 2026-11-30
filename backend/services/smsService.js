const ApiError = require('../utils/ApiError');

const MSG91_OTP_URL = 'https://control.msg91.com/api/v5/otp';

const ensureSmsConfigured = () => {
  if (!process.env.MSG91_AUTH_KEY || !process.env.MSG91_OTP_TEMPLATE_ID) {
    throw new ApiError(503, 'SMS verification is not configured.');
  }
};

const sendOtpSms = async ({ mobile, otp }) => {
  ensureSmsConfigured();
  const authKey = process.env.MSG91_AUTH_KEY;
  const templateId = process.env.MSG91_OTP_TEMPLATE_ID;

  const query = new URLSearchParams({
    otp,
    mobile: `91${mobile}`,
    otp_expiry: '5',
    otp_length: '6',
    template_id: templateId,
    unicode: '0',
    realTimeResponse: '1',
  });

  let response;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    response = await fetch(`${MSG91_OTP_URL}?${query}`, {
      method: 'POST',
      headers: {
        authkey: authKey,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
      signal: controller.signal,
      redirect: 'error',
    });
  } catch {
    throw new ApiError(502, 'Unable to send the verification code.');
  } finally {
    clearTimeout(timeout);
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new ApiError(502, 'Unable to send the verification code.');
  }

  if (!response.ok || result?.type !== 'success') {
    throw new ApiError(502, 'Unable to send the verification code.');
  }
};

module.exports = { sendOtpSms, ensureSmsConfigured };