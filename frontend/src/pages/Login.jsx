import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { WarningCircle, Sparkle } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-logo">
        <span className="workspace-logo">
          <Sparkle size={17} weight="fill" />
        </span>
        Productivity Suite
      </div>

      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Welcome back!</h1>
        <p className="auth-sub">Sign in to your workspace.</p>

        {error && (
          <div className="auth-error">
            <WarningCircle /> {error}
          </div>
        )}

        <div className="field">
          <label>Work Email</label>
          <input
            type="email"
            placeholder="Enter your work email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label>Password</label>
          <input
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button className="auth-btn" type="submit" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Log In'}
        </button>

        <p className="auth-alt">
          Don't have an account? <Link to="/register">Sign up</Link>
        </p>
      </form>
    </div>
  );
}
