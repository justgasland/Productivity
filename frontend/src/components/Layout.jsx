import { NavLink } from 'react-router-dom';
import { House, Files, ClipboardText, ShieldCheck } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children }) {
  const { user } = useAuth();

  const isReviewer = user?.role === 'department_head' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';

  const railItems = [
    { to: '/', label: 'Home', icon: House, end: true },
    { to: '/documents', label: 'Docs', icon: Files },
    ...(isReviewer ? [{ to: '/review', label: 'Review', icon: ClipboardText }] : []),
    ...(isAdmin ? [{ to: '/admin', label: 'Admin', icon: ShieldCheck }] : []),
  ];

  return (
    <div className="app">
      <nav className="rail">
        <span className="workspace-logo rail-logo" title="Productivity Suite">
          P
        </span>
        <span className="rail-sep" />
        {railItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `rail-item${isActive ? ' active' : ''}`}>
            {({ isActive }) => (
              <>
                <Icon weight={isActive ? 'fill' : 'regular'} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <main className="view">{children}</main>
    </div>
  );
}
