import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, UploadSimple, FileText, Files, MagnifyingGlass } from '@phosphor-icons/react';
import * as docsApi from '../api/documents';
import { STATUS_LABELS } from '../constants';
import { useAuth } from '../context/AuthContext';
import ViewHeader from '../components/ViewHeader';
import { initials, avatarColor, timeAgo } from '../utils';

export default function DocumentList() {
  const { user } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [selected, setSelected] = useState(new Set());
  const addInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    docsApi
      .listDocuments()
      .then(setDocuments)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (adding) addInputRef.current?.focus();
  }, [adding]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const doc = await docsApi.createDocument({ title: newTitle });
    navigate(`/documents/${doc._id}`);
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const doc = await docsApi.uploadDocument(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
    navigate(`/documents/${doc._id}`);
  };

  const filtered = documents.filter((d) => d.title.toLowerCase().includes(query.toLowerCase()));

  const toggleOne = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const allSelected = filtered.length > 0 && filtered.every((d) => selected.has(d._id));
  const toggleAll = () => {
    setSelected(allSelected ? new Set() : new Set(filtered.map((d) => d._id)));
  };

  return (
    <>
      <ViewHeader space={user?.department || 'Team'} section="Docs" sectionIcon={Files} />

      <div className="page-title-row">
        <h1 className="page-title">Documents</h1>
        <span className="page-title-sub">
          {documents.length} in {user?.department}
        </span>
      </div>

      <div className="view-toolbar">
        <input
          className="filter-input"
          placeholder="Search documents…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="toolbar-spacer" />
        <label className="pill-btn" style={{ cursor: 'pointer' }}>
          <UploadSimple /> Upload
          <input ref={fileInputRef} type="file" onChange={handleUpload} hidden />
        </label>
        <button className="cta-btn" onClick={() => setAdding(true)}>
          <Plus /> New Doc
        </button>
      </div>

      {selected.size > 0 && (
        <div className="select-bar">
          {selected.size} selected
          <button onClick={() => setSelected(new Set())}>Clear</button>
        </div>
      )}

      <div className="view-scroll">
        {loading ? (
          <div className="loading-state">Loading…</div>
        ) : documents.length === 0 ? (
          <div className="hero-empty">
            <h1>Write your first document.</h1>
            <p>Create a doc, collaborate in real time, and route it for approval.</p>
            <button className="cta-btn" style={{ marginTop: 18 }} onClick={() => setAdding(true)}>
              <Plus /> New Doc
            </button>
            {adding && (
              <form className="add-form" style={{ justifyContent: 'center' }} onSubmit={handleCreate}>
                <input
                  ref={addInputRef}
                  className="filter-input"
                  placeholder="Document name…"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
                <button className="cta-btn" type="submit">
                  Create
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="list-wrap">
            <table className="list-table">
              <thead>
                <tr>
                  <th style={{ width: 34 }}>
                    <input type="checkbox" className="cu-check" checked={allSelected} onChange={toggleAll} />
                  </th>
                  <th style={{ width: '38%' }}>Name</th>
                  <th>Owner</th>
                  <th>Status</th>
                  <th>Version</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((d) => (
                  <tr key={d._id} className={selected.has(d._id) ? 'selected' : ''}>
                    <td>
                      <input
                        type="checkbox"
                        className="cu-check"
                        checked={selected.has(d._id)}
                        onChange={() => toggleOne(d._id)}
                      />
                    </td>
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
                    <td className="muted">v{d.currentVersion}</td>
                    <td className="muted">{timeAgo(d.updatedAt)}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6}>
                      <div className="empty-note">
                        <MagnifyingGlass />
                        <span className="e-title">No matches</span>
                        No documents match “{query}”.
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {adding ? (
              <form className="add-form" onSubmit={handleCreate}>
                <span className="add-plus">
                  <Plus />
                </span>
                <input
                  ref={addInputRef}
                  className="filter-input"
                  style={{ flex: 1 }}
                  placeholder="Document name…"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  onBlur={() => !newTitle.trim() && setAdding(false)}
                />
                <button className="cta-btn" type="submit">
                  Create
                </button>
              </form>
            ) : (
              <button className="add-row" onClick={() => setAdding(true)}>
                <span className="add-plus">
                  <Plus />
                </span>
                New Document
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );
}
