'use client';

import { useState } from 'react';
import { Clock, LayoutGrid, Minus, Plus, Search, SearchX } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { CATEGORY_PLATE_IMAGES, CATEGORY_SHORT_LABELS } from '@/lib/client/constants';
import { formatRupees, getCanteenStatus } from '@/lib/client/format';

export default function CustomerMenu() {
  const { menu, cart, setCartQty, settings, loading } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = ['All', ...Array.from(new Set(menu.map((m) => m.category)))];
  const q = searchQuery.trim().toLowerCase();
  const filteredMenu = menu.filter((item) => {
    const matchCat = selectedCategory === 'All' || item.category === selectedCategory;
    const matchQ =
      !q ||
      item.name.toLowerCase().includes(q) ||
      (item.description || '').toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const cStatus = getCanteenStatus(settings);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search dosa, biryani, coffee..."
          className="w-full pl-10 pr-4 py-3 rounded-xl bg-zinc-900 border border-zinc-800 text-white placeholder-zinc-400 text-sm focus:outline-none focus:border-red-500"
        />
      </div>

      {/* Swiggy-style plated category shelf (horizontal scroll on mobile, grid on desktop) */}
      <div className="pt-1">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-zinc-400">
            Browse by category
          </h2>
          {selectedCategory !== 'All' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className="text-xs font-bold text-red-400 hover:text-red-300"
            >
              Show all
            </button>
          )}
        </div>
        <div
          className="flex sm:grid sm:grid-cols-5 gap-3 sm:gap-5 overflow-x-auto no-scrollbar py-1.5 -mx-3 px-3 sm:mx-0 sm:px-0"
          role="tablist"
          aria-label="Filter menu by dish category"
        >
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            const plateImg = CATEGORY_PLATE_IMAGES[cat];
            const shortLabel = CATEGORY_SHORT_LABELS[cat] || cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                aria-label={cat}
                aria-pressed={active}
                className="flex flex-col items-center shrink-0 w-[76px] sm:w-auto py-1 transition active:scale-95 text-center group"
              >
                <div
                  className={`relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center rounded-full transition-all duration-200 ${
                    active ? 'ring-2 ring-red-500 ring-offset-2 ring-offset-[#0b0b0d] scale-105' : 'group-hover:scale-105'
                  }`}
                >
                  {plateImg ? (
                    <img
                      src={plateImg}
                      alt={shortLabel}
                      className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.7)] pointer-events-none"
                    />
                  ) : (
                    <div
                      className={`w-full h-full rounded-full flex items-center justify-center ${
                        active ? 'bg-red-600 text-white' : 'bg-[#1a1a20] border border-zinc-800 text-zinc-200'
                      }`}
                    >
                      <LayoutGrid className="w-6 h-6 sm:w-7 sm:h-7" />
                    </div>
                  )}
                </div>
                <span className={`mt-2 text-xs sm:text-sm font-bold tracking-tight leading-tight ${active ? 'text-white' : 'text-zinc-300'}`}>
                  {shortLabel}
                </span>
                <span className={`mt-1 h-1 w-5 rounded-full transition-opacity ${active ? 'bg-red-500 opacity-100' : 'opacity-0'}`} />
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="rounded-2xl bg-zinc-900 border border-zinc-800 overflow-hidden animate-pulse">
              <div className="aspect-[16/10] bg-zinc-800" />
              <div className="p-3.5 space-y-2">
                <div className="h-4 bg-zinc-800 rounded w-2/3" />
                <div className="h-3 bg-zinc-800 rounded w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredMenu.length === 0 ? (
        <div className="text-center py-12 px-4 rounded-2xl bg-zinc-900/60 border border-zinc-800">
          <SearchX className="w-9 h-9 text-zinc-500 mx-auto mb-2.5" />
          <h3 className="text-base font-bold text-white">No menu items match your search</h3>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
            }}
            className="mt-3.5 min-h-[44px] px-5 py-2.5 rounded-xl bg-red-600 text-white text-sm font-bold"
          >
            Show full menu
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5">
          {filteredMenu.map((item, idx) => {
            const qty = cart[item.id] || 0;
            const disabled = !item.is_available || cStatus !== 'open';
            return (
              <article
                key={item.id}
                className={`rounded-2xl bg-[#15151a] border border-zinc-800/90 overflow-hidden flex flex-col shadow-lg ${
                  !item.is_available ? 'opacity-70' : ''
                }`}
              >
                <div className="relative aspect-[16/10] bg-zinc-900 overflow-hidden">
                  <img
                    src={item.image_url}
                    alt={item.name}
                    loading={idx >= 2 ? 'lazy' : undefined}
                    className={`w-full h-full object-cover ${!item.is_available ? 'grayscale' : ''}`}
                  />
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-black/75 text-zinc-200 backdrop-blur">
                    {item.category}
                  </span>
                  <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-black/80 text-zinc-200 backdrop-blur">
                    <Clock className="w-3 h-3 text-red-400" />~{item.prep_minutes || 6} min
                  </span>
                  {!item.is_available && (
                    <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                      <span className="px-3 py-1 rounded-full bg-red-600 text-white text-xs font-extrabold uppercase tracking-wide">
                        Unavailable
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-extrabold text-white leading-snug">{item.name}</h3>
                      <span className="text-sm sm:text-base font-black text-white shrink-0">{formatRupees(item.price)}</span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{item.description}</p>
                  </div>

                  {qty === 0 ? (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => setCartQty(item.id, 1)}
                      className="w-full min-h-[42px] py-2 rounded-xl bg-red-600 hover:bg-red-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{!item.is_available ? 'Sold out' : cStatus === 'closed' ? 'Closed' : cStatus === 'paused' ? 'Paused' : 'Add to cart'}</span>
                    </button>
                  ) : (
                    <div className="flex items-center justify-between bg-zinc-900 border border-red-600/60 rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() => setCartQty(item.id, -1)}
                        className="w-9 h-9 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white flex items-center justify-center"
                        aria-label={`Decrease ${item.name}`}
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="text-sm font-black text-white">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setCartQty(item.id, 1)}
                        disabled={cStatus !== 'open'}
                        className="w-9 h-9 rounded-lg bg-red-600 hover:bg-red-500 disabled:bg-zinc-700 text-white flex items-center justify-center"
                        aria-label={`Increase ${item.name}`}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
