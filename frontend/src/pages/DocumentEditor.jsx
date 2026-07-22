import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  FileText,
  FilePlus,
  Files,
  LockSimple,
  LockSimpleOpen,
  FloppyDisk,
  CheckCircle,
  PaperPlaneTilt,
  Eye,
  ArrowCounterClockwise,
  XCircle,
  Archive,
  ClockCounterClockwise,
  TextAa,
  WarningCircle,
  PencilSimpleLine,
  Plus,
  ChatText,
  UserPlus,
  X,
} from '@phosphor-icons/react';
import * as docsApi from '../api/documents';
import * as miscApi from '../api/misc';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { STATUS_LABELS } from '../constants';
import ViewHeader from '../components/ViewHeader';
import Dropdown from '../components/Dropdown';
import { initials, avatarColor, timeAgo } from '../utils';

const EDITABLE_STATUSES = ['draft', 'revision_requested', 'submitted'];

const ACTIVITY_META = {
  created: { icon: Plus, bg: 'var(--brand-soft)', fg: 'var(--brand-text)', label: 'created this document' },
  edited: { icon: PencilSimpleLine, bg: '#f3f4f6', fg: '#646a73', label: 'edited' },
  submitted: { icon: PaperPlaneTilt, bg: 'var(--warning-soft)', fg: 'var(--warning)', label: 'submitted for review' },
  review_started: { icon: Eye, bg: 'var(--info-soft)', fg: 'var(--info)', label: 'started the review' },
  annotated: { icon: ChatText, bg: 'var(--info-soft)', fg: 'var(--info)', label: 'left an annotation' },
  revision_requested: {
    icon: ArrowCounterClockwise,
    bg: 'var(--danger-soft)',
    fg: 'var(--danger)',
    label: 'requested revisions',
  },
  approved: { icon: CheckCircle, bg: 'var(--success-soft)', fg: 'var(--success)', label: 'approved the document' },
  rejected: { icon: XCircle, bg: 'var(--danger-soft)', fg: 'var(--danger)', label: 'rejected the document' },
  archived: { icon: Archive, bg: '#f3f4f6', fg: '#646a73', label: 'archived the document' },
};

const FONT_OPTIONS = [
  { value: 'system', label: 'System', glyph: 'Aa' },
  { value: 'serif', label: 'Serif', glyph: 'Ss' },
  { value: 'mono', label: 'Mono', glyph: '00' },
];
const SIZE_OPTIONS = [
  { value: 'small', label: 'Small' },
  { value: 'default', label: 'Default' },
  { value: 'large', label: 'Large' },
];
const WIDTH_OPTIONS = [
  { value: 'default', label: 'Default' },
  { value: 'full', label: 'Full width' },
];

