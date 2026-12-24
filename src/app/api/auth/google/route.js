import { NextResponse } from 'next/server';
import {
  buildGoogleOAuthStart,
  isGoogleAuthConfigured,
  sanitizeReturnErrorPath
} from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  // Used ONLY to send the user back to the screen they started from if OAuth errors out.
  // Never used to decide roles or grant dashboard access.
  const sourceParam = searchParams.get('from');
  const errorPath = sanitizeReturnErrorPath(
    sourceParam === 'owner' ? '/owner' : sourceParam === 'admin' ? '/admin' : '/customer'
  );

  if (!isGoogleAuthConfigured()) {
    const fallbackUrl = new URL(errorPath, request.url);
    fallbackUrl.searchParams.set('auth_error', 'config');
    return NextResponse.redirect(fallbackUrl);
  }

  try {
    const { authorizeUrl, pkceCookie } = buildGoogleOAuthStart(request, errorPath);
    const res = NextResponse.redirect(authorizeUrl);
    res.headers.set('Cache-Control', 'no-store');
    res.headers.append('Set-Cookie', pkceCookie);
    return res;
  } catch {
    const fallbackUrl = new URL(errorPath, request.url);
    fallbackUrl.searchParams.set('auth_error', 'start_failed');
    return NextResponse.redirect(fallbackUrl);
  }
}
