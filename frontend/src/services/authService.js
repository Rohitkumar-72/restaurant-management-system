import { apiRequest } from './api.js';

export const authService = {
  login(email, password) {
    return apiRequest('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },
  verifySession() {
    return apiRequest('/auth/admin/me');
  },
  logout() {
    return apiRequest('/auth/admin/logout', { method: 'POST' });
  },
  sendCustomerOtp(mobile, tableIdentifier) {
    return apiRequest('/auth/customer/send-otp', {
      method: 'POST',
      body: JSON.stringify({ mobile, tableIdentifier }),
    });
  },
  verifyCustomerOtp(mobile, otp) {
    return apiRequest('/auth/customer/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ mobile, otp }),
    });
  },
  getCustomerSession() {
    return apiRequest('/auth/customer/me');
  },
  logoutCustomer() {
    return apiRequest('/auth/customer/logout', { method: 'POST' });
  },
};