import { AdminDashboardView } from '@/features/admin';
import { PageHeader } from '@/shared/components/PageHeader';

export default function AdminDashboardPage() {
  return (
    <>
      <PageHeader title="Admin dashboard" subtitle="Users and activity across the app" />
      <AdminDashboardView />
    </>
  );
}
