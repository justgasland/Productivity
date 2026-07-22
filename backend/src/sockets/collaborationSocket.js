const { verifyToken } = require('../utils/token');
const User = require('../models/User');
const Document = require('../models/Document');
const { persistEdit, DocumentEditError } = require('../services/documentService');

// Simplified real-time collaboration model (per project scope decision):
// - Everyone viewing a document's room sees live content broadcasts.
// - Only ONE user may hold the "edit lock" at a time (acquired on focus,
//   released on blur/disconnect/timeout) — this avoids building full
//   operational-transform/CRDT merge logic while still delivering genuine
//   real-time collaboration and preventing the "data conflicts" the
//   Activity Diagram (Chapter 3.3) calls out.
// - Saving persists a new DocumentVersion and broadcasts the saved state.

const LOCK_TIMEOUT_MS = 2 * 60 * 1000; // auto-release a stale lock after 2 minutes of inactivity

function documentRoom(documentId) {
  return `document:${documentId}`;
}

function initCollaborationSocket(io) {
  // Authenticate every socket connection using the same JWT as the REST API.
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) return next(new Error('Authentication token missing.'));
      const payload = verifyToken(token);
      const user = await User.findById(payload.sub);
      if (!user || !user.isActive) return next(new Error('User not found or inactive.'));
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid or expired token.'));
    }
  });

  io.on('connection', (socket) => {
    const { user } = socket;

    // Personal room used for targeted notification delivery (see utils/notify.js).
    socket.join(`user:${user._id.toString()}`);

    socket.on('document:join', async ({ documentId }, ack) => {
      try {
        const document = await Document.findById(documentId);
        if (!document) return ack?.({ ok: false, message: 'Document not found.' });

        socket.join(documentRoom(documentId));
        socket.to(documentRoom(documentId)).emit('presence:joined', {
          userId: user._id,
          fullName: user.fullName,
        });

        const lockedBy = document.lock?.lockedBy ? document.lock.lockedBy.toString() : null;
        const lockStillValid =
          lockedBy && document.lock.lockedAt && Date.now() - document.lock.lockedAt.getTime() < LOCK_TIMEOUT_MS;

        ack?.({
          ok: true,
          document: {
            id: document._id,
            pages: document.pages,
            status: document.status,
            currentVersion: document.currentVersion,
          },
          lockedBy: lockStillValid ? lockedBy : null,
        });
      } catch (err) {
        ack?.({ ok: false, message: err.message });
      }
    });

    socket.on('document:leave', ({ documentId }) => {
      socket.leave(documentRoom(documentId));
      socket.to(documentRoom(documentId)).emit('presence:left', { userId: user._id });
    });

    // Acquire the single edit lock for a document.
    socket.on('lock:acquire', async ({ documentId }, ack) => {
      try {
        const document = await Document.findById(documentId);
        if (!document) return ack?.({ ok: false, message: 'Document not found.' });

        const lockedBy = document.lock?.lockedBy ? document.lock.lockedBy.toString() : null;
        const lockStillValid =
          lockedBy && document.lock.lockedAt && Date.now() - document.lock.lockedAt.getTime() < LOCK_TIMEOUT_MS;

        if (lockStillValid && lockedBy !== user._id.toString()) {
          return ack?.({ ok: false, message: 'Another collaborator currently holds the edit lock.', lockedBy });
        }

        document.lock = { lockedBy: user._id, lockedAt: new Date() };
        await document.save();

        io.to(documentRoom(documentId)).emit('lock:changed', { lockedBy: user._id.toString() });
        ack?.({ ok: true, lockedBy: user._id.toString() });
      } catch (err) {
        ack?.({ ok: false, message: err.message });
      }
    });

    socket.on('lock:release', async ({ documentId }) => {
      const document = await Document.findById(documentId);
      if (!document) return;
      const lockedBy = document.lock?.lockedBy ? document.lock.lockedBy.toString() : null;
      if (lockedBy === user._id.toString()) {
        document.lock = { lockedBy: null, lockedAt: null };
        await document.save();
        io.to(documentRoom(documentId)).emit('lock:changed', { lockedBy: null });
      }
    });

    // Live content broadcast while the lock holder types (not yet persisted).
    socket.on('content:change', ({ documentId, pageIndex = 0, content }) => {
      socket.to(documentRoom(documentId)).emit('content:changed', {
        pageIndex,
        content,
        byUserId: user._id,
      });
    });

    // Persist the edit as a new DocumentVersion and broadcast the saved state.
    socket.on('content:save', async ({ documentId, pageIndex = 0, content }, ack) => {
      try {
        const document = await persistEdit({ documentId, user, content, pageIndex });
        io.to(documentRoom(documentId)).emit('content:saved', {
          pageIndex,
          content: document.pages[pageIndex].content,
          currentVersion: document.currentVersion,
          byUserId: user._id,
        });
        ack?.({ ok: true, currentVersion: document.currentVersion });
      } catch (err) {
        const status = err instanceof DocumentEditError ? err.status : 500;
        ack?.({ ok: false, status, message: err.message });
      }
    });

    socket.on('disconnect', async () => {
      // Best-effort: release any lock this socket's user held, since we don't
      // track per-socket document membership beyond Socket.io's own rooms.
      try {
        const lockedDocs = await Document.find({ 'lock.lockedBy': user._id });
        await Promise.all(
          lockedDocs.map(async (doc) => {
            doc.lock = { lockedBy: null, lockedAt: null };
            await doc.save();
            io.to(documentRoom(doc._id)).emit('lock:changed', { lockedBy: null });
          })
        );
      } catch (err) {
        console.error('[socket] error releasing locks on disconnect:', err.message);
      }
    });
  });
}

module.exports = initCollaborationSocket;
