const mongoose = require('mongoose');

// Supports Chapter 3.7 "Status Notification: The initiator is notified in real-time
// once the document is approved or flagged for revision" and Chapter 1's
// "internal messaging" scope item.
const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', default: null },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['submission', 'review', 'revision', 'approval', 'rejection', 'archive', 'system'],
      default: 'system',
    },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);
