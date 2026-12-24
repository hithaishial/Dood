import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSessionRoleFromCookieStore } from '@/lib/server/auth';
import OwnerApp from '@/components/owner/OwnerApp';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Dood Owner Dashboard'
};

export default function OwnerPage() {
  const role = getSessionRoleFromCookieStore(cookies());
  if (role === 'customer') redirect('/customer');
  if (role === 'admin') redirect('/admin');
  return <OwnerApp />;
}
