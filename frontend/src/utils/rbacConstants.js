// Mirrors backend/utils/constants.js (roles, permissions, user statuses).
// Frontend never enforces authorization on its own — this is purely for
// rendering labels, dropdown options, and UI-only convenience checks.

export const ROLES = Object.freeze({
  SUPER_ADMIN: 'Super Admin',
  ORG_ADMIN: 'Organization Admin',
  INVESTIGATOR: 'Investigator',
  EVIDENCE_CUSTODIAN: 'Evidence Custodian',
  AUDITOR: 'Auditor',
  VIEWER: 'Viewer',
});

export const ALL_ROLES = Object.values(ROLES);

export const PERMISSIONS = Object.freeze({
  CASE_CREATE: 'CASE_CREATE',
  CASE_VIEW: 'CASE_VIEW',
  CASE_EDIT: 'CASE_EDIT',
  CASE_DELETE: 'CASE_DELETE',
  EVIDENCE_UPLOAD: 'EVIDENCE_UPLOAD',
  EVIDENCE_VIEW: 'EVIDENCE_VIEW',
  EVIDENCE_DOWNLOAD: 'EVIDENCE_DOWNLOAD',
  EVIDENCE_TRANSFER: 'EVIDENCE_TRANSFER',
  EVIDENCE_VERIFY: 'EVIDENCE_VERIFY',
  AUDIT_VIEW: 'AUDIT_VIEW',
  REPORT_CREATE: 'REPORT_CREATE',
  REPORT_VIEW: 'REPORT_VIEW',
  REPORT_EXPORT: 'REPORT_EXPORT',
  USER_CREATE: 'USER_CREATE',
  USER_EDIT: 'USER_EDIT',
  USER_DELETE: 'USER_DELETE',
  ROLE_MANAGE: 'ROLE_MANAGE',
});

export const ALL_PERMISSIONS = Object.values(PERMISSIONS);

// Grouped purely for a more readable permission matrix / checkbox UI.
export const PERMISSION_GROUPS = [
  { label: 'Case Management', permissions: [PERMISSIONS.CASE_CREATE, PERMISSIONS.CASE_VIEW, PERMISSIONS.CASE_EDIT, PERMISSIONS.CASE_DELETE] },
  {
    label: 'Evidence',
    permissions: [
      PERMISSIONS.EVIDENCE_UPLOAD,
      PERMISSIONS.EVIDENCE_VIEW,
      PERMISSIONS.EVIDENCE_DOWNLOAD,
      PERMISSIONS.EVIDENCE_TRANSFER,
      PERMISSIONS.EVIDENCE_VERIFY,
    ],
  },
  { label: 'Audit', permissions: [PERMISSIONS.AUDIT_VIEW] },
  { label: 'Reports', permissions: [PERMISSIONS.REPORT_CREATE, PERMISSIONS.REPORT_VIEW, PERMISSIONS.REPORT_EXPORT] },
  {
    label: 'Administration',
    permissions: [PERMISSIONS.USER_CREATE, PERMISSIONS.USER_EDIT, PERMISSIONS.USER_DELETE, PERMISSIONS.ROLE_MANAGE],
  },
];

export const USER_STATUS = Object.freeze({
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  SUSPENDED: 'Suspended',
});

export const ALL_USER_STATUSES = Object.values(USER_STATUS);

export const STATUS_BADGE_CLASSES = {
  [USER_STATUS.ACTIVE]: 'border-success-500/40 bg-success-500/10 text-success-400',
  [USER_STATUS.INACTIVE]: 'border-surface-500/40 bg-surface-500/10 text-text-muted',
  [USER_STATUS.SUSPENDED]: 'border-danger-500/40 bg-danger-500/10 text-danger-400',
};

export const CASE_STATUS = Object.freeze({
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  PENDING_REVIEW: 'Pending Review',
  CLOSED: 'Closed',
});

export const ALL_CASE_STATUSES = Object.values(CASE_STATUS);

export const CASE_PRIORITY = Object.freeze({
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
});

export const ALL_CASE_PRIORITIES = Object.values(CASE_PRIORITY);

export const CASE_STATUS_BADGE_CLASSES = {
  [CASE_STATUS.OPEN]: 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300',
  [CASE_STATUS.IN_PROGRESS]: 'border-accent-400/40 bg-accent-400/10 text-accent-300',
  [CASE_STATUS.PENDING_REVIEW]: 'border-warning-500/40 bg-warning-500/10 text-warning-400',
  [CASE_STATUS.CLOSED]: 'border-surface-500/40 bg-surface-500/10 text-text-muted',
};

export const CASE_PRIORITY_BADGE_CLASSES = {
  [CASE_PRIORITY.LOW]: 'border-surface-border bg-surface-700/50 text-text-secondary',
  [CASE_PRIORITY.MEDIUM]: 'border-accent-400/40 bg-accent-400/10 text-accent-300',
  [CASE_PRIORITY.HIGH]: 'border-warning-500/40 bg-warning-500/10 text-warning-400',
  [CASE_PRIORITY.CRITICAL]: 'border-danger-500/40 bg-danger-500/10 text-danger-400',
};

