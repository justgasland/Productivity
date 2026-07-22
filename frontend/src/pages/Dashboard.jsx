import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, FileText, FolderOpen, House } from '@phosphor-icons/react';
import * as docsApi from '../api/documents';
import { useAuth } from '../context/AuthContext';
import { STATUS_LABELS, STATUS_ICONS } from '../constants';
import ViewHeader from '../components/ViewHeader';
import { initials, avatarColor, timeAgo } from '../utils';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    docsApi
      .listDocuments()
      .then(setDocuments)
      .finally(() => setLoading(false));
  }, []);

  const counts = documents.reduce((acc, d) => {
    acc[d.status] = (acc[d.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <>
      <ViewHeader
        space={user?.department || 'Team'}
        section="Home"
        sectionIcon={House}
        right={
          <button className="cta-btn" onClick={() => navigate('/documents')}>
            <Plus /> New Doc
          </button>
        }
      />

      <div className="view-scroll">
        <div className="view-pad">
          {loading ? (
            <div className="loading-state">Loading…</div>
          ) : (
            <>
              <div className="stat-tiles">
                {Object.entries(STATUS_LABELS).map(([key, label]) => {
                  const Icon = STATUS_ICONS[key];
                  return (
                    <div key={key} className="stat-tile">
                      <div className="t-top">
                        <Icon />
                        {label}
                      </div>
                      <div className="t-num">{counts[key] || 0}</div>
                    </div>
                  );
                })}
              </div>

              <h2 className="section-heading">Recent</h2>
              {documents.length === 0 ? (
                <div className="empty-note">
                  <FolderOpen />
                  <span className="e-title">Nothing here yet</span>
                  Your documents will show here once you create one.
                </div>
              ) : (
                <table className="list-table">
                  <thead>
                    <tr>
                      <th style={{ width: '42%' }}>Name</th>
                      <th>Owner</th>
                      <th>Status</th>
                      <th>Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {documents.slice(0, 10).map((d) => (
                      <tr key={d._id}>
                        <td>
                          <Link className="doc-name" to={`/documents/${d._id}`}>
                            <FileText /> {d.title}
                          </Link>
                        </td>
                        <td>
                          <span className="assignee">
                            <span className="mini-avatar" style={{ background: avatarColor(d.owner?.fullName) }}>
                              {initials(d.owner?.fullName)}
                            </span>
                            {d.owner?.fullName}
                          </span>
                        </td>
                        <td>
                          <span className={`status-pill status-${d.status}`}>{STATUS_LABELS[d.status]}</span>
                        </td>
                        <td className="muted">{timeAgo(d.updatedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
