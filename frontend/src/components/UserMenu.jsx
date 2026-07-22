import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Files, ClipboardText, SignOut } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { initials, avatarColor } from '../utils';

export default function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const go = (path) => {
    setOpen(false);
    navigate(path);
  };

  return (
    <div className="menu-anchor" ref={ref}>
      <button className="avatar-btn" onClick={() => setOpen((o) => !o)}>
        <span className="avatar" style={{ background: avatarColor(user.fullName) }}>
          {initials(user.fullName)}
          <span className="presence-dot" />
        </span>
      </button>

      {open && (
        <div className="dropdown">
          <div className="menu-user">
            <span className="avatar" style={{ background: avatarColor(user.fullName) }}>
              {initials(user.fullName)}
              <span className="presence-dot" />
            </span>
            <div>
              <div className="u-name">{user.fullName}</div>
              <div className="u-sub">Online</div>
            </div>
          </div>

          <div className="menu-divider" />

          <div className="menu-section">Workspace</div>
          <button className="menu-item" onClick={() => go('/documents')}>
            <Files /> My Documents
          </button>
          {(user.role === 'department_head' || user.role === 'admin') && (
            <button className="menu-item" onClick={() => go('/review')}>
              <ClipboardText /> Review Queue
            </button>
          )}

          <div className="menu-divider" />

          <div className="menu-section">
            {user.role.replace('_', ' ')} · {user.department}
          </div>
          <button className="menu-item danger" onClick={handleLogout}>
            <SignOut /> Log out
          </button>
        </div>
      )}
    </div>
  );
}
