import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAuthenticatedRole } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const role = getAuthenticatedRole({ headers: headers() });
  if (role === 'admin') redirect('/admin');
  if (role === 'owner') redirect('/owner');
  redirect('/customer');
}
