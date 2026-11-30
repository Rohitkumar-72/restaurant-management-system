import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Clock3, RotateCw, ShieldCheck } from 'lucide-react';

function VerifyOTP({
  mobile,
  resendSeconds,
  expiresInSeconds,
  onVerify,
  onResend,
  onChangeNumber,
}) {
  const [otp, setOtp] = useState('');
  const [resendIn, setResendIn] = useState(resendSeconds);
  const [expiresIn, setExpiresIn] = useState(expiresInSeconds);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (resendIn <= 0 && expiresIn <= 0) return undefined;
    const timer = window.setTimeout(() => {
      setResendIn((value) => Math.max(0, value - 1));
      setExpiresIn((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendIn, expiresIn]);

  const submitOtp = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the six-digit verification code.');
      return;
    }

    setError('');
    setVerifying(true);
    try {
      await onVerify(otp);
    } catch (requestError) {
      setError(requestError.message || 'Unable to verify this code.');
    } finally {
      setVerifying(false);
    }
  };

  const resendOtp = async () => {
    setError('');
    setResending(true);
    try {
      const result = await onResend();
      setResendIn(result.retryAfterSeconds || 60);
      setExpiresIn(result.expiresInSeconds || 300);
      setOtp('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to request another code.');
      const retryAfter = requestError.data?.retryAfterSeconds;
      if (retryAfter) setResendIn(retryAfter);
    } finally {
      setResending(false);
    }
  };

  return (
    <form className="customer-auth-form" onSubmit={submitOtp} noValidate>
      <div className="customer-otp-destination">
        <span>Verification code requested for</span>
        <strong>+91 {mobile}</strong>
        <button type="button" onClick={onChangeNumber}>Change number</button>
      </div>
      <label htmlFor="customer-otp">Six-digit code</label>
      <input
        id="customer-otp"
        className="customer-otp-input"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        value={otp}
        onChange={(event) => {
          setOtp(event.target.value.replace(/\D/g, '').slice(0, 6));
          setError('');
        }}
        placeholder="------"
        aria-describedby="customer-otp-status"
        required
      />
      <div className="customer-otp-status" id="customer-otp-status">
        {expiresIn > 0
          ? <span><Clock3 size={14} /> Code expires in {Math.floor(expiresIn / 60)}:{String(expiresIn % 60).padStart(2, '0')}</span>
          : <span className="customer-auth-error">Code expired. Request a new one.</span>}
      </div>
      {error && <p className="customer-auth-error" role="alert">{error}</p>}
      <button className="customer-auth-submit" type="submit" disabled={verifying || expiresIn <= 0}>
        {verifying ? 'Verifying...' : 'Verify and continue'}
        {!verifying && <ArrowRight size={18} />}
      </button>
      <div className="customer-otp-actions">
        <button
          type="button"
          className="customer-auth-text-button"
          onClick={resendOtp}
          disabled={resendIn > 0 || resending}
        >
          <RotateCw size={15} />
          {resending ? 'Requesting...' : resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
        </button>
        <button type="button" className="customer-auth-text-button" onClick={onChangeNumber}>
          <ArrowLeft size={15} /> Change number
        </button>
      </div>
      <p className="customer-auth-privacy">
        <ShieldCheck size={15} /> Never share your verification code with anyone.
      </p>
    </form>
  );
}

export default VerifyOTP;