export default function DocumentEditor() {
  const { id } = useParams();
  const { user } = useAuth();
  const { socket, connected } = useSocket();

  const [document, setDocument] = useState(null);
  const [pages, setPages] = useState([]);
  const [activePage, setActivePage] = useState(0);
  const [versions, setVersions] = useState([]);
  const [activity, setActivity] = useState([]);
  const [members, setMembers] = useState([]);
  const [lockedBy, setLockedBy] = useState(null);
  const [presence, setPresence] = useState([]);
  const [saveState, setSaveState] = useState('idle');
  const [revisionNote, setRevisionNote] = useState('');
  const [error, setError] = useState('');
  const [panelOpen, setPanelOpen] = useState(true);
  const [stylesOpen, setStylesOpen] = useState(false);
  const [addingCollab, setAddingCollab] = useState(false);
  const stylesRef = useRef(null);

  const iHoldLock = lockedBy === user?.id;
  const isEditable = document && EDITABLE_STATUSES.includes(document.status);
  const isCollaborator =
    document && (document.owner?._id === user?.id || document.collaborators?.some((c) => c._id === user?.id));

  const loadVersions = useCallback(() => {
    docsApi.getVersions(id).then(setVersions).catch(() => {});
  }, [id]);

  const loadActivity = useCallback(() => {
    docsApi.getActivity(id).then(setActivity).catch(() => {});
  }, [id]);

  useEffect(() => {
    docsApi.getDocument(id).then((d) => {
      setDocument(d);
      setPages(d.pages?.length ? d.pages : [{ title: 'Page 1', content: d.content || '' }]);
    });
    loadVersions();
    loadActivity();
    miscApi.listDepartmentMembers().then(setMembers).catch(() => {});
  }, [id, loadVersions, loadActivity]);

  useEffect(() => {
    const onClick = (e) => {
      if (stylesRef.current && !stylesRef.current.contains(e.target)) setStylesOpen(false);
    };
    window.document.addEventListener('mousedown', onClick);
    return () => window.document.removeEventListener('mousedown', onClick);
  }, []);

  useEffect(() => {
    if (!socket || !connected) return;

    socket.emit('document:join', { documentId: id }, (res) => {
      if (res?.ok) {
        setLockedBy(res.lockedBy);
        if (res.document?.pages?.length) setPages(res.document.pages);
      }
    });

    const onJoined = (p) => setPresence((prev) => [...prev.filter((x) => x.userId !== p.userId), p]);
    const onLeft = (p) => setPresence((prev) => prev.filter((x) => x.userId !== p.userId));
    const onLockChanged = ({ lockedBy: lb }) => setLockedBy(lb);
    const onContentChanged = ({ pageIndex, content, byUserId }) => {
      if (byUserId !== user.id) {
        setPages((prev) => prev.map((p, i) => (i === pageIndex ? { ...p, content } : p)));
      }
    };
    const onContentSaved = ({ pageIndex, content, currentVersion, byUserId }) => {
      setPages((prev) => prev.map((p, i) => (i === pageIndex ? { ...p, content } : p)));
      setDocument((prev) => (prev ? { ...prev, currentVersion } : prev));
      if (byUserId !== user.id) {
        loadVersions();
        loadActivity();
      }
    };

    socket.on('presence:joined', onJoined);
    socket.on('presence:left', onLeft);
    socket.on('lock:changed', onLockChanged);
    socket.on('content:changed', onContentChanged);
    socket.on('content:saved', onContentSaved);

    return () => {
      socket.emit('document:leave', { documentId: id });
      socket.off('presence:joined', onJoined);
      socket.off('presence:left', onLeft);
      socket.off('lock:changed', onLockChanged);
      socket.off('content:changed', onContentChanged);
      socket.off('content:saved', onContentSaved);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, connected, id]);

  const handleAcquireLock = () => {
    setError('');
    socket?.emit('lock:acquire', { documentId: id }, (res) => {
      if (!res.ok) setError(res.message);
    });
  };

  const handleReleaseLock = () => socket?.emit('lock:release', { documentId: id });

  const handleChange = (e) => {
    const value = e.target.value;
    setPages((prev) => prev.map((p, i) => (i === activePage ? { ...p, content: value } : p)));
    if (iHoldLock) socket?.emit('content:change', { documentId: id, pageIndex: activePage, content: value });
  };

  const handleSave = () => {
    if (!iHoldLock) return;
    setSaveState('saving');
    socket?.emit(
      'content:save',
      { documentId: id, pageIndex: activePage, content: pages[activePage]?.content ?? '' },
      (res) => {
        if (res.ok) {
          setSaveState('saved');
          loadVersions();
          loadActivity();
          setTimeout(() => setSaveState('idle'), 1600);
        } else {
          setSaveState('error');
          setError(res.message);
        }
      }
    );
  };

  const handleAddPage = async () => {
    setError('');
    try {
      const updated = await docsApi.addPage(id);
      setPages(updated.pages);
      setActivePage(updated.pages.length - 1);
      loadActivity();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add page.');
    }
  };

  const handleSetting = async (key, value) => {
    try {
      const updated = await docsApi.updateSettings(id, { [key]: value });
      setDocument((prev) => ({ ...prev, settings: updated.settings }));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update styles.');
    }
  };

  const handleAddCollaborator = async (userId) => {
    setError('');
    try {
      const updated = await docsApi.addCollaborator(id, userId);
      setDocument((prev) => ({ ...prev, collaborators: updated.collaborators }));
      setAddingCollab(false);
      loadActivity();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add collaborator.');
    }
  };

  const runAction = async (fn) => {
    setError('');
    try {
      const updated = await fn();
      setDocument((prev) => ({ ...prev, ...updated, owner: prev.owner, collaborators: prev.collaborators }));
      loadActivity();
    } catch (err) {
      setError(err.response?.data?.message || 'Action failed.');
    }
  };

  if (!document) return <div className="loading-state">Loading…</div>;

  const isOwner = document.owner?._id === user.id;
  const isReviewer = user.role === 'department_head' || user.role === 'admin';
  const lastVersion = versions[0];
  const settings = document.settings || { fontStyle: 'system', fontSize: 'default', pageWidth: 'default' };

  // Contributors = owner + everyone who saved a version, one stacked element.
  const contributors = [];
  const seen = new Set();
  const pushContrib = (u) => {
    if (u && u._id && !seen.has(u._id)) {
      seen.add(u._id);
      contributors.push(u);
    }
  };
  pushContrib(document.owner);
  versions.forEach((v) => pushContrib(v.editedBy));

  const collabIds = new Set([document.owner?._id, ...(document.collaborators?.map((c) => c._id) || [])]);
  const addableMembers = members.filter((m) => !collabIds.has(m.id));

  const paperClass = [
    'paper',
    settings.pageWidth === 'full' ? 'full' : '',
    settings.fontStyle !== 'system' ? settings.fontStyle : '',
    `size-${settings.fontSize}`,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      <ViewHeader
        space={document.department}
        section="Docs"
        sectionIcon={Files}
        page={document.title}
        right={
          <>
            <div className="presence-stack">
              {presence.map((p) => (
                <span key={p.userId} className="avatar" style={{ background: avatarColor(p.fullName) }} title={p.fullName}>
                  {initials(p.fullName)}
                </span>
              ))}
            </div>
            <div className="menu-anchor" ref={stylesRef}>
              <button
                className={`tb-icon${stylesOpen ? ' active' : ''}`}
                title="Page styles"
                onClick={() => setStylesOpen((o) => !o)}
              >
                <TextAa />
              </button>
              {stylesOpen && (
                <div className="popover">
                  <h5>Page Styles</h5>
                  <div className="opt-group">
                    <div className="opt-label">Font style</div>
                    <div className="opt-row">
                      {FONT_OPTIONS.map((o) => (
                        <button
                          key={o.value}
                          className={`opt-card${settings.fontStyle === o.value ? ' selected' : ''}`}
                          onClick={() => handleSetting('fontStyle', o.value)}
                        >
                          <span
                            className="g"
                            style={
                              o.value === 'serif'
                                ? { fontFamily: 'Georgia, serif' }
                                : o.value === 'mono'
                                  ? { fontFamily: 'Consolas, monospace' }
                                  : {}
                            }
                          >
                            {o.glyph}
                          </span>
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="opt-group">
                    <div className="opt-label">Font size</div>
                    <div className="opt-row">
                      {SIZE_OPTIONS.map((o) => (
                        <button
                          key={o.value}
                          className={`opt-card${settings.fontSize === o.value ? ' selected' : ''}`}
                          onClick={() => handleSetting('fontSize', o.value)}
                        >
                          <span className="g">Aa</span>
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="opt-group">
                    <div className="opt-label">Page width</div>
                    <div className="opt-row two">
                      {WIDTH_OPTIONS.map((o) => (
                        <button
                          key={o.value}
                          className={`opt-card${settings.pageWidth === o.value ? ' selected' : ''}`}
                          onClick={() => handleSetting('pageWidth', o.value)}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <button
              className={`tb-icon${panelOpen ? ' active' : ''}`}
              title="Document panel"
              onClick={() => setPanelOpen((o) => !o)}
            >
              <ClockCounterClockwise />
            </button>
          </>
        }
      />

      {error && (
        <div className="inline-error">
          <WarningCircle /> {error}
        </div>
      )}

      <div className="doc-shell">
        <aside className="pages-panel">
          <div className="pages-label">Pages</div>
          {pages.map((p, i) => (
            <button key={i} className={`page-row${i === activePage ? ' active' : ''}`} onClick={() => setActivePage(i)}>
              <FileText />
              {p.title}
            </button>
          ))}
          {isEditable && isCollaborator && (
            <button className="page-row add" onClick={handleAddPage}>
              <FilePlus />
              Add page
            </button>
          )}
        </aside>

        <div className="doc-main">
          <div className={paperClass}>
            <div className="doc-controls">
              {lockedBy && (
                <span className={`lock-chip${iHoldLock ? ' mine' : ''}`}>
                  <LockSimple /> {iHoldLock ? 'You are editing' : 'Locked by a collaborator'}
                </span>
              )}
              {isEditable && isCollaborator && !iHoldLock && !lockedBy && (
                <button className="cta-btn" onClick={handleAcquireLock}>
                  <LockSimpleOpen /> Start editing
                </button>
              )}
              {iHoldLock && (
                <>
                  <button className="cta-btn" onClick={handleSave} disabled={saveState === 'saving'}>
                    <FloppyDisk /> {saveState === 'saving' ? 'Saving…' : 'Save version'}
                  </button>
                  <button className="pill-btn" onClick={handleReleaseLock}>
                    <LockSimpleOpen /> Release
                  </button>
                  {saveState === 'saved' && (
                    <span className="saved-flash">
                      <CheckCircle weight="fill" /> Saved
                    </span>
                  )}
                </>
              )}
            </div>

            <h1 className="doc-title">{document.title}</h1>

            <div className="doc-meta">
              <span className="contrib-anchor">
                <span className="contrib-stack">
                  {contributors.slice(0, 4).map((c) => (
                    <span key={c._id} className="mini-avatar" style={{ background: avatarColor(c.fullName) }}>
                      {initials(c.fullName)}
                    </span>
                  ))}
                </span>
                <span className="contrib-pop">
                  <div className="cp-title">Contributors</div>
                  {contributors.map((c) => (
                    <div key={c._id} className="cp-row">
                      <span className="mini-avatar" style={{ background: avatarColor(c.fullName) }}>
                        {initials(c.fullName)}
                      </span>
                      {c.fullName}
                      {c._id === document.owner?._id && <span className="cp-sub">owner</span>}
                    </div>
                  ))}
                </span>
              </span>
              <strong>{document.owner?.fullName}</strong>
              <span className="dot">•</span>
              <span>Updated {timeAgo(lastVersion?.createdAt || document.updatedAt)}</span>
              <span className="dot">•</span>
              <span>v{document.currentVersion}</span>
              <span className="dot">•</span>
              <span className={`status-pill status-${document.status}`}>{STATUS_LABELS[document.status]}</span>
            </div>

            <textarea
              className="doc-editor"
              value={pages[activePage]?.content ?? ''}
              onChange={handleChange}
              readOnly={!iHoldLock}
              placeholder={iHoldLock ? 'Start writing…' : "Press 'Start editing' to take the pen…"}
              rows={16}
            />
          </div>
        </div>

        {panelOpen && (
          <aside className="doc-panel">
            <div className="panel-header">
              <h3>Document</h3>
              <button className="panel-close" onClick={() => setPanelOpen(false)}>
                <X />
              </button>
            </div>

            <div className="panel-sec">
              <div className="panel-sec-label">Workflow</div>
              {isOwner && document.status === 'draft' && (
                <button className="p-row accent" onClick={() => runAction(() => docsApi.submitDocument(id))}>
                  <PaperPlaneTilt /> Submit for review
                </button>
              )}
              {isOwner && document.status === 'revision_requested' && (
                <button className="p-row accent" onClick={() => runAction(() => docsApi.submitDocument(id))}>
                  <PaperPlaneTilt /> Re-submit for review
                </button>
              )}
              {isReviewer && document.status === 'submitted' && (
                <button className="p-row accent" onClick={() => runAction(() => docsApi.startReview(id))}>
                  <Eye /> Start review
                </button>
              )}
              {isReviewer && document.status === 'in_review' && (
                <>
                  <button className="p-row accent" onClick={() => runAction(() => docsApi.approveDocument(id))}>
                    <CheckCircle /> Approve
                  </button>
                  <textarea
                    className="wf-note"
                    placeholder="Reviewer note (optional)…"
                    value={revisionNote}
                    onChange={(e) => setRevisionNote(e.target.value)}
                    rows={2}
                  />
                  <button className="p-row" onClick={() => runAction(() => docsApi.requestRevision(id, revisionNote))}>
                    <ArrowCounterClockwise /> Request revision
                  </button>
                  <button className="p-row danger" onClick={() => runAction(() => docsApi.rejectDocument(id, revisionNote))}>
                    <XCircle /> Reject
                  </button>
                </>
              )}
              {isReviewer && document.status === 'approved' && (
                <button className="p-row accent" onClick={() => runAction(() => docsApi.archiveDocument(id))}>
                  <Archive /> Synchronize &amp; archive
                </button>
              )}
              {!isOwner && !isReviewer && (
                <div className="empty-note" style={{ padding: '10px 8px', alignItems: 'flex-start', textAlign: 'left' }}>
                  No workflow actions available to you.
                </div>
              )}
            </div>

            <div className="panel-divider" />

            <div className="panel-sec">
              <div className="panel-sec-label">Collaborators</div>
              {document.collaborators?.map((c) => (
                <div key={c._id} className="collab-row">
                  <span className="mini-avatar" style={{ background: avatarColor(c.fullName) }}>
                    {initials(c.fullName)}
                  </span>
                  {c.fullName}
                  {c._id === document.owner?._id && <span className="c-role">owner</span>}
                </div>
              ))}
              {isCollaborator &&
                (addingCollab ? (
                  <div style={{ padding: '4px 8px' }}>
                    <Dropdown
                      value=""
                      options={[
                        { value: '', label: 'Pick a colleague…' },
                        ...addableMembers.map((m) => ({ value: m.id, label: m.fullName })),
                      ]}
                      onChange={(v) => v && handleAddCollaborator(v)}
                    />
                  </div>
                ) : addableMembers.length > 0 ? (
                  <button className="p-row" onClick={() => setAddingCollab(true)}>
                    <UserPlus /> Add collaborator
                  </button>
                ) : null)}
            </div>

            <div className="panel-divider" />

            <div className="panel-sec">
              <div className="panel-sec-label">Versions</div>
              {versions.slice(0, 8).map((v) => (
                <div key={v._id} className="version-row">
                  <span className="v-badge">v{v.versionNumber}</span>
                  <span className="v-who">{v.editedBy?.fullName || 'Unknown'}</span>
                  <span className="v-when">{timeAgo(v.createdAt)}</span>
                </div>
              ))}
              {versions.length === 0 && (
                <div className="empty-note" style={{ padding: '14px 8px' }}>
                  <ClockCounterClockwise />
                  No saved versions yet.
                </div>
              )}
            </div>

            <div className="panel-divider" />

            <div className="panel-sec">
              <div className="panel-sec-label">Activity</div>
              <div className="timeline">
                {activity.map((a) => {
                  const meta = ACTIVITY_META[a.action] || ACTIVITY_META.edited;
                  const Icon = meta.icon;
                  return (
                    <div key={a._id} className="timeline-item">
                      <span className="timeline-icon" style={{ background: meta.bg, color: meta.fg }}>
                        <Icon />
                      </span>
                      <div className="timeline-body">
                        <div>
                          <strong>{a.user?.fullName || 'Someone'}</strong> {meta.label}
                        </div>
                        {a.details && a.action !== 'edited' && <div className="t-note">{a.details}</div>}
                        <div className="t-time">{timeAgo(a.createdAt)}</div>
                      </div>
                    </div>
                  );
                })}
                {activity.length === 0 && (
                  <div className="empty-note" style={{ padding: '14px 0' }}>
                    <ChatText />
                    No activity yet.
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>
    </>
  );
}
