'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Download, Shield, Store, Utensils } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export default function RoleSwitcherBar() {
  const pathname = usePathname();
  const { isInstalled, handleInstallApp } = useApp();

  const isCustomer = pathname === '/';
  const isOwner = pathname.startsWith('/owner');
  const isAdmin = pathname.startsWith('/admin');

  return (
    <div className="w-full bg-[#0b0b0d] border-b border-zinc-800/80 text-zinc-100 px-3 py-1.5">
      <div className="max-w-6xl mx-auto flex items-center justify-end gap-2">
        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          {!isInstalled && (
            <button
              type="button"
              onClick={handleInstallApp}
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-[11px] font-bold transition"
            >
              <Download className="w-3 h-3 text-red-400" />
              <span className="hidden sm:inline">Install</span>
            </button>
          )}
          <nav
            className="inline-flex rounded-lg bg-zinc-900 p-0.5 border border-zinc-700"
            aria-label="Area navigation"
          >
            <Link
              href="/"
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold transition ${
                isCustomer ? 'bg-red-600 text-white' : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>Customer</span>
            </Link>
            <Link
              href="/owner"
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold transition ${
                isOwner ? 'bg-white text-zinc-950' : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Owner</span>
            </Link>
            <Link
              href="/admin"
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold transition ${
                isAdmin ? 'bg-amber-400 text-zinc-950' : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin</span>
            </Link>
          </nav>
        </div>
      </div>
    </div>
  );
}
