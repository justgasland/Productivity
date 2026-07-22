import {
  PencilSimpleLine,
  PaperPlaneTilt,
  Eye,
  ArrowCounterClockwise,
  CheckCircle,
  Archive,
  XCircle,
} from '@phosphor-icons/react';

export const STATUS_LABELS = {
  draft: 'Draft',
  submitted: 'Submitted',
  in_review: 'In Review',
  revision_requested: 'Revision Requested',
  approved: 'Approved',
  archived: 'Archived',
  rejected: 'Rejected',
};

export const STATUS_ICONS = {
  draft: PencilSimpleLine,
  submitted: PaperPlaneTilt,
  in_review: Eye,
  revision_requested: ArrowCounterClockwise,
  approved: CheckCircle,
  archived: Archive,
  rejected: XCircle,
};

export const STATUS_TONES = {
  draft: { bg: '#f3f4f6', fg: '#646a73' },
  submitted: { bg: 'var(--warning-soft)', fg: 'var(--warning)' },
  in_review: { bg: 'var(--info-soft)', fg: 'var(--info)' },
  revision_requested: { bg: 'var(--danger-soft)', fg: 'var(--danger)' },
  approved: { bg: 'var(--success-soft)', fg: 'var(--success)' },
  archived: { bg: '#f0f1f3', fg: '#71767f' },
  rejected: { bg: 'var(--danger-soft)', fg: 'var(--danger)' },
};
