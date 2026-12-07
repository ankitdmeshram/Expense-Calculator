import type { AuditEntry } from '../types/admin.types';

/** Plain-language description of one admin action. */
export function describeAction({ action, details }: AuditEntry): string {
  switch (action) {
    case 'user.role_changed':
      return details?.to === 'admin' ? 'Made admin' : 'Removed admin role';
    case 'user.disabled':
      return 'Disabled account';
    case 'user.enabled':
      return 'Enabled account';
    case 'user.deleted':
      return 'Deleted account';
    default:
      return action;
  }
}
