import { AuditLogView } from '@/features/admin';
import { PageHeader } from '@/shared/components/PageHeader';

export default function AdminAuditLogPage() {
  return (
    <>
      <PageHeader title="Audit log" subtitle="Role changes, disabled accounts and deletions by admins" />
      <AuditLogView />
    </>
  );
}
