import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardText, FileText } from '@phosphor-icons/react';
import * as docsApi from '../api/documents';
import { STATUS_LABELS } from '../constants';
import { useAuth } from '../context/AuthContext';
import ViewHeader from '../components/ViewHeader';
import { initials, avatarColor, timeAgo } from '../utils';

const REVIEW_STATUSES = ['submitted', 'in_review'];

export default function ReviewQueue() {
  const { user } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    docsApi
      .listDocuments()
      .then((all) => setDocuments(all.filter((d) => REVIEW_STATUSES.includes(d.status))))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <ViewHeader space={user?.department || 'Team'} section="Review" sectionIcon={ClipboardText} />

      <div className="page-title-row">
        <h1 className="page-title">Review Queue</h1>
        <span className="page-title-sub">{documents.length} waiting</span>
      </div>

      <div className="view-scroll" style={{ marginTop: 10 }}>
        {loading ? (
          <div className="loading-state">Loading…</div>
        ) : documents.length === 0 ? (
          <div className="hero-empty">
            <h1>All clear.</h1>
            <p>Nothing is waiting on your review right now.</p>
          </div>
        ) : (
          <div className="list-wrap">
            <table className="list-table">
              <thead>
                <tr>
                  <th style={{ width: '40%' }}>Name</th>
                  <th>Owner</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Submitted</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((d) => (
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
                    <td className="muted">{d.department}</td>
                    <td>
                      <span className={`status-pill status-${d.status}`}>{STATUS_LABELS[d.status]}</span>
                    </td>
                    <td className="muted">{timeAgo(d.updatedAt)}</td>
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
