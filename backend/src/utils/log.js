const CollaborationLog = require('../models/CollaborationLog');

async function logAction(document, user, action, details = '') {
  return CollaborationLog.create({ document, user, action, details });
}

module.exports = { logAction };
