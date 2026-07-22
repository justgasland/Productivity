const Notification = require('../models/Notification');

// Creates a persisted notification and, if the Socket.io server is available
// (attached to app via app.set('io', io)), pushes it live to the recipient's
// personal room ("user:<id>"). This realizes Chapter 3.7's
// "Status Notification ... notified in real-time."
async function notify(io, { recipient, document = null, message, type = 'system' }) {
  const doc = await Notification.create({ recipient, document, message, type });
  if (io) {
    io.to(`user:${recipient.toString()}`).emit('notification:new', {
      id: doc._id,
      document,
      message,
      type,
      read: false,
      createdAt: doc.createdAt,
    });
  }
  return doc;
}

module.exports = { notify };
