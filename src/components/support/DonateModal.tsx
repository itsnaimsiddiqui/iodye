'use client';

import React from 'react';
import { X, Coffee, Heart, ExternalLink, Sparkles } from 'lucide-react';

interface DonateModalProps {
  isOpen: boolean;
  onClose: () => void;
  toolName?: string;
}

export const BUY_ME_A_COFFEE_URL = 'https://buymeacoffee.com/naimsiddiqui';

export function DonateModal({ isOpen, onClose, toolName }: DonateModalProps) {
  if (!isOpen) return null;

  const handleDonateClick = () => {
    // Record donation click so we don't prompt again too soon
    try {
      localStorage.setItem('iodye_donate_dismissed', Date.now().toString());
    } catch {
      // Ignore
    }
    window.open(BUY_ME_A_COFFEE_URL, '_blank', 'noopener,noreferrer');
    onClose();
  };

  const handleDismiss = () => {
    try {
      localStorage.setItem('iodye_donate_dismissed', Date.now().toString());
    } catch {
      // Ignore
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-2xl p-6 sm:p-7 space-y-6 animate-slide-up text-center">
        {/* Close Button */}
        <button
          onClick={handleDismiss}
          type="button"
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          aria-label="Close dialog"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Coffee Header Icon */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-amber-500/10 dark:bg-amber-400/15 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-xs">
          <Coffee className="w-8 h-8 stroke-[1.75]" />
        </div>

        {/* Text Content */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60 text-[11px] font-semibold uppercase tracking-wider">
            <Sparkles className="w-3 h-3 text-amber-500" />
            <span>Support Independent Tools</span>
          </div>

          <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight pt-1">
            {toolName ? `Find our ${toolName} helpful?` : 'Find this tool helpful?'}
          </h3>

          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm mx-auto">
            iodye is built to be fast, ad-free, and private for everyone. If this tool saved you time today, consider buying the creator a coffee to keep it free and growing!
          </p>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={handleDonateClick}
            className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-[#FFDD00] hover:bg-[#FACC15] text-slate-900 font-bold text-sm shadow-md shadow-amber-500/10 transition-all transform active:scale-[0.98]"
          >
            <Coffee className="w-4 h-4" />
            <span>Buy me a coffee</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-70" />
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition"
          >
            Maybe later
          </button>
        </div>

        {/* Creator Note */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500">
          <Heart className="w-3 h-3 text-rose-500 fill-rose-500" />
          <span>Crafted with care by Naim Siddiqui</span>
        </div>
      </div>
    </div>
  );
}
