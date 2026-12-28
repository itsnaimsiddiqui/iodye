'use client';

import React, { useState } from 'react';
import {
  X,
  RotateCcw,
  RotateCw,
  CopyPlus,
  Trash2,
  FilePlus2,
  ArrowLeft,
  ArrowRight,
  FolderPlus,
  Download,
  CheckSquare,
  Square,
} from 'lucide-react';
import { AnnotatedPage } from '@/lib/tools/annotator';

interface ManagePagesModalProps {
  open: boolean;
  pages: AnnotatedPage[];
  thumbs: Record<string, string>;
  onClose: () => void;
  onRotatePages: (pageIds: Set<string>, delta: 90 | -90) => void;
  onDuplicatePages: (pageIds: Set<string>) => void;
  onDeletePages: (pageIds: Set<string>) => void;
  onMovePage: (fromIdx: number, toIdx: number) => void;
  onAddBlankPage: () => void;
  onMergePdfFile: () => void;
  onExportSelectedPdf: (pageIds: Set<string>) => void;
  onJumpToPage: (index: number) => void;
}

export function ManagePagesModal({
  open,
  pages,
  thumbs,
  onClose,
  onRotatePages,
  onDuplicatePages,
  onDeletePages,
  onMovePage,
  onAddBlankPage,
  onMergePdfFile,
  onExportSelectedPdf,
  onJumpToPage,
}: ManagePagesModalProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  if (!open) return null;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => setSelectedIds(new Set(pages.map((p) => p.id)));
  const selectNone = () => setSelectedIds(new Set());

  const activeSet =
    selectedIds.size > 0 ? selectedIds : pages[0] ? new Set([pages[0].id]) : new Set<string>();
  const canDeleteSelected = selectedIds.size > 0 && selectedIds.size < pages.length;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Manage Pages &amp; Document Organizer ({pages.length} {pages.length === 1 ? 'Page' : 'Pages'})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Reorder, rotate, duplicate, delete, merge another PDF, or split/extract selected pages into a new PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>

        {/* Organizer Toolbar */}
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={onAddBlankPage}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-brand-500 font-medium cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5 text-brand-500" />
            <span>New Blank Page</span>
          </button>

          <button
            type="button"
            onClick={onMergePdfFile}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-semibold cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Merge / Import PDF</span>
          </button>

          <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 mx-0.5" />

          <button
            type="button"
            onClick={() => onRotatePages(activeSet, -90)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-brand-500 cursor-pointer"
            title="Rotate selected 90° left"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Rotate Left</span>
          </button>
          <button
            type="button"
            onClick={() => onRotatePages(activeSet, 90)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-brand-500 cursor-pointer"
            title="Rotate selected 90° right"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Rotate Right</span>
          </button>
          <button
            type="button"
            onClick={() => onDuplicatePages(activeSet)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-brand-500 cursor-pointer"
          >
            <CopyPlus className="w-3.5 h-3.5" />
            <span>Duplicate</span>
          </button>
          <button
            type="button"
            disabled={!canDeleteSelected}
            onClick={() => {
              onDeletePages(selectedIds);
              setSelectedIds(new Set());
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-rose-600 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete ({selectedIds.size})</span>
          </button>

          {selectedIds.size > 0 && (
            <button
              type="button"
              onClick={() => onExportSelectedPdf(selectedIds)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Split / Export {selectedIds.size} Selected as PDF</span>
            </button>
          )}

          <div className="ml-auto flex items-center gap-2 text-[11px]">
            <button type="button" onClick={selectAll} className="text-brand-600 dark:text-brand-400 hover:underline cursor-pointer">
              Select All
            </button>
            <span className="text-slate-300">|</span>
            <button type="button" onClick={selectNone} className="text-slate-500 hover:underline cursor-pointer">
              Clear
            </button>
          </div>
        </div>

        {/* Pages Grid */}
        <div className="flex-1 overflow-y-auto p-5 bg-slate-100/80 dark:bg-[#0B0F17]">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {pages.map((pg, idx) => {
              const isSelected = selectedIds.has(pg.id);
              const thumbUrl = thumbs[pg.id];
              return (
                <div
                  key={pg.id}
                  onClick={() => toggleSelect(pg.id)}
                  className={`rounded-xl border-2 bg-white dark:bg-slate-900 p-2.5 flex flex-col gap-2 cursor-pointer transition shadow-xs ${
                    isSelected
                      ? 'border-brand-500 ring-2 ring-brand-500/20'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200">
                      {isSelected ? (
                        <CheckSquare className="w-3.5 h-3.5 text-brand-500" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-slate-400" />
                      )}
                      <span>Page {idx + 1}</span>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onJumpToPage(idx);
                        onClose();
                      }}
                      className="text-[10px] text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>

                  <div className="aspect-[3/4] rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 flex items-center justify-center overflow-hidden">
                    {thumbUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumbUrl} alt={`Page ${idx + 1}`} className="max-h-full max-w-full object-contain" />
                    ) : (
                      <span className="text-[11px] text-slate-400">Page {idx + 1}</span>
                    )}
                  </div>

                  <div
                    className="flex items-center justify-between gap-1 pt-0.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMovePage(idx, idx - 1)}
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      title="Move earlier"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRotatePages(new Set([pg.id]), 90)}
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      title="Rotate 90°"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === pages.length - 1}
                      onClick={() => onMovePage(idx, idx + 1)}
                      className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                      title="Move later"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
