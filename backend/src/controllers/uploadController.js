const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const Document = require('../models/Document');
const DocumentVersion = require('../models/DocumentVersion');
const { STATUSES } = require('../config/workflow');
const { logAction } = require('../utils/log');

// Chapter 3.4 "Document Initiation: ... uploads an existing file into the
// centralized document repository." Ingests plain-text, PDF, and DOCX files
// as editable content, falling back to an empty string on error or unsupported format.
async function uploadDocument(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded.' });
  }

  const ext = path.extname(req.file.originalname).toLowerCase();
  let content = '';

  try {
    if (ext === '.pdf') {
      const dataBuffer = fs.readFileSync(req.file.path);
      const pdfData = await pdfParse(dataBuffer);
      content = pdfData.text || '';
    } else if (ext === '.docx') {
      const docxData = await mammoth.extractRawText({ path: req.file.path });
      content = docxData.value || '';
    } else if (['.txt', '.md', '.csv', '.json'].includes(ext)) {
      content = fs.readFileSync(req.file.path, 'utf-8');
    }
  } catch (err) {
    console.error(`[upload] Error parsing file ${req.file.originalname}:`, err);
    // Fall back to empty content to prevent request crash
    content = '';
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

  // Clean up the uploaded temporary file from backend/uploads directory
  try {
    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
  } catch (unlinkErr) {
    console.error(`[upload] Failed to delete temp file ${req.file.path}:`, unlinkErr);
  }

  return res.status(201).json({ document });
}

module.exports = { uploadDocument };
