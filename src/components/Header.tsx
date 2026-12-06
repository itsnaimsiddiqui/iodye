'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ThemeToggle } from './ThemeToggle';
import { useTheme } from './ThemeProvider';
import { useDonate } from './support/DonateContext';
import { FileText, QrCode, Crop, Coffee, ArrowLeftRight, Video, Shapes, PenTool } from 'lucide-react';

export function Header() {
  const { theme } = useTheme();
  const { openDonate } = useDonate();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-3 group focus:outline-none focus:ring-2 focus:ring-brand-500/20 rounded-lg"
          aria-label="iodye homepage"
        >
          <div className="relative h-8 w-28 sm:w-32 flex items-center">
            {/* Show white logo on dark, transparent on light */}
            <Image
              src="/brand/iodye-logo-transparent.png"
              alt="iodye"
              width={120}
              height={32}
              priority
              className="h-7 w-auto object-contain dark:hidden transition-opacity"
            />
            <Image
              src="/brand/iodye-logo-white.png"
              alt="iodye"
              width={120}
              height={32}
              priority
              className="h-7 w-auto object-contain hidden dark:block transition-opacity"
            />
          </div>
          <span className="hidden xl:inline-block text-[11px] text-slate-400 dark:text-slate-500 font-normal pl-2 border-l border-slate-200 dark:border-slate-800">
            Tools for everyone. Everywhere.
          </span>
        </Link>

        {/* Minimal Nav & Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden lg:flex items-center gap-0.5 text-xs">
            <Link
              href="/tools/word-counter"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 transition"
            >
              <FileText className="w-3.5 h-3.5 text-brand-500" />
              <span>Word Counter</span>
            </Link>
            <Link
              href="/tools/qr-code-generator"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 transition"
            >
              <QrCode className="w-3.5 h-3.5 text-brand-500" />
              <span>QR Code</span>
            </Link>
            <Link
              href="/tools/image-editor"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 transition"
            >
              <Crop className="w-3.5 h-3.5 text-brand-500" />
              <span>Image Editor</span>
            </Link>
            <Link
              href="/tools/file-converter"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 transition"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-brand-500" />
              <span>Converter</span>
            </Link>
            <Link
              href="/tools/screen-recorder"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 transition"
            >
              <Video className="w-3.5 h-3.5 text-brand-500" />
              <span>Recorder</span>
            </Link>
            <Link
              href="/tools/favicon-generator"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 transition"
            >
              <Shapes className="w-3.5 h-3.5 text-brand-500" />
              <span>Favicon</span>
            </Link>
            <Link
              href="/tools/pdf-image-annotator"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 transition"
            >
              <PenTool className="w-3.5 h-3.5 text-brand-500" />
              <span>Annotate</span>
            </Link>
          </div>

          {/* <button
            onClick={() => openDonate()}
            type="button"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-200/60 dark:border-amber-800/60 text-xs font-semibold transition"
            title="Buy the creator a coffee"
          >
            <Coffee className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden md:inline">Buy Coffee</span>
          </button> */}

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
