const User = require('../models/User');
const { ALL_ROLES } = require('../config/roles');

// Chapter 3.4 "System Administrator: Manages user permissions ... and maintains
// the centralized database."
async function listUsers(req, res) {
  const users = await User.find().sort({ createdAt: -1 });
  return res.json({ users: users.map((u) => u.toSafeJSON()) });
}

// Members of the requester's own department — used by the collaborator picker.
async function listDepartmentMembers(req, res) {
  const users = await User.find({ department: req.user.department, isActive: true }).sort({ fullName: 1 });
  return res.json({ users: users.map((u) => u.toSafeJSON()) });
}

async function updateRole(req, res) {
  const { role } = req.body;
  if (!ALL_ROLES.includes(role)) {
    return res.status(400).json({ message: `Role must be one of: ${ALL_ROLES.join(', ')}` });
  }
  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }
  user.role = role;
  await user.save();
  return res.json({ user: user.toSafeJSON() });
}

async function setActive(req, res) {
  const { isActive } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }
  user.isActive = Boolean(isActive);
  await user.save();
  return res.json({ user: user.toSafeJSON() });
}

module.exports = { listUsers, listDepartmentMembers, updateRole, setActive };
