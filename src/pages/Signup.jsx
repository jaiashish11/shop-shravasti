import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import Icon from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { detectIdentifierType } from '../lib/format';

export default function Signup() {
  const { signup, isAuthenticated } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/account';

  const [form, setForm] = useState({
    name: '',
    identifier: '',
    password: '',
    confirm: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={next} replace />;
  }

  const update = (key) => (event) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!detectIdentifierType(form.identifier)) {
      setError('Enter a valid 10-digit Indian mobile number or an email address.');
      return;
    }
    if (form.password.length < 6) {
      setError('Choose a password with at least 6 characters.');
      return;
    }
    if (form.password !== form.confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await signup({
        name: form.name,
        identifier: form.identifier,
        password: form.password,
      });
      notify('Account created. Welcome to Shop Shravasti!');
      navigate(next, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to create your account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Join the neighbourhood"
      title="Create your account"
      subtitle="Sign up with a mobile number or email — it takes less than a minute."
      footer={
        <>
          Already have an account?{' '}
          <Link to={`/login${next !== '/account' ? `?next=${encodeURIComponent(next)}` : ''}`}>
            Log in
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
          <span>Full name</span>
          <input
            type="text"
            name="name"
            value={form.name}
            onChange={update('name')}
            placeholder="e.g. Ashish Jaiswal"
            autoComplete="name"
            required
          />
        </label>

        <label className="field">
          <span>Mobile number or email</span>
          <input
            type="text"
            name="identifier"
            value={form.identifier}
            onChange={update('identifier')}
            placeholder="78956 78378 or you@example.com"
            autoComplete="username"
            required
          />
          <small className="field__hint">
            You will use this to log in and to receive order updates.
          </small>
        </label>

        <div className="form-row">
          <label className="field">
            <span>Password</span>
            <div className="field__password">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={form.password}
                onChange={update('password')}
                placeholder="Min. 6 characters"
                autoComplete="new-password"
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

          <label className="field">
            <span>Confirm password</span>
            <input
              type={showPassword ? 'text' : 'password'}
              name="confirm"
              value={form.confirm}
              onChange={update('confirm')}
              placeholder="Re-enter password"
              autoComplete="new-password"
              required
            />
          </label>
        </div>

        <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
          {!busy && <Icon name="arrow" size={17} />}
        </button>

        <p className="fineprint fineprint--center">
          By creating an account you agree to our fair-use store policy. Your password
          is stored only as a salted hash on this device.
        </p>
      </form>
    </AuthShell>
  );
}
