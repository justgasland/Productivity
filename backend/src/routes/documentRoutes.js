const express = require('express');
const { requireAuth } = require('../middleware/auth');
const ctrl = require('../controllers/documentController');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

router.use(requireAuth);

router.post('/', asyncHandler(ctrl.createDocument));
router.get('/', asyncHandler(ctrl.listDocuments));
router.get('/:id', asyncHandler(ctrl.getDocument));
router.get('/:id/versions', asyncHandler(ctrl.getVersions));
router.get('/:id/activity', asyncHandler(ctrl.getActivity));
router.put('/:id/content', asyncHandler(ctrl.saveContent));
router.post('/:id/pages', asyncHandler(ctrl.addPageHandler));
router.patch('/:id/settings', asyncHandler(ctrl.updateSettingsHandler));
router.post('/:id/collaborators', asyncHandler(ctrl.addCollaborator));

router.post('/:id/submit', asyncHandler(ctrl.submit));
router.post('/:id/start-review', asyncHandler(ctrl.startReview));
router.post('/:id/request-revision', asyncHandler(ctrl.requestRevision));
router.post('/:id/approve', asyncHandler(ctrl.approve));
router.post('/:id/reject', asyncHandler(ctrl.reject));
router.post('/:id/archive', asyncHandler(ctrl.archive));

module.exports = router;
