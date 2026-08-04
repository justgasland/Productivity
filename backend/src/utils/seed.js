// Seeds a small demo dataset: one admin, one department head, two employees,
// and a document in each key workflow state — enough to demo/screenshot the
// full Activity Diagram (Chapter 3.3) end to end.
const path = require('path');
const fs = require('fs');

const envPath = path.resolve(__dirname, '../../.env');
if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
} else {
  require('dotenv').config();
}
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
const Document = require('../models/Document');
const DocumentVersion = require('../models/DocumentVersion');
const CollaborationLog = require('../models/CollaborationLog');
const Notification = require('../models/Notification');
const { ROLES } = require('../config/roles');
const { STATUSES } = require('../config/workflow');

const DEMO_PASSWORD = 'Password123!';

async function upsertUser({ fullName, email, role, department }) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  return User.findOneAndUpdate(
    { email },
    { fullName, email, role, department, passwordHash, isActive: true },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

async function run() {
  await connectDB();

  console.log('[seed] Clearing existing demo collections…');
  await Promise.all([
    Document.deleteMany({}),
    DocumentVersion.deleteMany({}),
    CollaborationLog.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const admin = await upsertUser({
    fullName: 'Ada Okoro',
    email: 'admin@intranet.local',
    role: ROLES.ADMIN,
    department: 'IT',
  });

  const deptHead = await upsertUser({
    fullName: 'Tunde Bakare',
    email: 'head.finance@intranet.local',
    role: ROLES.DEPARTMENT_HEAD,
    department: 'Finance',
  });

  const employee1 = await upsertUser({
    fullName: 'Chiamaka Eze',
    email: 'chiamaka@intranet.local',
    role: ROLES.EMPLOYEE,
    department: 'Finance',
  });

  const employee2 = await upsertUser({
    fullName: 'Segun Adeyemi',
    email: 'segun@intranet.local',
    role: ROLES.EMPLOYEE,
    department: 'Finance',
  });

  console.log('[seed] Users ready:', [admin, deptHead, employee1, employee2].map((u) => u.email).join(', '));

  async function seedDocument({ title, owner, status, reviewer, content }) {
    const doc = await Document.create({
      title,
      department: owner.department,
      content,
      pages: [{ title: 'Page 1', content }],
      status,
      currentVersion: 1,
      owner: owner._id,
      reviewer: reviewer ? reviewer._id : null,
      collaborators: [owner._id],
      isArchived: status === STATUSES.ARCHIVED,
    });
    await DocumentVersion.create({
      document: doc._id,
      versionNumber: 1,
      content,
      editedBy: owner._id,
      statusAtSave: status,
    });
    await CollaborationLog.create({ document: doc._id, user: owner._id, action: 'created', details: 'Seeded document.' });
    return doc;
  }

  await seedDocument({
    title: 'Q3 Expense Policy Draft',
    owner: employee1,
    status: STATUSES.DRAFT,
    content: 'Draft: proposed changes to the Q3 travel & expense policy...',
  });

  await seedDocument({
    title: 'Vendor Onboarding Checklist',
    owner: employee2,
    status: STATUSES.SUBMITTED,
    content: 'Checklist for onboarding new finance vendors, submitted for review.',
  });

  await seedDocument({
    title: 'Annual Budget Report FY25',
    owner: employee1,
    status: STATUSES.IN_REVIEW,
    reviewer: deptHead,
    content: 'FY25 annual budget summary, currently under departmental review.',
  });

  await seedDocument({
    title: 'Petty Cash Reconciliation SOP',
    owner: employee2,
    status: STATUSES.APPROVED,
    reviewer: deptHead,
    content: 'Approved standard operating procedure for petty cash reconciliation.',
  });

  await seedDocument({
    title: 'FY24 Audit Summary',
    owner: employee1,
    status: STATUSES.ARCHIVED,
    reviewer: deptHead,
    content: 'Archived FY24 audit summary, synchronized across the intranet.',
  });

  console.log('[seed] Demo documents created across every workflow state.');
  console.log('[seed] All demo accounts use password:', DEMO_PASSWORD);
  console.log('[seed] Done.');
  process.exit(0);
}

run().catch((err) => {
  console.error('[seed] Failed:', err);
  process.exit(1);
});
