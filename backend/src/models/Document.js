const mongoose = require('mongoose');
const { STATUSES } = require('../config/workflow');

// Matches Chapter 3.6 "Document Repository: File names, upload timestamps, and current version status."
const pageSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, default: '' },
  },
  { _id: false }
);

const documentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    content: { type: String, default: '' }, // legacy field; pages[] is the source of truth
    pages: { type: [pageSchema], default: [] },
    settings: {
      fontStyle: { type: String, enum: ['system', 'serif', 'mono'], default: 'system' },
      fontSize: { type: String, enum: ['small', 'default', 'large'], default: 'default' },
      pageWidth: { type: String, enum: ['default', 'full'], default: 'default' },
    },
    status: { type: String, enum: Object.values(STATUSES), default: STATUSES.DRAFT },
    currentVersion: { type: Number, default: 1 },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    collaborators: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    originalFileName: { type: String, default: null },
    lock: {
      lockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      lockedAt: { type: Date, default: null },
    },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

documentSchema.index({ status: 1, department: 1 });

module.exports = mongoose.model('Document', documentSchema);
