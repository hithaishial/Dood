import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import CustomerApp from '@/components/customer/CustomerApp';
import { getAuthenticatedRole } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export default function CustomerPage() {
  const role = getAuthenticatedRole({ headers: headers() });
  if (role === 'admin') redirect('/admin');
  if (role === 'owner') redirect('/owner');
  return <CustomerApp />;
}
