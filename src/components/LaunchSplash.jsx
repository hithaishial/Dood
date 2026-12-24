'use client';

import { useEffect, useState } from 'react';
import DoodLogo from './DoodLogo';

const SPLASH_HOLD_MS = 1500;
const SPLASH_FADE_MS = 420;

export default function LaunchSplash() {
  const [fading, setFading] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), SPLASH_HOLD_MS);
    const hideTimer = setTimeout(() => setHidden(true), SPLASH_HOLD_MS + SPLASH_FADE_MS);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (hidden) return null;

  return (
    <div
      role="status"
      aria-label="Loading Dood"
      aria-hidden={fading ? 'true' : undefined}
      className={`fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center px-6 select-none ${
        fading ? 'splash-fade-out pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle warm red-tinted radial backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(220, 38, 38, 0.08) 0%, rgba(255, 255, 255, 0) 58%)'
        }}
      />

      <div className="relative flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-5">
        {/* Circular Dood Stamp + subtle ink impact ring */}
        <div className="relative flex items-center justify-center">
          <span
            aria-hidden="true"
            className="dood-stamp-ring absolute w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 border-red-500/40"
          />
          <div className="dood-stamp-drop relative">
            <DoodLogo className="w-24 h-24 sm:w-28 sm:h-28 shadow-xl ring-4 ring-red-50" />
          </div>
        </div>

        {/* Brand wordmark + tagline reveal */}
        <div className="dood-tagline-reveal text-center sm:text-left">
          <p className="text-4xl sm:text-5xl font-black tracking-tight text-slate-900 leading-none">
            D<span className="text-red-600">oo</span>d
          </p>
          <p className="text-sm sm:text-base font-semibold text-slate-500 mt-1.5 tracking-tight">
            Food, minus the queue.
          </p>
        </div>
      </div>

      {/* Minimal red-accent progress underline */}
      <div
        aria-hidden="true"
        className="mt-8 h-1 w-20 rounded-full bg-red-100 overflow-hidden"
      >
        <div className="dood-splash-bar h-full w-full rounded-full bg-red-600 origin-left" />
      </div>
    </div>
  );
}
