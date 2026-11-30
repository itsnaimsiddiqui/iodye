import React from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="w-full border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-950 py-8 transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Private by design • Your files and text never leave your device</span>
        </div>

        <div className="flex items-center gap-4">
          <Link
            href="/tools/word-counter"
            className="hover:text-slate-900 dark:hover:text-slate-200 transition"
          >
            Word Counter
          </Link>
          <Link
            href="/tools/qr-code-generator"
            className="hover:text-slate-900 dark:hover:text-slate-200 transition"
          >
            QR Code Generator
          </Link>
          <span>•</span>
          <span>© {new Date().getFullYear()} iodye. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
