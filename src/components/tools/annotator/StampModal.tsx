'use client';

import React, { useState } from 'react';
import { X, Stamp, Plus } from 'lucide-react';
import { PRESET_STAMPS, FEEDBACK_COLOR_PRESETS } from '@/lib/tools/annotator';

interface StampModalProps {
  open: boolean;
  onClose: () => void;
  onPlaceStamp: (stamp: { label: string; sublabel?: string; color: string; filled: boolean }) => void;
}

export function StampModal({ open, onClose, onPlaceStamp }: StampModalProps) {
  const [customLabel, setCustomLabel] = useState('APPROVED');
  const [includeDate, setIncludeDate] = useState(true);
  const [customColor, setCustomColor] = useState('#15803D');
  const [filled, setFilled] = useState(false);

  if (!open) return null;

  const dateStr = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const handleSelectPreset = (label: string, color: string) => {
    onPlaceStamp({
      label,
      sublabel: includeDate ? dateStr : undefined,
      color,
      filled,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Stamp className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Add Rubber Stamp
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pick a standard business stamp or design a custom seal with today&apos;s date.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Style Options */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs pb-3 border-b border-slate-100 dark:border-slate-800">
            <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={includeDate}
                onChange={(e) => setIncludeDate(e.target.checked)}
                className="rounded accent-brand-500"
              />
              <span>Include today&apos;s date ({dateStr})</span>
            </label>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFilled(false)}
                className={`px-2.5 py-1 rounded-lg border font-medium cursor-pointer ${
                  !filled
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                Outlined Seal
              </button>
              <button
                type="button"
                onClick={() => setFilled(true)}
                className={`px-2.5 py-1 rounded-lg border font-medium cursor-pointer ${
                  filled
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                Solid Fill
              </button>
            </div>
          </div>

          {/* Preset Stamps Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {PRESET_STAMPS.map((st) => (
              <button
                key={st.label}
                type="button"
                onClick={() => handleSelectPreset(st.label, st.color)}
                className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-brand-500 transition flex items-center justify-center cursor-pointer bg-slate-50/50 dark:bg-slate-900/50"
              >
                <div
                  className="w-full py-1.5 px-2 rounded-md border-2 text-center font-extrabold text-[11px] tracking-wider uppercase truncate"
                  style={{
                    borderColor: st.color,
                    color: filled ? '#FFFFFF' : st.color,
                    backgroundColor: filled ? st.color : 'transparent',
                  }}
                >
                  {st.label}
                </div>
              </button>
            ))}
          </div>

          {/* Custom Stamp Builder */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 space-y-3">
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Create Custom Stamp
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                maxLength={26}
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder="Stamp text (e.g. REVIEWED BY NAIM)"
                className="flex-1 min-w-[180px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold uppercase"
              />
              <div className="flex items-center gap-1">
                {FEEDBACK_COLOR_PRESETS.slice(0, 6).map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setCustomColor(c.value)}
                    className={`w-5 h-5 rounded-full border cursor-pointer ${
                      customColor === c.value ? 'ring-2 ring-brand-500 ring-offset-1' : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: c.value }}
                  />
                ))}
              </div>
              <button
                type="button"
                disabled={!customLabel.trim()}
                onClick={() => handleSelectPreset(customLabel.trim().toUpperCase(), customColor)}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Place Custom</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
