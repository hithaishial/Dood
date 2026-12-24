import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getSessionRoleFromCookieStore } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const role = getSessionRoleFromCookieStore(cookies());
  if (role === 'admin') redirect('/admin');
  if (role === 'owner') redirect('/owner');
  redirect('/customer');
}
