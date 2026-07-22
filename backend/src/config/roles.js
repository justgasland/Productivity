// Role definitions matching Chapter 3.4 (Use-Case Diagram actors) and Chapter 1.2 RBAC objective.
const ROLES = Object.freeze({
  EMPLOYEE: 'employee',           // Collaborator: upload, edit, submit for review
  DEPARTMENT_HEAD: 'department_head', // Reviewer: review, annotate, approve/reject
  ADMIN: 'admin',                 // System Administrator: manage users, permissions, repository
});

const ALL_ROLES = Object.values(ROLES);

module.exports = { ROLES, ALL_ROLES };
