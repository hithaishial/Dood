'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { MENU_CATEGORIES } from '@/lib/client/constants';

export default function MenuItemModal({ item, onClose }) {
  const { saveMenuItem, submitting } = useApp();
  const isEdit = Boolean(item);
  const [name, setName] = useState(item?.name || '');
  const [category, setCategory] = useState(item?.category || 'Quick Snacks');
  const [description, setDescription] = useState(item?.description || '');
  const [price, setPrice] = useState(item?.price ?? 50);
  const [packagingCharge, setPackagingCharge] = useState(item?.packaging_charge ?? 5);
  const [prepMinutes, setPrepMinutes] = useState(item?.prep_minutes ?? 8);
  const [isAvailable, setIsAvailable] = useState(item ? item.is_available !== false : true);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await saveMenuItem(
      {
        ...(isEdit ? { id: item.id } : {}),
        name: name.trim(),
        category,
        description: description.trim(),
        price: Number(price),
        packaging_charge: Number(packagingCharge),
        prep_minutes: Number(prepMinutes),
        is_available: isAvailable
      },
      isEdit
    );
    if (ok) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-4 text-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold">{isEdit ? 'Edit Menu Item' : 'Add Menu Item'}</h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Item name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300"
              >
                {MENU_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Prep (min)</label>
              <input
                type="number"
                min={1}
                value={prepMinutes}
                onChange={(e) => setPrepMinutes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Price (₹)</label>
              <input
                type="number"
                min={1}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Packaging (₹)</label>
              <input
                type="number"
                min={0}
                required
                value={packagingCharge}
                onChange={(e) => setPackagingCharge(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="rounded border-slate-300 text-red-600"
            />
            Available for ordering
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold"
            >
              {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Add item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
