import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService.js';

const CustomerAuthContext = createContext(null);

const withTable = (data) => ({
  ...data.customer,
  table: data.table || null,
});

export function CustomerAuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState('');

  const refreshSession = useCallback(async () => {
    setLoading(true);
    setSessionError('');
    try {
      const data = await authService.getCustomerSession();
      const currentCustomer = withTable(data);
      setCustomer(currentCustomer);
      return currentCustomer;
    } catch (error) {
      setCustomer(null);
      if (error.status !== 401) setSessionError(error.message || 'Unable to verify your customer session.');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const requestOtp = (mobile, tableIdentifier) =>
    authService.sendCustomerOtp(mobile, tableIdentifier);

  const verifyOtp = async (mobile, otp) => {
    const data = await authService.verifyCustomerOtp(mobile, otp);
    const authenticatedCustomer = withTable(data);
    setCustomer(authenticatedCustomer);
    return authenticatedCustomer;
  };

  const logout = async () => {
    await authService.logoutCustomer();
    setCustomer(null);
  };

  return (
    <CustomerAuthContext.Provider
      value={{
        customer,
        loading,
        sessionError,
        requestOtp,
        verifyOtp,
        logout,
        refreshSession,
      }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const context = useContext(CustomerAuthContext);
  if (!context) throw new Error('useCustomerAuth must be used within CustomerAuthProvider');
  return context;
}
