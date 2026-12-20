'use client';

import { Download } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export default function RoleSwitcherBar() {
  const { isInstalled, handleInstallApp } = useApp();

  if (isInstalled) return null;

  return (
    <div className="w-full bg-[#0b0b0d] border-b border-zinc-800/80 text-zinc-100 px-3 py-1.5">
      <div className="max-w-6xl mx-auto flex items-center justify-end">
        <button
          type="button"
          onClick={handleInstallApp}
          className="flex items-center gap-1 px-2 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-[11px] font-bold transition"
        >
          <Download className="w-3 h-3 text-red-400" />
          <span>Install</span>
        </button>
      </div>
    </div>
  );
}
