const mongoose = require('mongoose');

// Matches Chapter 3.6 "Collaboration Logs: Records of edits made by users and
// administrative approval stamps."
const collaborationLogSchema = new mongoose.Schema(
  {
    document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: {
      type: String,
      required: true,
      enum: [
        'created',
        'edited',
        'submitted',
        'review_started',
        'annotated',
        'revision_requested',
        'approved',
        'rejected',
        'archived',
      ],
    },
    details: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CollaborationLog', collaborationLogSchema);
