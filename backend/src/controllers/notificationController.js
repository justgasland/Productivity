const Notification = require('../models/Notification');

async function listMine(req, res) {
  const notifications = await Notification.find({ recipient: req.user._id })
    .sort({ createdAt: -1 })
    .limit(100);
  return res.json({ notifications });
}

async function markRead(req, res) {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { read: true },
    { new: true }
  );
  if (!notification) {
    return res.status(404).json({ message: 'Notification not found.' });
  }
  return res.json({ notification });
}

async function markAllRead(req, res) {
  await Notification.updateMany({ recipient: req.user._id, read: false }, { read: true });
  return res.json({ message: 'All notifications marked as read.' });
}

module.exports = { listMine, markRead, markAllRead };
