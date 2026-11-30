import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import { useCustomerAuth } from '../../context/CustomerAuthContext.jsx';
import { useTable } from '../../context/TableContext.jsx';
import VerifyOTP from './VerifyOTP.jsx';
import '../../styles/customer-auth.css';

const isValidIndianMobile = (value) =>
  /^(?:\+?91)?[6-9]\d{9}$/.test(value.trim().replace(/[\s()-]/g, ''));

const normalizeMobileInput = (value) =>
  value.trim().replace(/[\s()-]/g, '').replace(/^\+?91(?=[6-9]\d{9}$)/, '');

const getNextPath = (requestedPath, tableIdentifier) => {
  if (requestedPath?.startsWith('/') && !requestedPath.startsWith('//')) return requestedPath;
  return tableIdentifier
    ? `/menu?table=${encodeURIComponent(tableIdentifier)}`
    : '/menu';
};

function Login() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { table, clearTable } = useTable();
  const { requestOtp, verifyOtp } = useCustomerAuth();
  const tableIdentifier = searchParams.get('table') || '';
  const nextPath = getNextPath(searchParams.get('next'), tableIdentifier);
  const [mobile, setMobile] = useState('');
  const [step, setStep] = useState('mobile');
  const [sending, setSending] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(60);
  const [expiresInSeconds, setExpiresInSeconds] = useState(300);
  const [error, setError] = useState('');

  const sendOtp = async (mobileNumber = mobile) => {
    setError('');
    setSending(true);
    try {
      const result = await requestOtp(mobileNumber, tableIdentifier || undefined);
      setResendSeconds(result.retryAfterSeconds || 60);
      setExpiresInSeconds(result.expiresInSeconds || 300);
      setStep('otp');
      return result;
    } catch (requestError) {
      setError(requestError.message || 'Unable to request a verification code.');
      throw requestError;
    } finally {
      setSending(false);
    }
  };

  const submitMobile = async (event) => {
    event.preventDefault();
    if (!isValidIndianMobile(mobile)) {
      setError('Enter a valid Indian mobile number.');
      return;
    }
    const normalizedMobile = normalizeMobileInput(mobile);
    setMobile(normalizedMobile);
    try {
      await sendOtp(normalizedMobile);
    } catch {
      // The request error is shown beside the form.
    }
  };

  const verifyCode = async (otp) => {
    setError('');
    const customer = await verifyOtp(mobile, otp);
    if (!customer.table) clearTable();
    navigate(nextPath, { replace: true });
  };

  const resendCode = async () => {
    const result = await requestOtp(mobile, tableIdentifier || undefined);
    setResendSeconds(result.retryAfterSeconds || 60);
    setExpiresInSeconds(result.expiresInSeconds || 300);
    return result;
  };

  return (
    <section className="customer-auth-page">
      <div className="customer-auth-glow" aria-hidden="true" />
      <div className="customer-auth-card">
        <Link className="customer-auth-back" to="/">
          <ArrowLeft size={16} /> Back to Sapphire Vista
        </Link>
        <div className="customer-auth-mark" aria-hidden="true">SV</div>
        <p className="customer-auth-eyebrow">Sapphire Vista / Guest access</p>
        <h1>{step === 'mobile' ? 'Your table awaits.' : 'Verify your number.'}</h1>
        <p className="customer-auth-description">
          {step === 'mobile'
            ? table
              ? `Continue securely to the menu for Table ${table.tableNumber}.`
              : 'Sign in with your Indian mobile number to explore the menu and order.'
            : 'Enter the six-digit verification code to continue to the menu.'}
        </p>

        {step === 'mobile' ? (
          <form className="customer-auth-form" onSubmit={submitMobile} noValidate>
            <label htmlFor="customer-mobile">Mobile number</label>
            <div className="customer-mobile-input">
              <span aria-hidden="true">+91</span>
              <input
                id="customer-mobile"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                value={mobile}
                onChange={(event) => {
                  setMobile(event.target.value);
                  setError('');
                }}
                placeholder="98765 43210"
                maxLength={16}
                required
              />
            </div>
            {error && <p className="customer-auth-error" role="alert">{error}</p>}
            <button className="customer-auth-submit" type="submit" disabled={sending}>
              {sending ? 'Requesting code...' : 'Continue with OTP'}
              {!sending && <ArrowRight size={18} />}
            </button>
            <p className="customer-auth-privacy">
              <ShieldCheck size={15} /> Your number is used only to secure your customer session.
            </p>
          </form>
        ) : (
          <VerifyOTP
            mobile={mobile}
            resendSeconds={resendSeconds}
            expiresInSeconds={expiresInSeconds}
            onVerify={verifyCode}
            onResend={resendCode}
            onChangeNumber={() => {
              setStep('mobile');
              setError('');
            }}
          />
        )}
      </div>
    </section>
  );
}

export default Login;