export const EVIDENCE_STATUS = Object.freeze({
  ACTIVE: 'Active',
  ARCHIVED: 'Archived',
  RESTRICTED: 'Restricted',
  QUARANTINED: 'Quarantined',
});

export const ALL_EVIDENCE_STATUSES = Object.values(EVIDENCE_STATUS);

export const EVIDENCE_TYPE = Object.freeze({
  IMAGE: 'Image',
  VIDEO: 'Video',
  AUDIO: 'Audio',
  PDF: 'PDF',
  DOCUMENT: 'Document',
  ARCHIVE: 'Archive',
  LOG: 'Log',
  TEXT: 'Text',
  DISK_IMAGE: 'Disk Image',
  OTHER: 'Other',
});

export const ALL_EVIDENCE_TYPES = Object.values(EVIDENCE_TYPE);

export const EVIDENCE_STATUS_BADGE_CLASSES = {
  [EVIDENCE_STATUS.ACTIVE]: 'border-success-500/40 bg-success-500/10 text-success-400',
  [EVIDENCE_STATUS.ARCHIVED]: 'border-surface-500/40 bg-surface-500/10 text-text-muted',
  [EVIDENCE_STATUS.RESTRICTED]: 'border-warning-500/40 bg-warning-500/10 text-warning-400',
  [EVIDENCE_STATUS.QUARANTINED]: 'border-danger-500/40 bg-danger-500/10 text-danger-400',
};

export const VERIFICATION_STATUS = Object.freeze({
  VERIFIED: 'VERIFIED',
  FAILED: 'FAILED',
  ERROR: 'ERROR',
});

export const VERIFICATION_STATUS_BADGE_CLASSES = {
  [VERIFICATION_STATUS.VERIFIED]: 'border-success-500/40 bg-success-500/10 text-success-400',
  [VERIFICATION_STATUS.FAILED]: 'border-danger-500/40 bg-danger-500/10 text-danger-400',
  [VERIFICATION_STATUS.ERROR]: 'border-warning-500/40 bg-warning-500/10 text-warning-400',
};

export const CUSTODY_ACTION = Object.freeze({
  CREATED: 'CREATED',
  UPLOADED: 'UPLOADED',
  ASSIGNED: 'ASSIGNED',
  ACCESSED: 'ACCESSED',
  DOWNLOADED: 'DOWNLOADED',
  TRANSFERRED: 'TRANSFERRED',
  VERIFIED: 'VERIFIED',
  VERIFICATION_FAILED: 'VERIFICATION_FAILED',
  REPORTED: 'REPORTED',
  ARCHIVED: 'ARCHIVED',
});

export const CUSTODY_ACTION_LABELS = {
  [CUSTODY_ACTION.CREATED]: 'Created',
  [CUSTODY_ACTION.UPLOADED]: 'Uploaded',
  [CUSTODY_ACTION.ASSIGNED]: 'Assigned',
  [CUSTODY_ACTION.ACCESSED]: 'Accessed',
  [CUSTODY_ACTION.DOWNLOADED]: 'Downloaded',
  [CUSTODY_ACTION.TRANSFERRED]: 'Custody Transferred',
  [CUSTODY_ACTION.VERIFIED]: 'Integrity Verified',
  [CUSTODY_ACTION.VERIFICATION_FAILED]: 'Integrity Check Failed',
  [CUSTODY_ACTION.REPORTED]: 'Included in Report',
  [CUSTODY_ACTION.ARCHIVED]: 'Archived',
};

export const CUSTODY_ACTION_BADGE_CLASSES = {
  [CUSTODY_ACTION.CREATED]: 'border-surface-border bg-surface-700/50 text-text-secondary',
  [CUSTODY_ACTION.UPLOADED]: 'border-accent-400/40 bg-accent-400/10 text-accent-300',
  [CUSTODY_ACTION.ASSIGNED]: 'border-accent-400/40 bg-accent-400/10 text-accent-300',
  [CUSTODY_ACTION.ACCESSED]: 'border-surface-border bg-surface-700/50 text-text-secondary',
  [CUSTODY_ACTION.DOWNLOADED]: 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300',
  [CUSTODY_ACTION.TRANSFERRED]: 'border-warning-500/40 bg-warning-500/10 text-warning-400',
  [CUSTODY_ACTION.VERIFIED]: 'border-success-500/40 bg-success-500/10 text-success-400',
  [CUSTODY_ACTION.VERIFICATION_FAILED]: 'border-danger-500/40 bg-danger-500/10 text-danger-400',
  [CUSTODY_ACTION.REPORTED]: 'border-accent-400/40 bg-accent-400/10 text-accent-300',
  [CUSTODY_ACTION.ARCHIVED]: 'border-surface-border bg-surface-700/50 text-text-secondary',
};

