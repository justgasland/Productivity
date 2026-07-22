const mongoose = require('mongoose');

// Version history for a Document, supporting Chapter 3.2's "version control" and
// Chapter 3.3's "system maintains version control to prevent data conflicts."
const documentVersionSchema = new mongoose.Schema(
  {
    document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true, index: true },
    versionNumber: { type: Number, required: true },
    content: { type: String, default: '' },
    pageIndex: { type: Number, default: 0 },
    pageTitle: { type: String, default: 'Page 1' },
    editedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    statusAtSave: { type: String, required: true },
    note: { type: String, default: '' }, // e.g. reviewer annotation on revision request
  },
  { timestamps: true }
);

documentVersionSchema.index({ document: 1, versionNumber: -1 });

module.exports = mongoose.model('DocumentVersion', documentVersionSchema);
