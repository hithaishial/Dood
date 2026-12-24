'use client';

import { useState } from 'react';
import { AlertCircle, ShieldCheck, Smartphone } from 'lucide-react';
import DoodLogo from '@/components/DoodLogo';
import { useApp } from '@/context/AppContext';
import { apiRequest } from '@/lib/client/api';
import { normalizePhoneClient } from '@/lib/client/format';

export default function CustomerAuthScreen() {
  const { otpConfigured, setCustomer, showToast, loadState } = useApp();
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [step, setStep] = useState('details'); // 'details' | 'otp'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const isSignup = mode === 'signup';

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setStep('details');
    setOtpInput('');
    setDemoOtp('');
    setError('');
  };

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    if (busy) return;
    const cleanPhone = normalizePhoneClient(phone);
    setError('');
    if (cleanPhone.length < 10 || cleanPhone.length > 15) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (isSignup && name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        action: 'send_otp',
        mode,
        phone: cleanPhone,
        ...(isSignup ? { name: name.trim(), email: email.trim() } : {})
      };
      const res = await apiRequest('/api/customer/auth', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      setPhone(cleanPhone);
      setStep('otp');
      const receivedDemo = res && res.demoOtp ? String(res.demoOtp) : '';
      setDemoOtp(receivedDemo);
      setOtpInput(receivedDemo);
      showToast(receivedDemo ? `Demo OTP: ${receivedDemo}` : `OTP sent to ${cleanPhone}.`, receivedDemo ? 'info' : 'success');
    } catch (err) {
      setError(err.message || 'Could not send OTP.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (busy) return;
    const cleanOtp = otpInput.replace(/\s+/g, '');
    const cleanPhone = normalizePhoneClient(phone);
    setError('');
    if (!/^[0-9]{6}$/.test(cleanOtp)) {
      setError('Enter the 6-digit OTP sent to your phone.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest('/api/customer/auth', {
        method: 'POST',
        body: JSON.stringify({ action: 'verify_otp', phone: cleanPhone, otp: cleanOtp })
      });
      setStep('details');
      setOtpInput('');
      setDemoOtp('');
      if (res.redirectTo === '/admin' || res.redirectTo === '/owner') {
        window.location.href = res.redirectTo;
        return;
      }
      setCustomer(res.customer);
      showToast(`Welcome, ${res.customer?.name || 'back'}!`, 'success');
      await loadState(true);
    } catch (err) {
      setError(err.message || 'OTP verification failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex-1 bg-slate-50 text-slate-900 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-2">
          <div className="inline-flex">
            <DoodLogo className="w-16 h-16 shadow-xl" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            D<span className="text-red-500">oo</span>d
          </h1>
          <p className="text-sm text-slate-500">Food, minus the queue. Sign in with your phone number to order.</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-2xl space-y-4">
          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200" role="tablist">
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className={`min-h-[40px] py-2 rounded-lg text-xs font-bold transition ${
                !isSignup ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Sign in (OTP)
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`min-h-[40px] py-2 rounded-lg text-xs font-bold transition ${
                isSignup ? 'bg-red-600 text-white' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              New customer
            </button>
          </div>

          {!otpConfigured && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-200 text-amber-900 text-xs">
              <p className="font-bold text-amber-100">Demo OTP active</p>
              <p className="text-amber-900/80 mt-0.5">
                Enter your mobile number to receive a 6-digit verification code on the next step.
              </p>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-950/80 border border-red-700 text-red-700 text-xs font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {step === 'details' ? (
            <form onSubmit={handleSendOtp} className="space-y-3.5">
              {isSignup && (
                <div>
                  <label htmlFor="auth-name-input" className="block text-xs font-bold text-slate-700 mb-1">
                    Full name <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="auth-name-input"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Priya Nair"
                    className="w-full px-3.5 py-3 rounded-xl bg-slate-100 border border-slate-300 text-slate-900 placeholder-zinc-500 text-sm focus:outline-none focus:border-red-500"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-phone-input" className="block text-xs font-bold text-slate-700 mb-1">
                  Phone number <span className="text-red-400">*</span>
                </label>
                <div className="flex items-center rounded-xl bg-slate-100 border border-slate-300 focus-within:border-red-500 overflow-hidden">
                  <span className="px-3 py-3 text-sm font-semibold text-slate-700 border-r border-slate-300 bg-slate-100/90 shrink-0 select-none">
                    🇮🇳 +91
                  </span>
                  <input
                    id="auth-phone-input"
                    type="tel"
                    required
                    inputMode="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full px-3.5 py-3 bg-transparent text-slate-900 placeholder-zinc-500 text-sm focus:outline-none"
                  />
                </div>
              </div>

              {isSignup && (
                <div>
                  <label htmlFor="auth-email-input" className="block text-xs font-bold text-slate-700 mb-1">
                    Email <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <input
                    id="auth-email-input"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@college.edu"
                    className="w-full px-3.5 py-3 rounded-xl bg-slate-100 border border-slate-300 text-slate-900 placeholder-zinc-500 text-sm focus:outline-none focus:border-red-500"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-60 text-slate-900 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg"
              >
                <Smartphone className="w-4 h-4" />
                <span>{busy ? 'Sending OTP...' : 'Send OTP'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-slate-100/90 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                <div>
                  <p className="text-slate-500">6-digit OTP sent to</p>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStep('details');
                    setOtpInput('');
                    setDemoOtp('');
                    setError('');
                  }}
                  className="text-red-400 hover:text-red-300 font-bold"
                >
                  Change
                </button>
              </div>

              {demoOtp && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-200 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="text-amber-900/90 font-semibold">Temporary Demo OTP</p>
                    <p className="text-base font-extrabold tracking-[0.25em] text-amber-100 mt-0.5">{demoOtp}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOtpInput(demoOtp)}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 font-bold"
                  >
                    Fill code
                  </button>
                </div>
              )}

              <div>
                <label htmlFor="auth-otp-input" className="block text-xs font-bold text-slate-700 mb-1">
                  Enter 6-digit OTP
                </label>
                <input
                  id="auth-otp-input"
                  type="text"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  autoComplete="one-time-code"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="6-digit code"
                  className="w-full px-3.5 py-3 rounded-xl bg-slate-100 border border-slate-300 text-slate-900 text-center text-lg font-extrabold tracking-[0.35em] placeholder-zinc-500 placeholder:tracking-normal placeholder:font-normal placeholder:text-sm focus:outline-none focus:border-red-500"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-60 text-slate-900 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{busy ? 'Verifying...' : isSignup ? 'Verify & Create Account' : 'Verify & Sign In'}</span>
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSendOtp(null)}
                  className="font-bold text-red-400 hover:text-red-300"
                >
                  Resend OTP
                </button>
                <span className="text-slate-500">Valid for 5 minutes</span>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
