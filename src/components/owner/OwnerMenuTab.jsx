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
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search menu items..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-200 focus:border-red-500"
            />
          </div>
          <button
            type="button"
            onClick={() => setEditingItem(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold whitespace-nowrap shrink-0 shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            Add item
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 border transition ${
                categoryFilter === cat
                  ? 'bg-red-600 text-white border-red-600'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No menu items match your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map((item) => {
            const avail = item.is_available !== false;
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm flex flex-col gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={item.image_url || '/images/samosa-plate.jpg'}
                    alt={item.name}
                    className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-200"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold text-slate-900 truncate">{item.name}</p>
                    <p className="text-base font-black text-slate-900 mt-0.5 tabular-nums">
                      {formatRupees(item.price)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setEditingItem(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold whitespace-nowrap shrink-0 transition"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setItemAvailability(item.id, !avail)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition disabled:opacity-60 ${
                      avail
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                    }`}
                  >
                    {avail ? 'In stock' : 'Sold out'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editingItem !== undefined && (
        <MenuItemModal item={editingItem} onClose={() => setEditingItem(undefined)} />
      )}
    </div>
  );
}
