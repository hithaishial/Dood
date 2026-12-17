'use client';

import { useState } from 'react';
import { Edit2, Plus, Search } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatRupees } from '@/lib/client/format';
import MenuItemModal from './MenuItemModal';

export default function OwnerMenuTab() {
  const { menu, setItemAvailability, submitting } = useApp();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [editingItem, setEditingItem] = useState(undefined); // undefined = closed, null = add new

  const categories = ['All', ...Array.from(new Set(menu.map((m) => m.category)))];
  const q = search.trim().toLowerCase();
  const filtered = menu.filter((m) => {
    const matchCat = categoryFilter === 'All' || m.category === categoryFilter;
    const matchQ = !q || m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  return (
    <div className="space-y-3.5">
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search menu items..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-red-500"
            />
          </div>
          <button
            type="button"
            onClick={() => setEditingItem(null)}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add item</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 rounded-full text-xs font-bold border transition ${
                categoryFilter === cat
                  ? 'bg-red-600 text-white border-red-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-2xl border border-slate-200 p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={item.image_url}
                alt={item.name}
                loading="lazy"
                className={`w-16 h-14 rounded-xl object-cover shrink-0 ${!item.is_available ? 'grayscale opacity-60' : ''}`}
              />
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900 truncate">{item.name}</p>
                <p className="text-xs text-slate-500">
                  {item.category} • {formatRupees(item.price)} • Pkg {formatRupees(item.packaging_charge)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
              <div className="grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-0.5 flex-1 sm:flex-none">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setItemAvailability(item.id, true)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ${
                    item.is_available ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Available
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setItemAvailability(item.id, false)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ${
                    !item.is_available ? 'bg-red-600 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Unavailable
                </button>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(item)}
                className="p-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
                aria-label={`Edit ${item.name}`}
              >
                <Edit2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {editingItem !== undefined && (
        <MenuItemModal item={editingItem} onClose={() => setEditingItem(undefined)} />
      )}
    </div>
  );
}
