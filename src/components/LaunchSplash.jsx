'use client';

import { useEffect, useState } from 'react';
import DoodLogo from './DoodLogo';

const SPLASH_HOLD_MS = 1550;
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

      <div className="relative flex flex-col sm:flex-row items-center justify-center gap-5 sm:gap-6">
        {/* 3D perspective stage for the exact Dood logo */}
        <div className="dood-stamp-stage relative flex items-center justify-center">
          {/* Soft floor shadow beneath the logo */}
          <span
            aria-hidden="true"
            className="dood-stamp-shadow absolute -bottom-3 w-20 sm:w-24 h-4 rounded-full pointer-events-none"
          />

          {/* Clean unchanged logo with 3D drop & bounce */}
          <div className="dood-stamp-drop relative w-24 h-24 sm:w-28 sm:h-28">
            <DoodLogo className="relative w-full h-full" />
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
    </div>
  );
}
