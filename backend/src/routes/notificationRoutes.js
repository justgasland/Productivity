const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { listMine, markRead, markAllRead } = require('../controllers/notificationController');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

router.use(requireAuth);

router.get('/', asyncHandler(listMine));
router.patch('/:id/read', asyncHandler(markRead));
router.patch('/read-all', asyncHandler(markAllRead));

module.exports = router;
