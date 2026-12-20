import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import AdminDashboard from '@/components/admin/AdminDashboard';
import { getAuthenticatedRole } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Dood Admin Dashboard'
};

export default function AdminPage() {
  const role = getAuthenticatedRole({ headers: headers() });
  if (role === 'customer') redirect('/customer');
  if (role === 'owner') redirect('/owner');
  return <AdminDashboard />;
}
