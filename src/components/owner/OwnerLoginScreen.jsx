'use client';

import { useState } from 'react';
import { Lock } from 'lucide-react';
import DoodLogo from '@/components/DoodLogo';
import { useApp } from '@/context/AppContext';
import { apiRequest } from '@/lib/client/api';

export default function OwnerLoginScreen() {
  const { setOwnerAuthenticated, showToast, loadState } = useApp();
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      await apiRequest('/api/owner-auth', {
        method: 'POST',
        body: JSON.stringify({ passcode })
      });
      setOwnerAuthenticated(true);
      setPasscode('');
      showToast('Signed in to Owner Dashboard.', 'success');
      await loadState(true);
    } catch (err) {
      setError(err.message || 'Incorrect owner passcode.');
    } finally {
      setBusy(false);
    }
  };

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
          <p className="text-xs text-slate-500">Enter your canteen owner passcode to manage orders and menu.</p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="owner-passcode-input" className="block text-xs font-bold text-slate-700 mb-1">
              Owner passcode
            </label>
            <input
              id="owner-passcode-input"
              type="password"
              required
              autoComplete="current-password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter passcode"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm focus:outline-none focus:border-red-500"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[44px] py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-extrabold text-sm flex items-center justify-center gap-1.5"
          >
            <Lock className="w-4 h-4" />
            <span>{busy ? 'Signing in...' : 'Sign in to Owner Dashboard'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
