import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import Icon from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { sendPasswordResetEmail } from '../lib/gmailAutomation';
import { sendPasswordResetSMS } from '../lib/smsAutomation';

export default function Login() {
  const { login, isAuthenticated, requestPasswordReset, resetPasswordWithCode } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/account';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [mode, setMode] = useState('login'); // login | reset
  const [resetStep, setResetStep] = useState('request'); // request | confirm
  const [resetId, setResetId] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetMsg, setResetMsg] = useState('');
  const [resetError, setResetError] = useState('');
  const [fallbackCode, setFallbackCode] = useState('');

  if (isAuthenticated) {
    return <Navigate to={next} replace />;
  }

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login({ identifier, password });
      notify('Welcome back to Shop Shravasti.');
      navigate(next, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to log in.');
    } finally {
      setBusy(false);
    }
  };

  const startReset = () => {
    setMode('reset');
    setResetStep('request');
    setResetId(identifier);
    setResetCode('');
    setNewPassword('');
    setResetMsg('');
    setResetError('');
    setFallbackCode('');
  };

  const requestCode = async (event) => {
    event.preventDefault();
    setResetError('');
    setResetMsg('');
    setFallbackCode('');
    setResetBusy(true);
    try {
      const result = await requestPasswordReset(resetId);
      const name = result?.user?.name || 'Customer';
      const toEmail = result?.user?.email || (result.type === 'email' ? result.normalized : '');
      const toPhone = result?.user?.phone || (result.type === 'mobile' ? result.normalized : '');
      let delivered = false;
      if (toEmail) {
        try {
          const r = await sendPasswordResetEmail({ to: toEmail, name, code: result.code, expiresAt: result.expiresAt });
          if (r?.ok) delivered = true;
        } catch { /* ignore */ }
      }
      if (!delivered && toPhone) {
        try {
          const r = await sendPasswordResetSMS({ phone: toPhone, code: result.code });
          if (r?.ok) delivered = true;
        } catch { /* ignore */ }
      }
      setResetStep('confirm');
      if (delivered) {
        setResetMsg(`A 6-digit recovery code was sent to your registered ${toEmail ? 'email' : 'mobile number'}. It expires in 10 minutes.`);
      } else {
        setFallbackCode(result.code);
        setResetMsg('Automatic message delivery is not configured on this device. Use this recovery code now (expires in 10 minutes).');
      }
    } catch (err) {
      setResetError(err.message || 'Could not start password recovery.');
    } finally {
      setResetBusy(false);
    }
  };

  const confirmReset = async (event) => {
    event.preventDefault();
    setResetError('');
    setResetBusy(true);
    try {
      await resetPasswordWithCode({ identifier: resetId, code: resetCode, newPassword });
      notify('Password updated. You are now logged in.');
      navigate(next, { replace: true });
    } catch (err) {
      setResetError(err.message || 'Could not reset password.');
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <AuthShell
      eyebrow={mode === 'reset' ? 'Password recovery' : 'Welcome back'}
      title={mode === 'reset' ? 'Reset your password' : 'Log in to your account'}
      subtitle={mode === 'reset' ? 'Verify your account with a recovery code and set a new password.' : 'Use the mobile number or email you signed up with.'}
      footer={
        mode === 'reset' ? (
          <>
            Remembered your password?{' '}
            <button type="button" className="auth-link" onClick={() => { setMode('login'); setResetError(''); setResetMsg(''); }}>Back to login</button>
          </>
        ) : (
          <>
            New to Shop Shravasti?{' '}
            <Link to={`/signup${next !== '/account' ? `?next=${encodeURIComponent(next)}` : ''}`}>
              Create an account
            </Link>
          </>
        )
      }
    >
      {mode === 'reset' ? (
        <form className="form" onSubmit={resetStep === 'request' ? requestCode : confirmReset} noValidate>
          {resetError && (
            <div className="form-alert" role="alert">
              <Icon name="alert" size={16} /> {resetError}
            </div>
          )}
          {resetMsg && (
            <div className="form-alert form-alert--success" role="status">
              <Icon name="check" size={16} /> {resetMsg}
            </div>
          )}
          {fallbackCode && (
            <div className="reset-code-box" aria-label="Recovery code">
              <span>Recovery code</span>
              <strong>{fallbackCode}</strong>
            </div>
          )}

          <label className="field">
            <span>Mobile number or email</span>
            <input
              type="text"
              name="reset-identifier"
              value={resetId}
              onChange={(event) => setResetId(event.target.value)}
              placeholder="78956 78378 or you@example.com"
              autoComplete="username"
              required
              disabled={resetStep === 'confirm'}
            />
          </label>

          {resetStep === 'confirm' && (
            <>
              <label className="field">
                <span>6-digit recovery code</span>
                <input
                  type="text"
                  name="reset-code"
                  value={resetCode}
                  onChange={(event) => setResetCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                />
              </label>
              <label className="field">
                <span>New password</span>
                <div className="field__password">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    name="new-password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="At least 6 characters"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="field__toggle"
                    onClick={() => setShowNewPassword((value) => !value)}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  >
                    {showNewPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </label>
            </>
          )}

          <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={resetBusy}>
            {resetBusy ? 'Please wait…' : resetStep === 'request' ? 'Send recovery code' : 'Set new password'}
            {!resetBusy && <Icon name="arrow" size={17} />}
          </button>

          {resetStep === 'confirm' && (
            <button type="button" className="btn btn--outline btn--block" onClick={() => { setResetStep('request'); setResetCode(''); setFallbackCode(''); setResetMsg(''); setResetError(''); }}>
              Send a new code
            </button>
          )}
        </form>
      ) : (
        <form className="form" onSubmit={submit} noValidate>
          {error && (
            <div className="form-alert" role="alert">
              <Icon name="alert" size={16} /> {error}
            </div>
          )}

          <label className="field">
            <span>Mobile number or email</span>
            <input
              type="text"
              name="identifier"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder="78956 78378 or you@example.com"
              autoComplete="username"
              required
            />
          </label>

          <label className="field">
            <div className="field__row">
              <span>Password</span>
              <button type="button" className="auth-link" onClick={startReset}>Forgot password?</button>
            </div>
            <div className="field__password">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="field__toggle"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </label>

          <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={busy}>
            {busy ? 'Logging in…' : 'Log in'}
            {!busy && <Icon name="arrow" size={17} />}
          </button>

          <div className="auth-divider">
            <span>or</span>
          </div>

          <Link to="/checkout" className="btn btn--outline btn--block">
            Continue to guest checkout
          </Link>
        </form>
      )}
    </AuthShell>
  );
}
