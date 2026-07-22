import { useEffect, useState } from 'react';
import { ShieldCheck, WarningCircle, UsersThree } from '@phosphor-icons/react';
import * as api from '../api/misc';
import { useAuth } from '../context/AuthContext';
import ViewHeader from '../components/ViewHeader';
import Dropdown from '../components/Dropdown';
import { initials, avatarColor } from '../utils';

const ROLE_OPTIONS = [
  { value: 'employee', label: 'Employee' },
  { value: 'department_head', label: 'Department Head' },
  { value: 'admin', label: 'Admin' },
];

export default function AdminPanel() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => api.listUsers().then(setUsers);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const handleRoleChange = async (id, role) => {
    setError('');
    try {
      await api.updateUserRole(id, role);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update role.');
    }
  };

  const handleToggleActive = async (id, isActive) => {
    setError('');
    try {
      await api.setUserActive(id, isActive);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.');
    }
  };

  return (
    <>
      <ViewHeader space={user?.department || 'Team'} section="Admin" sectionIcon={ShieldCheck} />

      <div className="page-title-row">
        <h1 className="page-title">Manage Users</h1>
        <span className="page-title-sub">{users.length} members</span>
      </div>

      {error && (
        <div className="inline-error">
          <WarningCircle /> {error}
        </div>
      )}

      <div className="view-scroll" style={{ marginTop: 10 }}>
        {loading ? (
          <div className="loading-state">Loading…</div>
        ) : users.length === 0 ? (
          <div className="empty-note">
            <UsersThree />
            <span className="e-title">No members yet</span>
            Registered users will appear here.
          </div>
        ) : (
          <div className="list-wrap">
            <table className="list-table">
              <thead>
                <tr>
                  <th style={{ width: '28%' }}>Name</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Role</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <span className="assignee">
                        <span className="mini-avatar" style={{ background: avatarColor(u.fullName) }}>
                          {initials(u.fullName)}
                        </span>
                        <span style={{ fontWeight: 500, color: 'var(--text-strong)' }}>{u.fullName}</span>
                      </span>
                    </td>
                    <td className="muted">{u.email}</td>
                    <td className="muted">{u.department}</td>
                    <td>
                      <Dropdown value={u.role} options={ROLE_OPTIONS} onChange={(role) => handleRoleChange(u.id, role)} />
                    </td>
                    <td>
                      <button
                        className={`tag-btn ${u.isActive ? 'on' : 'off'}`}
                        onClick={() => handleToggleActive(u.id, !u.isActive)}
                      >
                        {u.isActive ? 'Active' : 'Deactivated'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
