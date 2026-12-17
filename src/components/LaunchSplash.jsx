'use client';

import { useEffect, useState } from 'react';
import DoodLogo from './DoodLogo';

export default function LaunchSplash() {
  const [fading, setFading] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 650);
    const hideTimer = setTimeout(() => setHidden(true), 1050);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (hidden) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] bg-[#0b0b0d] flex flex-col items-center justify-center transition-opacity ${
        fading ? 'splash-fade-out pointer-events-none' : 'opacity-100'
      }`}
      aria-hidden="true"
    >
      <DoodLogo className="w-20 h-20 shadow-2xl mb-4" />
      <p className="text-3xl font-extrabold tracking-tight text-white">
        D<span className="text-red-500">oo</span>d
      </p>
      <p className="text-xs text-zinc-400 font-medium mt-1">Food, minus the queue.</p>
    </div>
  );
}
