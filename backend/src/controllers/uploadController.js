const fs = require('fs');
const Document = require('../models/Document');
const DocumentVersion = require('../models/DocumentVersion');
const { STATUSES } = require('../config/workflow');
const { logAction } = require('../utils/log');

// Chapter 3.4 "Document Initiation: ... uploads an existing file into the
// centralized document repository." Plain-text files are ingested as editable
// content; other file types are stored with their content left blank and the
// original filename retained for reference/download.
async function uploadDocument(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded.' });
  }

  const isTextLike = /\.(txt|md|csv|json)$/i.test(req.file.originalname);
  let content = '';
  if (isTextLike) {
    content = fs.readFileSync(req.file.path, 'utf-8');
  }

  const document = await Document.create({
    title: req.body.title || req.file.originalname,
    department: req.user.department,
    content,
    pages: [{ title: 'Page 1', content }],
    owner: req.user._id,
    collaborators: [req.user._id],
    originalFileName: req.file.originalname,
  });

  await DocumentVersion.create({
    document: document._id,
    versionNumber: 1,
    content,
    editedBy: req.user._id,
    statusAtSave: STATUSES.DRAFT,
  });

  await logAction(document._id, req.user._id, 'created', `Uploaded from file "${req.file.originalname}".`);

  return res.status(201).json({ document });
}

module.exports = { uploadDocument };
