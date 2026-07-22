const Document = require('../models/Document');
const DocumentVersion = require('../models/DocumentVersion');
const { STATUSES } = require('../config/workflow');
const { ROLES } = require('../config/roles');
const { logAction } = require('../utils/log');

class DocumentEditError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

// Ensures a document has a pages[] structure (migrates legacy content field).
async function ensurePages(document) {
  if (!document.pages || document.pages.length === 0) {
    document.pages = [{ title: 'Page 1', content: document.content || '' }];
    await document.save();
  }
  return document;
}

function assertCollaborator(document, user) {
  const isCollaborator =
    document.owner.toString() === user._id.toString() ||
    document.collaborators.some((c) => c.toString() === user._id.toString());
  if (!isCollaborator && user.role !== ROLES.ADMIN) {
    throw new DocumentEditError('You are not a collaborator on this document.', 403);
  }
}

// Single source of truth for "save page content -> new version", used by both
// the REST fallback and the Socket.io live collaboration channel.
async function persistEdit({ documentId, user, content, pageIndex = 0 }) {
  const document = await Document.findById(documentId);
  if (!document) throw new DocumentEditError('Document not found.', 404);
  await ensurePages(document);

  const editable = [STATUSES.DRAFT, STATUSES.REVISION_REQUESTED, STATUSES.SUBMITTED].includes(document.status);
  if (!editable) {
    throw new DocumentEditError(`Document cannot be edited while in "${document.status}" status.`, 409);
  }

  assertCollaborator(document, user);

  if (pageIndex < 0 || pageIndex >= document.pages.length) {
    throw new DocumentEditError('Page not found.', 404);
  }

  document.pages[pageIndex].content = content ?? document.pages[pageIndex].content;
  document.content = document.pages[0].content; // keep legacy field mirroring page 1
  document.currentVersion += 1;
  document.markModified('pages');
  await document.save();

  await DocumentVersion.create({
    document: document._id,
    versionNumber: document.currentVersion,
    content: document.pages[pageIndex].content,
    pageIndex,
    pageTitle: document.pages[pageIndex].title,
    editedBy: user._id,
    statusAtSave: document.status,
  });

  await logAction(
    document._id,
    user._id,
    'edited',
    `Saved v${document.currentVersion} of "${document.pages[pageIndex].title}".`
  );

  return document;
}

async function addPage({ documentId, user, title }) {
  const document = await Document.findById(documentId);
  if (!document) throw new DocumentEditError('Document not found.', 404);
  await ensurePages(document);
  assertCollaborator(document, user);

  const pageTitle = (title || `Page ${document.pages.length + 1}`).trim();
  document.pages.push({ title: pageTitle, content: '' });
  document.markModified('pages');
  await document.save();

  await logAction(document._id, user._id, 'edited', `Added page "${pageTitle}".`);
  return document;
}

async function updateSettings({ documentId, user, settings }) {
  const document = await Document.findById(documentId);
  if (!document) throw new DocumentEditError('Document not found.', 404);
  assertCollaborator(document, user);

  const allowed = ['fontStyle', 'fontSize', 'pageWidth'];
  for (const key of allowed) {
    if (settings[key] !== undefined) document.settings[key] = settings[key];
  }
  await document.save();
  return document;
}

module.exports = { persistEdit, addPage, updateSettings, ensurePages, DocumentEditError };
