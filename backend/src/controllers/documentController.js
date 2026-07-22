const Document = require('../models/Document');
const DocumentVersion = require('../models/DocumentVersion');
const { STATUSES, canTransition } = require('../config/workflow');
const { ROLES } = require('../config/roles');
const { logAction } = require('../utils/log');
const { notify } = require('../utils/notify');
const { persistEdit, addPage, updateSettings, ensurePages, DocumentEditError } = require('../services/documentService');
const CollaborationLog = require('../models/CollaborationLog');

function getIo(req) {
  return req.app.get('io');
}

// --- Document Initiation (Activity Diagram step 2) -------------------------
async function createDocument(req, res) {
  const { title } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ message: 'Title is required.' });
  }

  const initialContent = req.body.content || '';
  const document = await Document.create({
    title: title.trim(),
    department: req.user.department,
    content: initialContent,
    pages: [{ title: 'Page 1', content: initialContent }],
    owner: req.user._id,
    collaborators: [req.user._id],
  });

  await DocumentVersion.create({
    document: document._id,
    versionNumber: 1,
    content: document.content,
    editedBy: req.user._id,
    statusAtSave: STATUSES.DRAFT,
  });

  await logAction(document._id, req.user._id, 'created', `Document "${document.title}" created.`);

  return res.status(201).json({ document });
}

// --- Listing (role-aware) ---------------------------------------------------
async function listDocuments(req, res) {
  const { role, department, _id } = req.user;
  let filter = {};

  if (role === ROLES.ADMIN) {
    filter = {}; // full repository visibility
  } else if (role === ROLES.DEPARTMENT_HEAD) {
    // Reviewer sees their department's submitted/in-review/approved/archived docs,
    // plus anything they personally authored.
    filter = {
      $or: [
        { department, status: { $in: [STATUSES.SUBMITTED, STATUSES.IN_REVIEW, STATUSES.APPROVED, STATUSES.ARCHIVED, STATUSES.REJECTED] } },
        { owner: _id },
      ],
    };
  } else {
    // Employee: own documents, collaborations, and everything in their
    // department — colleagues can see what's going on in their department.
    filter = { $or: [{ owner: _id }, { collaborators: _id }, { department }] };
  }

  const documents = await Document.find(filter)
    .populate('owner', 'fullName email department')
    .populate('reviewer', 'fullName email')
    .sort({ updatedAt: -1 });

  return res.json({ documents });
}

async function getDocument(req, res) {
  const document = await Document.findById(req.params.id)
    .populate('owner', 'fullName email department')
    .populate('reviewer', 'fullName email')
    .populate('collaborators', 'fullName email');
  if (!document) {
    return res.status(404).json({ message: 'Document not found.' });
  }
  await ensurePages(document);
  return res.json({ document });
}

// Full lifecycle timeline — who did what, when (Chapter 3.6 Collaboration Logs).
async function getActivity(req, res) {
  const activity = await CollaborationLog.find({ document: req.params.id })
    .populate('user', 'fullName')
    .sort({ createdAt: 1 });
  return res.json({ activity });
}

async function addPageHandler(req, res) {
  try {
    const document = await addPage({ documentId: req.params.id, user: req.user, title: req.body.title });
    return res.status(201).json({ document });
  } catch (err) {
    if (err instanceof DocumentEditError) return res.status(err.status).json({ message: err.message });
    throw err;
  }
}

async function updateSettingsHandler(req, res) {
  try {
    const document = await updateSettings({ documentId: req.params.id, user: req.user, settings: req.body });
    return res.json({ document });
  } catch (err) {
    if (err instanceof DocumentEditError) return res.status(err.status).json({ message: err.message });
    throw err;
  }
}

async function getVersions(req, res) {
  const versions = await DocumentVersion.find({ document: req.params.id })
    .populate('editedBy', 'fullName email')
    .sort({ versionNumber: -1 });
  return res.json({ versions });
}

