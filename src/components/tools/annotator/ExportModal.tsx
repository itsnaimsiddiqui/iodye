'use client';

import React, { useState, useEffect } from 'react';
import { X, Download, Copy, Check, Printer, FileText, Image as ImageIcon, FileArchive } from 'lucide-react';

export type AnnotatorExportFormat = 'pdf' | 'png' | 'jpg' | 'zip';

interface ExportModalProps {
  open: boolean;
  defaultFileName: string;
  pageCount: number;
  currentPageNumber: number;
  isExporting: boolean;
  onClose: () => void;
  onExport: (fileName: string, format: AnnotatorExportFormat) => void;
  onCopyImage: () => void;
  onPrint: () => void;
  copied: boolean;
}

export function ExportModal({
  open,
  defaultFileName,
  pageCount,
  currentPageNumber,
  isExporting,
  onClose,
  onExport,
  onCopyImage,
  onPrint,
  copied,
}: ExportModalProps) {
  const [fileName, setFileName] = useState(defaultFileName);
  const [format, setFormat] = useState<AnnotatorExportFormat>('pdf');

  useEffect(() => {
    if (open) {
      setFileName(defaultFileName);
    }
  }, [defaultFileName, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Save Your Document
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              100% free &amp; private export — zero watermarks, zero uploads.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              File Name
            </label>
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              placeholder="edited-document"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Choose Export Format
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {(
                [
                  {
                    id: 'pdf',
                    title: `PDF (${pageCount} ${pageCount === 1 ? 'Page' : 'Pages'})`,
                    sub: 'Lossless high-res PDF',
                    icon: FileText,
                  },
                  {
                    id: 'png',
                    title: `PNG (Page ${currentPageNumber})`,
                    sub: 'Crisp lossless image',
                    icon: ImageIcon,
                  },
                  {
                    id: 'jpg',
                    title: `JPG (Page ${currentPageNumber})`,
                    sub: 'Compact shareable photo',
                    icon: ImageIcon,
                  },
                  {
                    id: 'zip',
                    title: 'ZIP (All Pages PNG)',
                    sub: `${pageCount} PNG files bundled`,
                    icon: FileArchive,
                  },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = format === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFormat(opt.id)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start gap-2.5 ${
                      active
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-100'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{opt.title}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {opt.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCopyImage}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Page'}</span>
              </button>
              <button
                type="button"
                onClick={onPrint}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-brand-500 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            </div>

            <button
              type="button"
              disabled={isExporting}
              onClick={() => onExport(fileName.trim() || defaultFileName, format)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold shadow-sm cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isExporting ? 'Preparing...' : 'Download'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
