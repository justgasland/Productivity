import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { WarningCircle, Sparkle } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', department: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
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
        <h1>Seconds to sign up!</h1>
        <p className="auth-sub">Roles are elevated later by an administrator.</p>

        {error && (
          <div className="auth-error">
            <WarningCircle /> {error}
          </div>
        )}

        <div className="field">
          <label>Full Name</label>
          <input placeholder="John Doe" value={form.fullName} onChange={update('fullName')} required />
        </div>
        <div className="field">
          <label>Work Email</label>
          <input type="email" placeholder="example@site.com" value={form.email} onChange={update('email')} required />
        </div>
        <div className="field">
          <label>Department</label>
          <input placeholder="e.g. Finance" value={form.department} onChange={update('department')} required />
        </div>
        <div className="field">
          <label>Choose Password</label>
          <input
            type="password"
            placeholder="Minimum 6 characters"
            value={form.password}
            onChange={update('password')}
            required
            minLength={6}
          />
        </div>

        <button className="auth-btn" type="submit" disabled={submitting}>
          {submitting ? 'Creating workspace…' : 'Sign Up'}
        </button>

        <p className="auth-alt">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}