// --- Editing (draft / revision_requested) -----------------------------------
// This is the REST fallback for saving content; live co-editing/broadcast is
// handled over Socket.io (see sockets/collaborationSocket.js), which calls the
// same persistence path.
async function saveContent(req, res) {
  try {
    const document = await persistEdit({
      documentId: req.params.id,
      user: req.user,
      content: req.body.content,
      pageIndex: Number(req.body.pageIndex) || 0,
    });
    return res.json({ document });
  } catch (err) {
    if (err instanceof DocumentEditError) {
      return res.status(err.status).json({ message: err.message });
    }
    throw err;
  }
}

async function addCollaborator(req, res) {
  const document = await Document.findById(req.params.id);
  if (!document) {
    return res.status(404).json({ message: 'Document not found.' });
  }
  const requesterId = req.user._id.toString();
  const mayAdd =
    document.owner.toString() === requesterId ||
    document.collaborators.some((c) => c.toString() === requesterId) ||
    req.user.role === ROLES.ADMIN;
  if (!mayAdd) {
    return res.status(403).json({ message: 'Only the owner, a collaborator, or an admin can add collaborators.' });
  }
  const { userId } = req.body;
  if (!document.collaborators.some((c) => c.toString() === userId)) {
    document.collaborators.push(userId);
    await document.save();
    await logAction(document._id, req.user._id, 'edited', 'Added a collaborator.');
  }
  const populated = await Document.findById(document._id)
    .populate('owner', 'fullName email department')
    .populate('reviewer', 'fullName email')
    .populate('collaborators', 'fullName email');
  return res.json({ document: populated });
}

// --- Workflow transitions (Activity Diagram steps 3-6) ----------------------

async function submit(req, res) {
  const document = await Document.findById(req.params.id).populate('owner');
  if (!document) return res.status(404).json({ message: 'Document not found.' });

  if (!canTransition(document.status, STATUSES.SUBMITTED)) {
    return res.status(409).json({ message: `Cannot submit from status "${document.status}".` });
  }
  if (document.owner._id.toString() !== req.user._id.toString() && req.user.role !== ROLES.ADMIN) {
    return res.status(403).json({ message: 'Only the document owner can submit it for review.' });
  }

  document.status = STATUSES.SUBMITTED;
  await document.save();
  await logAction(document._id, req.user._id, 'submitted', 'Document submitted for review.');

  const io = getIo(req);
  const { ROLES: R } = require('../config/roles');
  const User = require('../models/User');
  const heads = await User.find({ role: R.DEPARTMENT_HEAD, department: document.department, isActive: true });
  await Promise.all(
    heads.map((head) =>
      notify(io, {
        recipient: head._id,
        document: document._id,
        message: `"${document.title}" was submitted for your review.`,
        type: 'submission',
      })
    )
  );

  return res.json({ document });
}

async function startReview(req, res) {
  const document = await Document.findById(req.params.id);
  if (!document) return res.status(404).json({ message: 'Document not found.' });

  if (!canTransition(document.status, STATUSES.IN_REVIEW)) {
    return res.status(409).json({ message: `Cannot start review from status "${document.status}".` });
  }
  if (req.user.role !== ROLES.DEPARTMENT_HEAD && req.user.role !== ROLES.ADMIN) {
    return res.status(403).json({ message: 'Only a department head can begin a review.' });
  }

  document.status = STATUSES.IN_REVIEW;
  document.reviewer = req.user._id;
  await document.save();
  await logAction(document._id, req.user._id, 'review_started', 'Review started.');

  const io = getIo(req);
  await notify(io, {
    recipient: document.owner,
    document: document._id,
    message: `"${document.title}" is now under review by ${req.user.fullName}.`,
    type: 'review',
  });

  return res.json({ document });
}

