'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Coffee } from 'lucide-react';
import { useDonate } from './support/DonateContext';

export function Footer() {
  const { openDonate } = useDonate();

  return (
    <footer className="w-full border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-950 py-8 transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Private by design • Your files and text never leave your device</span>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
          {/* <button
            onClick={() => openDonate()}
            type="button"
            className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 font-medium transition"
          >
            <Coffee className="w-3.5 h-3.5" />
            <span>Buy me a coffee</span>
          </button>
          <span>•</span> */}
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
          <Link
            href="/tools/image-editor"
            className="hover:text-slate-900 dark:hover:text-slate-200 transition"
          >
            Image Editor
          </Link>
          <Link
            href="/tools/file-converter"
            className="hover:text-slate-900 dark:hover:text-slate-200 transition"
          >
            File Converter
          </Link>
          <Link
            href="/tools/screen-recorder"
            className="hover:text-slate-900 dark:hover:text-slate-200 transition"
          >
            Screen Recorder
          </Link>
          <Link
            href="/tools/file-converter"
            className="hover:text-slate-900 dark:hover:text-slate-200 transition"
          >
            File Converter
          </Link>
          <Link
            href="/tools/screen-recorder"
            className="hover:text-slate-900 dark:hover:text-slate-200 transition"
          >
            Screen Recorder
          </Link>
          <span>•</span>
          <span>© {new Date().getFullYear()} iodye. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
