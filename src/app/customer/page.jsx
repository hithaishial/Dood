import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSessionRoleFromCookieStore } from '@/lib/server/auth';
import CustomerApp from '@/components/customer/CustomerApp';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Dood — Order Food'
};

export default function CustomerPage() {
  const role = getSessionRoleFromCookieStore(cookies());
  if (role === 'owner') redirect('/owner');
  if (role === 'admin') redirect('/admin');
  return <CustomerApp />;
}