async function requestRevision(req, res) {
  const document = await Document.findById(req.params.id);
  if (!document) return res.status(404).json({ message: 'Document not found.' });

  if (!canTransition(document.status, STATUSES.REVISION_REQUESTED)) {
    return res.status(409).json({ message: `Cannot request revision from status "${document.status}".` });
  }
  if (req.user.role !== ROLES.DEPARTMENT_HEAD && req.user.role !== ROLES.ADMIN) {
    return res.status(403).json({ message: 'Only a department head can request revisions.' });
  }

  const { note } = req.body;
  document.status = STATUSES.REVISION_REQUESTED;
  await document.save();
  await logAction(document._id, req.user._id, 'revision_requested', note || 'Revision requested.');

  const io = getIo(req);
  await notify(io, {
    recipient: document.owner,
    document: document._id,
    message: `Revisions were requested on "${document.title}"${note ? `: ${note}` : '.'}`,
    type: 'revision',
  });

  return res.json({ document });
}

async function approve(req, res) {
  const document = await Document.findById(req.params.id);
  if (!document) return res.status(404).json({ message: 'Document not found.' });

  if (!canTransition(document.status, STATUSES.APPROVED)) {
    return res.status(409).json({ message: `Cannot approve from status "${document.status}".` });
  }
  if (req.user.role !== ROLES.DEPARTMENT_HEAD && req.user.role !== ROLES.ADMIN) {
    return res.status(403).json({ message: 'Only a department head can approve a document.' });
  }

  document.status = STATUSES.APPROVED;
  await document.save();
  await logAction(document._id, req.user._id, 'approved', 'Document approved.');

  const io = getIo(req);
  await notify(io, {
    recipient: document.owner,
    document: document._id,
    message: `"${document.title}" has been approved.`,
    type: 'approval',
  });

  return res.json({ document });
}

async function reject(req, res) {
  const document = await Document.findById(req.params.id);
  if (!document) return res.status(404).json({ message: 'Document not found.' });

  if (!canTransition(document.status, STATUSES.REJECTED)) {
    return res.status(409).json({ message: `Cannot reject from status "${document.status}".` });
  }
  if (req.user.role !== ROLES.DEPARTMENT_HEAD && req.user.role !== ROLES.ADMIN) {
    return res.status(403).json({ message: 'Only a department head can reject a document.' });
  }

  const { note } = req.body;
  document.status = STATUSES.REJECTED;
  await document.save();
  await logAction(document._id, req.user._id, 'rejected', note || 'Document rejected.');

  const io = getIo(req);
  await notify(io, {
    recipient: document.owner,
    document: document._id,
    message: `"${document.title}" was rejected${note ? `: ${note}` : '.'}`,
    type: 'rejection',
  });

  return res.json({ document });
}

// --- Synchronization and Distribution / Archiving (Activity Diagram 6-7) ---
async function archive(req, res) {
  const document = await Document.findById(req.params.id).populate('collaborators');
  if (!document) return res.status(404).json({ message: 'Document not found.' });

  if (!canTransition(document.status, STATUSES.ARCHIVED)) {
    return res.status(409).json({ message: `Cannot archive from status "${document.status}".` });
  }
  if (req.user.role !== ROLES.DEPARTMENT_HEAD && req.user.role !== ROLES.ADMIN) {
    return res.status(403).json({ message: 'Only a department head or admin can archive a document.' });
  }

  document.status = STATUSES.ARCHIVED;
  document.isArchived = true;
  await document.save();
  await logAction(document._id, req.user._id, 'archived', 'Document synchronized and archived.');

  const io = getIo(req);
  const recipients = new Set([document.owner.toString(), ...document.collaborators.map((c) => c._id.toString())]);
  await Promise.all(
    [...recipients].map((recipientId) =>
      notify(io, {
        recipient: recipientId,
        document: document._id,
        message: `"${document.title}" has been archived and published internally.`,
        type: 'archive',
      })
    )
  );

  return res.json({ document });
}

module.exports = {
  createDocument,
  listDocuments,
  getDocument,
  getVersions,
  getActivity,
  addPageHandler,
  updateSettingsHandler,
  saveContent,
  addCollaborator,
  submit,
  startReview,
  requestRevision,
  approve,
  reject,
  archive,
};
