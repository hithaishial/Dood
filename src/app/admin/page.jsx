import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSessionRoleFromCookieStore } from '@/lib/server/auth';
import AdminDashboard from '@/components/admin/AdminDashboard';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Dood Admin Dashboard'
};

export default function AdminPage() {
  const role = getSessionRoleFromCookieStore(cookies());
  if (role === 'customer') redirect('/customer');
  if (role === 'owner') redirect('/owner');
  return <AdminDashboard />;
}
