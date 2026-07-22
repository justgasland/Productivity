# Productivity Suite — Corporate Intranet Workflow System

Implementation of the system described in Chapters 1–3: a productivity suite that
digitizes document creation, real-time collaborative editing, departmental review,
and approval/archival workflow for a corporate intranet.

**Stack (Chapter 3.5):** Node.js + Express + Socket.io · MongoDB (Mongoose) · React (Vite)

## What's implemented

- **RBAC authentication** (Chapter 1.2 objective 5) — JWT-based login/register, three
  roles: `employee` (Collaborator), `department_head` (Reviewer), `admin` (System
  Administrator), matching the Use-Case Diagram actors (Chapter 3.4).
- **Document lifecycle & version control** (objective 3) — every save creates a new
  `DocumentVersion`; full history is browsable per document.
- **Workflow engine** (Chapter 3.3 Activity Diagram) — enforced state machine:
  `draft → submitted → in_review → (revision_requested | approved | rejected) → archived`.
- **Real-time collaboration** — Socket.io-backed live presence, a single-writer edit
  lock (prevents the "data conflicts" the Activity Diagram calls out), live content
  broadcast to viewers, and instant save-to-version.
- **Notifications** — persisted + pushed live over sockets on every workflow
  transition (submission, review start, revision request, approval, rejection,
  archival), per Chapter 3.7 "Status Notification."
- **File upload** — ingest an existing file as a new document (Activity Diagram
  step 2, "or uploads an existing file").
- **Collaboration logs & admin console** — every action is logged (Chapter 3.6);
  admins manage user roles and account status.

## Project layout

```
productivity-suite/
├── backend/     Node/Express API + Socket.io + Mongoose models
└── frontend/    React (Vite) client
```

## Prerequisites

- Node.js 18+
- A running MongoDB instance (local `mongod`, or a free Atlas cluster)

## Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env    # edit MONGO_URI / JWT_SECRET if needed
npm run seed             # optional: creates demo users + sample documents
npm run dev               # starts on http://localhost:5000
```

Demo accounts created by `npm run seed` (password for all: `Password123!`):

| Role            | Email                        |
|-----------------|-------------------------------|
| Admin           | admin@intranet.local          |
| Department Head | head.finance@intranet.local   |
| Employee        | chiamaka@intranet.local       |
| Employee        | segun@intranet.local          |

### 2. Frontend

```bash
cd frontend
npm install
npm run dev    # starts on http://localhost:5173, proxies /api and /socket.io to :5000
```

Open http://localhost:5173, sign in with a seeded account (or register a new
employee), and walk through: create/upload a document → start editing (acquires
the live edit lock) → save a version → submit for review → (as the department
head) start review → approve/request revision/reject → archive.

## Notes on scope decisions

- **Real-time editing** uses a single-writer lock model rather than full
  operational-transform/CRDT merging (e.g. Yjs). This still delivers genuine
  real-time collaboration — live presence, live broadcast, instant save — while
  keeping the conflict-resolution logic tractable and defensible, and it directly
  satisfies the Activity Diagram's requirement that "the system maintains version
  control to prevent data conflicts."
- Uploaded non-text files (anything other than `.txt/.md/.csv/.json`) are stored
  with their original filename retained but empty editable content, since parsing
  arbitrary binary formats (e.g. `.docx`) into an editable text buffer was judged
  out of scope for this iteration.
