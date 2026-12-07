import { useQuery } from '@/shared/hooks/useQuery';
import { adminService } from '../services/adminService';

/** A page of the admin audit log, newest first. */
export function useAuditLog(page: number, pageSize: number) {
  return useQuery(JSON.stringify(['admin-audit', page, pageSize]), (signal) =>
    adminService.listAuditLog({ page, pageSize }, signal),
  );
}
