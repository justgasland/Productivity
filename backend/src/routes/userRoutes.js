const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const { ROLES } = require('../config/roles');
const { listUsers, listDepartmentMembers, updateRole, setActive } = require('../controllers/userController');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

// Any authenticated user can list their own department's members (collaborator picker).
router.get('/department', requireAuth, asyncHandler(listDepartmentMembers));

// Everything below is admin-only.
router.use(requireAuth, requireRole(ROLES.ADMIN));

router.get('/', asyncHandler(listUsers));
router.patch('/:id/role', asyncHandler(updateRole));
router.patch('/:id/active', asyncHandler(setActive));

module.exports = router;
