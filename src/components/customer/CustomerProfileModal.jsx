'use client';

import { useState } from 'react';
import { Download, Lock, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { apiRequest } from '@/lib/client/api';

export default function CustomerProfileModal({ onClose, forceComplete = false }) {
  const { customer, setCustomer, customerSignOut, showToast, isInstalled, handleInstallApp } = useApp();
  const [name, setName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!customer) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest('/api/customer/auth', {
        method: 'PATCH',
        body: JSON.stringify({ name: name.trim(), phone: phone.trim() })
      });
      setCustomer(res.customer);
      showToast(forceComplete ? 'Profile completed!' : 'Profile updated.', 'success');
      if (onClose) onClose();
    } catch (err) {
      setError(err.message || 'Could not update profile.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              {forceComplete ? 'Complete your profile' : 'Your Profile'}
            </h2>
            {forceComplete && (
              <p className="text-xs text-slate-500 mt-0.5">
                Add your name and contact number before placing your first order.
              </p>
            )}
          </div>
          {!forceComplete && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile"
              className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-500 flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Verified Google Email
            </label>
            <div className="w-full px-3 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-sm text-slate-600 flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{customer.email || 'Not available'}</span>
            </div>
          </div>

          <div>
            <label htmlFor="profile-name-input" className="block text-xs font-bold text-slate-600 mb-1">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              id="profile-name-input"
              type="text"
              required
              autoComplete="name"
              placeholder="e.g., Priya Nair"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-200 focus:border-red-500"
            />
          </div>

          <div>
            <label htmlFor="profile-phone-input" className="block text-xs font-bold text-slate-600 mb-1">
              Contact Phone Number <span className="text-red-500">*</span>
            </label>
            <input
              id="profile-phone-input"
              type="tel"
              required
              inputMode="tel"
              autoComplete="tel"
              placeholder="10-digit mobile number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-200 focus:border-red-500"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Used as contact info for order pickup only. Google sign-in does not verify phone ownership.
            </p>
          </div>

          {error && (
            <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-extrabold transition"
          >
            {busy ? 'Saving...' : forceComplete ? 'Save & Continue' : 'Save Changes'}
          </button>
        </form>

        {!isInstalled && (
          <button
            type="button"
            onClick={handleInstallApp}
            className="w-full py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Install Dood App</span>
          </button>
        )}

        <button
          type="button"
          onClick={async () => {
            await customerSignOut();
            if (onClose) onClose();
          }}
          className="w-full py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-slate-700 text-xs font-bold transition"
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}
