'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import DoodLogo from '@/components/DoodLogo';
import GoogleSignInButton from '@/components/GoogleSignInButton';

const AUTH_ERROR_MESSAGES = {
  config: 'Google sign-in is not configured on the server yet. Add Supabase Auth keys and try again.',
  start_failed: 'Could not start Google sign-in. Please try again.',
  cancelled: 'Google sign-in was cancelled. Tap below to try again.',
  session_expired: 'Your sign-in session expired. Please try again.',
  unverified_email: 'Please use a Google account with a verified email address.',
  oauth_failed: 'Google sign-in failed. Please try again.'
};

export default function OwnerLoginScreen() {
  const [error, setError] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get('auth_error');
    if (code && AUTH_ERROR_MESSAGES[code]) {
      setError(AUTH_ERROR_MESSAGES[code]);
      params.delete('auth_error');
      const next = params.toString() ? `${window.location.pathname}?${params.toString()}` : window.location.pathname;
      window.history.replaceState({}, '', next);
    }
  }, []);

  return (
    <div className="flex-1 bg-slate-50 text-slate-900 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-lg p-6 space-y-5">
        <div className="text-center space-y-2">
          <div className="inline-flex">
            <DoodLogo className="w-14 h-14 shadow-sm" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">
            D<span className="text-red-600">oo</span>d Owner
          </h1>
          <p className="text-xs text-slate-500">
            Sign in with the registered owner Google account to manage orders and menu.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <GoogleSignInButton from="owner" label="Sign in with Google" />

        <div className="pt-2 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-500 leading-relaxed">
          <ShieldCheck className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
          <span>
            Access is assigned by verified email on the server. Other Google accounts are redirected to the customer view.
          </span>
        </div>
      </div>
    </div>
  );
}
