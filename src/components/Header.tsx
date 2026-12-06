'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  Search,
  LayoutGrid,
  ChevronDown,
  MessageSquare,
  ArrowRight,
  X,
  Command,
} from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { ToolIcon } from './ToolIcon';
import { getAvailableTools } from '@/lib/registry';
import { Tool, ToolCategory } from '@/types/tool';

const CATEGORY_LABELS: Record<ToolCategory, string> = {
  media: 'Media & PDF',
  converters: 'Converters',
  text: 'Text',
  utilities: 'Utilities',
  developer: 'Developer',
  security: 'Security',
};

function matchesToolQuery(tool: Tool, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const parts = q.split(/\s+/);
  const haystack = [
    tool.name,
    tool.tagline,
    tool.category,
    CATEGORY_LABELS[tool.category],
    ...tool.keywords,
    ...tool.synonyms,
  ]
    .join(' ')
    .toLowerCase();
  return parts.every((p) => haystack.includes(p));
}

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const allTools = useMemo(() => getAvailableTools(), []);

  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<'all' | ToolCategory>('all');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [shortcutHint, setShortcutHint] = useState('Ctrl+K');

  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Detect Mac platform cleanly post-mount to avoid SSR hydration mismatches
  useEffect(() => {
    if (typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform)) {
      setShortcutHint('⌘K');
    }
  }, []);

  // Derive only categories that contain available tools
  const activeCategories = useMemo(() => {
    const present = new Set(allTools.map((t) => t.category));
    return (Object.keys(CATEGORY_LABELS) as ToolCategory[]).filter((cat) => present.has(cat));
  }, [allTools]);

  const menuTools = useMemo(() => {
    if (selectedCategory === 'all') return allTools;
    return allTools.filter((t) => t.category === selectedCategory);
  }, [allTools, selectedCategory]);

  const paletteResults = useMemo(
    () => allTools.filter((t) => matchesToolQuery(t, searchQuery)),
    [allTools, searchQuery]
  );

  // Close menus cleanly on navigation
  useEffect(() => {
    setMenuOpen(false);
    setPaletteOpen(false);
  }, [pathname]);

  // Global Cmd/Ctrl+K shortcut & Escape handling
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setMenuOpen(false);
        setPaletteOpen((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Click-outside closes Mega-Menu
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [menuOpen]);

  // Auto-focus search input when Command Palette opens
  useEffect(() => {
    if (paletteOpen) {
      setSearchQuery('');
      setActiveIndex(0);
      setTimeout(() => searchInputRef.current?.focus(), 10);
    }
  }, [paletteOpen]);

  const handlePaletteKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (paletteResults.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((idx) => (idx + 1) % paletteResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((idx) => (idx - 1 + paletteResults.length) % paletteResults.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = paletteResults[activeIndex] || paletteResults[0];
      if (target) {
        setPaletteOpen(false);
        router.push(target.route);
      }
    }
  };

  const isOnToolPage = pathname?.startsWith('/tools/');
  const currentTool = allTools.find((t) => pathname?.startsWith(t.route));

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md transition-colors">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand Logo + Current Context */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="flex items-center gap-3 group focus:outline-none focus:ring-2 focus:ring-brand-500/20 rounded-lg shrink-0"
              aria-label="iodye homepage"
            >
              <div className="relative h-8 w-28 sm:w-30 flex items-center">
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
              <span className="hidden lg:inline-block text-[11px] text-slate-400 dark:text-slate-500 font-normal pl-2.5 border-l border-slate-200 dark:border-slate-800">
                Tools for everyone. Everywhere.
              </span>
            </Link>

            {currentTool && (
              <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 px-2.5 py-1 rounded-full truncate max-w-[190px]">
                <ToolIcon icon={currentTool.icon} className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                <span className="truncate">{currentTool.name}</span>
              </span>
            )}
          </div>

          {/* Compact Scalable Nav Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {isOnToolPage && (
              <Link
                href="/"
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-900 transition"
                title="Back to AI Tool Discovery Chat"
              >
                <MessageSquare className="w-3.5 h-3.5 text-brand-500" />
                <span>Ask AI</span>
              </Link>
            )}

            {/* Quick Command Search (Cmd/Ctrl+K) */}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setPaletteOpen(true);
              }}
              className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 hover:border-brand-400 dark:hover:border-brand-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 text-xs transition cursor-pointer"
              aria-label="Search tools"
              title={`Search all tools (${shortcutHint})`}
            >
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">Search tools...</span>
              <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-500 dark:text-slate-400">
                {shortcutHint}
              </kbd>
            </button>

            {/* Scalable Categorized Tools Mega-Menu */}
            <div className="relative" ref={menuContainerRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-haspopup="true"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  menuOpen
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-brand-400 dark:hover:border-brand-700'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5 text-brand-500" />
                <span>Tools</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-brand-500/15 text-brand-600 dark:text-brand-400">
                  {allTools.length}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {menuOpen && (
                <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-[70px] sm:top-full sm:mt-2 sm:w-[580px] md:w-[640px] max-h-[80vh] overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-2xl z-50 flex flex-col">
                  {/* Category Filter Pills */}
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800/80 flex items-center gap-1.5 overflow-x-auto bg-slate-50/60 dark:bg-slate-900/50">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('all')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition shrink-0 cursor-pointer ${
                        selectedCategory === 'all'
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                      }`}
                    >
                      All ({allTools.length})
                    </button>
                    {activeCategories.map((cat) => {
                      const count = allTools.filter((t) => t.category === cat).length;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition shrink-0 cursor-pointer ${
                            selectedCategory === cat
                              ? 'bg-brand-600 text-white'
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                          }`}
                        >
                          {CATEGORY_LABELS[cat]} ({count})
                        </button>
                      );
                    })}
                  </div>

                  {/* Dynamic Responsive Tool Grid */}
                  <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 overflow-y-auto max-h-[55vh]">
                    {menuTools.map((tool) => {
                      const isActive = pathname?.startsWith(tool.route);
                      return (
                        <Link
                          key={tool.id}
                          href={tool.route}
                          onClick={() => setMenuOpen(false)}
                          className={`flex items-start gap-3 p-2.5 rounded-xl border transition group ${
                            isActive
                              ? 'bg-brand-50/70 dark:bg-brand-950/50 border-brand-300 dark:border-brand-700'
                              : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-900 hover:border-slate-200 dark:hover:border-slate-800'
                          }`}
                        >
                          <div className="w-9 h-9 rounded-lg bg-brand-500/10 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0 mt-0.5">
                            <ToolIcon icon={tool.icon} className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 group-hover:text-brand-600 dark:group-hover:text-brand-400 truncate">
                                {tool.name}
                              </span>
                              <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 shrink-0">
                                {CATEGORY_LABELS[tool.category]}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                              {tool.tagline}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>

                  {/* Directory Footer Hint */}
                  <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setPaletteOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <Command className="w-3 h-3" />
                      <span>Quick search with {shortcutHint}</span>
                    </button>
                    <Link
                      href="/"
                      onClick={() => setMenuOpen(false)}
                      className="inline-flex items-center gap-1 font-medium text-brand-600 dark:text-brand-400 hover:underline"
                    >
                      <span>Ask iodye AI</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Global Command Palette Modal (Cmd+K / Ctrl+K) */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 px-4"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Search Input */}
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handlePaletteKeyDown}
                placeholder="Search any tool (e.g. pdf, annotate, crop, qr, word)..."
                className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Filtered Results */}
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {paletteResults.length === 0 ? (
                <div className="py-8 px-4 text-center space-y-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No matching tool found for &ldquo;{searchQuery}&rdquo;.
                  </p>
                  <Link
                    href="/"
                    onClick={() => setPaletteOpen(false)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"
                  >
                    <span>Describe what you need in iodye Chat</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                paletteResults.map((tool, index) => {
                  const isHighlighted = index === activeIndex;
                  return (
                    <Link
                      key={tool.id}
                      href={tool.route}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => setPaletteOpen(false)}
                      className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl transition ${
                        isHighlighted
                          ? 'bg-brand-50 dark:bg-brand-950/60 text-brand-900 dark:text-brand-100'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isHighlighted
                              ? 'bg-brand-600 text-white'
                              : 'bg-brand-500/10 text-brand-600 dark:text-brand-400'
                          }`}
                        >
                          <ToolIcon icon={tool.icon} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {tool.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {tool.tagline}
                          </div>
                        </div>
                      </div>

                      <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 shrink-0">
                        {isHighlighted ? '↵ Open' : CATEGORY_LABELS[tool.category]}
                      </span>
                    </Link>
                  );
                })
              )}
            </div>

            {/* Footer Key Hints */}
            <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 flex items-center justify-between text-[11px] text-slate-400">
              <span>↑↓ Navigate • ↵ Open Tool • Esc Close</span>
              <span>{allTools.length} privacy-first tools</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
