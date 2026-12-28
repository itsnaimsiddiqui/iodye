'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Expand, Minimize2 } from 'lucide-react';

interface ToolFullscreenWrapperProps {
  title: string;
  badge?: string;
  allowNativeFullscreen?: boolean;
  children: React.ReactNode;
}

/**
 * Provides a consistent Full Screen Workspace toggle for every iodye tool.
 * Uses fixed-viewport expansion combined with optional native browser Fullscreen API,
 * body scroll locking, and Escape key dismissal without clashing with typing shortcuts.
 */
export function ToolFullscreenWrapper({
  title,
  badge = 'Full Screen Workspace',
  allowNativeFullscreen = true,
  children,
}: ToolFullscreenWrapperProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const nativeFsActiveRef = useRef(false);
  const isFullscreenRef = useRef(false);
  isFullscreenRef.current = isFullscreen;

  const toggleFullscreen = useCallback(async () => {
    if (!isFullscreenRef.current) {
      setIsFullscreen(true);
      if (allowNativeFullscreen) {
        try {
          if (
            wrapperRef.current &&
            typeof wrapperRef.current.requestFullscreen === 'function' &&
            !document.fullscreenElement
          ) {
            await wrapperRef.current.requestFullscreen();
          }
        } catch {
          // CSS fixed-viewport fullscreen still covers the entire viewport cleanly
        }
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch {
        // Safe ignore
      }
    }
  }, [allowNativeFullscreen]);

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      if (active) {
        nativeFsActiveRef.current = true;
        setIsFullscreen(true);
      } else if (nativeFsActiveRef.current) {
        nativeFsActiveRef.current = false;
        setIsFullscreen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreenRef.current && !document.fullscreenElement) {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
          target.blur();
        }
        setIsFullscreen(false);
      }
    };

    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullscreen]);

  return (
    <div
      ref={wrapperRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-[45] w-screen h-screen bg-[#fafafa] dark:bg-[#080b11] flex flex-col overflow-hidden'
          : 'space-y-3'
      }
    >
      {isFullscreen ? (
        <div className="px-4 sm:px-6 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {title}
            </span>
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/70">
              {badge}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition cursor-pointer shrink-0"
            title="Exit Full Screen (Esc)"
          >
            <Minimize2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Exit Full Screen</span>
            <kbd className="hidden sm:inline text-[10px] font-mono text-slate-400 ml-0.5">
              Esc
            </kbd>
          </button>
        </div>
      ) : (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-brand-500 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-2xs transition cursor-pointer"
            title="Open Full Screen Workspace"
          >
            <Expand className="w-3.5 h-3.5 text-brand-500" />
            <span>Full Screen</span>
          </button>
        </div>
      )}

      <div
        className={
          isFullscreen
            ? 'flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-8 py-5'
            : ''
        }
      >
        <div className={isFullscreen ? 'w-full max-w-[1600px] mx-auto [&>div]:!max-w-none' : ''}>
          {children}
        </div>
      </div>
    </div>
  );
}
