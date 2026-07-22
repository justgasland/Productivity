// Workflow states + transitions matching Chapter 3.3 (Activity Diagram) and Chapter 3.7 (Steps Involved).
const STATUSES = Object.freeze({
  DRAFT: 'draft',
  SUBMITTED: 'submitted',            // Collaborative Submission
  IN_REVIEW: 'in_review',            // Review Phase
  REVISION_REQUESTED: 'revision_requested', // Feedback Loop
  APPROVED: 'approved',              // Authorization
  ARCHIVED: 'archived',              // Synchronization / Archiving
  REJECTED: 'rejected',
});

// Legal transitions: { from: [allowed to] }
const TRANSITIONS = Object.freeze({
  [STATUSES.DRAFT]: [STATUSES.SUBMITTED],
  [STATUSES.SUBMITTED]: [STATUSES.IN_REVIEW],
  [STATUSES.IN_REVIEW]: [STATUSES.REVISION_REQUESTED, STATUSES.APPROVED, STATUSES.REJECTED],
  [STATUSES.REVISION_REQUESTED]: [STATUSES.SUBMITTED, STATUSES.DRAFT],
  [STATUSES.APPROVED]: [STATUSES.ARCHIVED],
  [STATUSES.ARCHIVED]: [],
  [STATUSES.REJECTED]: [STATUSES.DRAFT],
});

function canTransition(from, to) {
  return Array.isArray(TRANSITIONS[from]) && TRANSITIONS[from].includes(to);
}

module.exports = { STATUSES, TRANSITIONS, canTransition };
