import { useState } from 'react';
import { Link } from 'react-router-dom';
import BrandMark from '../BrandMark';
import Icon from '../Icons';
import { adminLogin } from '../../lib/admin';

export default function AdminLogin({ onSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await adminLogin(username, password);
      onSuccess();
    } catch (err) {
      setError(err.message || 'Unable to log in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-login">
      <div className="admin-login__aside">
        <div className="admin-login__pattern" aria-hidden="true" />
        <Link to="/" className="admin-brand admin-brand--light">
          <BrandMark size={46} />
          <span>
            <strong>Shop Shravasti</strong>
            <small>Store admin</small>
          </span>
        </Link>
        <div className="admin-login__copy">
          <p className="eyebrow eyebrow--light">Behind the counter</p>
          <h2>Run the store, one order at a time.</h2>
          <p>
            Accept orders, hand them to a rider, and share live tracking with your
            customers — all from one place.
          </p>
          <ul>
            <li>
              <Icon name="package" size={18} /> New orders in real time
            </li>
            <li>
              <Icon name="truck" size={18} /> Dispatch with tracking details
            </li>
            <li>
              <Icon name="grid" size={18} /> Manage stock &amp; prices
            </li>
          </ul>
        </div>
        <p className="admin-login__note">Authorised store staff only.</p>
      </div>

      <main className="admin-login__main">
        <form className="admin-login__card" onSubmit={submit}>
          <p className="eyebrow">Admin access</p>
          <h1>Log in to the counter</h1>
          <p className="muted">
            Use your store admin credentials to manage orders and products.
          </p>

          {error && (
            <div className="form-alert" role="alert">
              <Icon name="alert" size={16} /> {error}
            </div>
          )}

          <label className="field">
            <span>Admin username</span>
            <input
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="admin"
              autoComplete="username"
              autoCapitalize="none"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <div className="field__password">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter admin password"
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
            {busy ? 'Checking…' : 'Enter admin panel'}
            {!busy && <Icon name="arrow" size={17} />}
          </button>

          <Link to="/" className="admin-login__back">
            <Icon name="back" size={14} /> Back to store
          </Link>
        </form>
      </main>
    </div>
  );
}
