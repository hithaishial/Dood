import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import OwnerApp from '@/components/owner/OwnerApp';
import { getAuthenticatedRole } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Dood Owner Dashboard'
};

export default function OwnerPage() {
  const role = getAuthenticatedRole({ headers: headers() });
  if (role === 'admin') redirect('/admin');
  if (role === 'customer') redirect('/customer');
  return <OwnerApp />;
}