export const AUDIT_ACTION = Object.freeze({
  LOGIN: 'LOGIN',
  LOGOUT: 'LOGOUT',
  FAILED_LOGIN: 'FAILED_LOGIN',
  CASE_CREATED: 'CASE_CREATED',
  CASE_UPDATED: 'CASE_UPDATED',
  CASE_DELETED: 'CASE_DELETED',
  EVIDENCE_UPLOADED: 'EVIDENCE_UPLOADED',
  EVIDENCE_VIEWED: 'EVIDENCE_VIEWED',
  EVIDENCE_DOWNLOADED: 'EVIDENCE_DOWNLOADED',
  EVIDENCE_TRANSFERRED: 'EVIDENCE_TRANSFERRED',
  EVIDENCE_VERIFIED: 'EVIDENCE_VERIFIED',
  EVIDENCE_VERIFICATION_FAILED: 'EVIDENCE_VERIFICATION_FAILED',
  USER_CREATED: 'USER_CREATED',
  USER_UPDATED: 'USER_UPDATED',
  PERMISSION_CHANGED: 'PERMISSION_CHANGED',
  REPORT_GENERATED: 'REPORT_GENERATED',
  SECURITY_EVENT: 'SECURITY_EVENT',
});

export const ALL_AUDIT_ACTIONS = Object.values(AUDIT_ACTION);

export const AUDIT_RESULT = Object.freeze({
  SUCCESS: 'SUCCESS',
  FAILURE: 'FAILURE',
});

export const AUDIT_RESULT_BADGE_CLASSES = {
  [AUDIT_RESULT.SUCCESS]: 'border-success-500/40 bg-success-500/10 text-success-400',
  [AUDIT_RESULT.FAILURE]: 'border-danger-500/40 bg-danger-500/10 text-danger-400',
};

export const SECURITY_EVENT_TYPE = Object.freeze({
  FAILED_LOGIN: 'FAILED_LOGIN',
  SUSPICIOUS_ACTIVITY: 'SUSPICIOUS_ACTIVITY',
  UNAUTHORIZED_ACCESS: 'UNAUTHORIZED_ACCESS',
  PERMISSION_CHANGE: 'PERMISSION_CHANGE',
  FAILED_VERIFICATION: 'FAILED_VERIFICATION',
  INTEGRITY_VIOLATION: 'INTEGRITY_VIOLATION',
  ABNORMAL_ACCESS: 'ABNORMAL_ACCESS',
});

export const ALL_SECURITY_EVENT_TYPES = Object.values(SECURITY_EVENT_TYPE);

export const SECURITY_EVENT_SEVERITY = Object.freeze({
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
});

export const ALL_SECURITY_EVENT_SEVERITIES = Object.values(SECURITY_EVENT_SEVERITY);

export const SECURITY_SEVERITY_BADGE_CLASSES = {
  [SECURITY_EVENT_SEVERITY.LOW]: 'border-surface-border bg-surface-700/50 text-text-secondary',
  [SECURITY_EVENT_SEVERITY.MEDIUM]: 'border-accent-400/40 bg-accent-400/10 text-accent-300',
  [SECURITY_EVENT_SEVERITY.HIGH]: 'border-warning-500/40 bg-warning-500/10 text-warning-400',
  [SECURITY_EVENT_SEVERITY.CRITICAL]: 'border-danger-500/40 bg-danger-500/10 text-danger-400',
};

// Hex equivalents of the classes above, for Recharts (which needs literal
// color values, not Tailwind utility classes).
export const SECURITY_SEVERITY_CHART_COLORS = {
  [SECURITY_EVENT_SEVERITY.LOW]: '#64748b',
  [SECURITY_EVENT_SEVERITY.MEDIUM]: '#3b82f6',
  [SECURITY_EVENT_SEVERITY.HIGH]: '#f59e0b',
  [SECURITY_EVENT_SEVERITY.CRITICAL]: '#ef4444',
};

export const REPORT_FORMAT = Object.freeze({
  PDF: 'PDF',
  CSV: 'CSV',
  JSON: 'JSON',
});

export const ALL_REPORT_FORMATS = Object.values(REPORT_FORMAT);

export const ROLE_BADGE_CLASSES = {
  [ROLES.SUPER_ADMIN]: 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300',
  [ROLES.ORG_ADMIN]: 'border-accent-400/40 bg-accent-400/10 text-accent-300',
  [ROLES.INVESTIGATOR]: 'border-success-500/40 bg-success-500/10 text-success-400',
  [ROLES.EVIDENCE_CUSTODIAN]: 'border-warning-500/40 bg-warning-500/10 text-warning-400',
  [ROLES.AUDITOR]: 'border-surface-500/40 bg-surface-500/10 text-text-secondary',
  [ROLES.VIEWER]: 'border-surface-border bg-surface-700/50 text-text-secondary',
};
