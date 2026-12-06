import { UsersManager } from '@/features/admin';
import { PageHeader } from '@/shared/components/PageHeader';

export default function AdminUsersPage() {
  return (
    <>
      <PageHeader title="Users" subtitle="Manage accounts and admin access" />
      <UsersManager />
    </>
  );
}
