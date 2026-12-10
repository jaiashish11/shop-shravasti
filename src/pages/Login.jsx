import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import Icon from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/account';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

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

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Log in to your account"
      subtitle="Use the mobile number or email you signed up with."
      footer={
        <>
          New to Shop Shravasti?{' '}
          <Link to={`/signup${next !== '/account' ? `?next=${encodeURIComponent(next)}` : ''}`}>
            Create an account
          </Link>
        </>
      }
    >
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
          <span>Password</span>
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
    </AuthShell>
  );
}
