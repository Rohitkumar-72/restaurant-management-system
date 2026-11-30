const assert = require('node:assert/strict');
const test = require('node:test');
const {
  generateOtp,
  hashOtp,
  normalizeIndianMobile,
  verifyOtpHash,
} = require('../services/otpService');
const { sendOtpSms } = require('../services/smsService');

test('normalizes valid Indian mobile formats and rejects invalid numbers', () => {
  assert.equal(normalizeIndianMobile('9876543210'), '9876543210');
  assert.equal(normalizeIndianMobile('+91 98765-43210'), '9876543210');
  assert.equal(normalizeIndianMobile('919876543210'), '9876543210');
  assert.equal(normalizeIndianMobile('1234567890'), null);
  assert.equal(normalizeIndianMobile('+1 9876543210'), null);
  assert.equal(normalizeIndianMobile(''), null);
});

test('generates six-digit OTPs, including leading zeroes', () => {
  for (let index = 0; index < 100; index += 1) {
    assert.match(generateOtp(), /^\d{6}$/);
  }
});

test('hashes OTPs with a per-challenge salt and compares them safely', async () => {
  const { salt, hash } = await hashOtp('012345');
  assert.notEqual(hash, '012345');
  assert.equal(await verifyOtpHash('012345', salt, hash), true);
  assert.equal(await verifyOtpHash('543210', salt, hash), false);
  assert.equal(await verifyOtpHash('12345', salt, hash), false);
});

test('calls the official MSG91 SendOTP API with a server-side auth header and five-minute expiry', async () => {
  const originalFetch = global.fetch;
  const originalAuthKey = process.env.MSG91_AUTH_KEY;
  const originalTemplateId = process.env.MSG91_OTP_TEMPLATE_ID;
  let requestUrl;
  let requestOptions;
  process.env.MSG91_AUTH_KEY = 'test-auth-key';
  process.env.MSG91_OTP_TEMPLATE_ID = 'test-template-id';
  global.fetch = async (url, options) => {
    requestUrl = url;
    requestOptions = options;
    return { ok: true, json: async () => ({ type: 'success' }) };
  };

  try {
    await sendOtpSms({ mobile: '9876543210', otp: '012345' });
    const url = new URL(requestUrl);
    assert.equal(url.origin + url.pathname, 'https://control.msg91.com/api/v5/otp');
    assert.equal(url.searchParams.get('mobile'), '919876543210');
    assert.equal(url.searchParams.get('otp'), '012345');
    assert.equal(url.searchParams.get('otp_expiry'), '5');
    assert.equal(url.searchParams.get('otp_length'), '6');
    assert.equal(url.searchParams.get('template_id'), 'test-template-id');
    assert.equal(requestOptions.method, 'POST');
    assert.equal(requestOptions.headers.authkey, 'test-auth-key');
  } finally {
    global.fetch = originalFetch;
    if (originalAuthKey === undefined) delete process.env.MSG91_AUTH_KEY;
    else process.env.MSG91_AUTH_KEY = originalAuthKey;
    if (originalTemplateId === undefined) delete process.env.MSG91_OTP_TEMPLATE_ID;
    else process.env.MSG91_OTP_TEMPLATE_ID = originalTemplateId;
  }
});

test('does not expose provider error details when MSG91 rejects a send request', async () => {
  const originalFetch = global.fetch;
  const originalAuthKey = process.env.MSG91_AUTH_KEY;
  const originalTemplateId = process.env.MSG91_OTP_TEMPLATE_ID;
  process.env.MSG91_AUTH_KEY = 'test-auth-key';
  process.env.MSG91_OTP_TEMPLATE_ID = 'test-template-id';
  global.fetch = async () => ({
    ok: true,
    json: async () => ({ type: 'error', message: 'provider detail must stay private' }),
  });

  try {
    await assert.rejects(
      sendOtpSms({ mobile: '9876543210', otp: '012345' }),
      { message: 'Unable to send the verification code.' },
    );
  } finally {
    global.fetch = originalFetch;
    if (originalAuthKey === undefined) delete process.env.MSG91_AUTH_KEY;
    else process.env.MSG91_AUTH_KEY = originalAuthKey;
    if (originalTemplateId === undefined) delete process.env.MSG91_OTP_TEMPLATE_ID;
    else process.env.MSG91_OTP_TEMPLATE_ID = originalTemplateId;
  }
});
