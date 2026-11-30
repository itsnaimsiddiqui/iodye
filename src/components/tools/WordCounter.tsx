'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  Clock,
  Mic,
  AlignLeft,
  FileText,
  ShieldCheck,
  Coffee,
} from 'lucide-react';
import { analyzeText } from '@/lib/tools/word-counter';
import { useDonate } from '@/components/support/DonateContext';

const SAMPLE_TEXT = `Welcome to iodye — everyday software tools designed for speed, privacy, and simplicity. 

Every tool on iodye is designed for privacy. No accounts are required, your confidential text is never sent anywhere, and your data stays right on your device. 

Whether you are drafting an article, writing an essay, preparing an executive summary, or analyzing character limits for social media, this Word Counter provides instant metrics in real time.`;

export function WordCounter() {
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);
  const { triggerActionDonatePrompt, openDonate } = useDonate();

  const stats = useMemo(() => analyzeText(text), [text]);

  const handleCopy = useCallback(async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      if (text.trim().length > 15) {
        triggerActionDonatePrompt('Word Counter');
      }
    } catch {
      // Fallback
    }
  }, [text, triggerActionDonatePrompt]);

  const handleClear = useCallback(() => {
    setText('');
  }, []);

  const handleLoadSample = useCallback(() => {
    setText(SAMPLE_TEXT);
  }, []);

  const handleTransformCase = useCallback(
    (type: 'upper' | 'lower' | 'title') => {
      if (!text) return;
      if (type === 'upper') {
        setText(text.toUpperCase());
      } else if (type === 'lower') {
        setText(text.toLowerCase());
      } else if (type === 'title') {
        const titleCased = text.replace(
          /\w\S*/g,
          (txt) => txt.charAt(0).toUpperCase() + txt.substring(1).toLowerCase()
        );
        setText(titleCased);
      }
    },
    [text]
  );

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      {/* Top Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm transition-all hover:border-brand-500/40">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider mb-1">
            <span>Words</span>
            <FileText className="w-4 h-4 text-brand-500" />
          </div>
          <div className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            {stats.words.toLocaleString()}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm transition-all hover:border-brand-500/40">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider mb-1">
            <span>Characters</span>
            <AlignLeft className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            {stats.charactersWithSpaces.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
            {stats.charactersWithoutSpaces.toLocaleString()} no spaces
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm transition-all hover:border-brand-500/40">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider mb-1">
            <span>Sentences</span>
            <span className="text-xs font-semibold text-indigo-500">. ! ?</span>
          </div>
          <div className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            {stats.sentences.toLocaleString()}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm transition-all hover:border-brand-500/40">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider mb-1">
            <span>Paragraphs</span>
            <span className="text-xs font-semibold text-amber-500">¶</span>
          </div>
          <div className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            {stats.paragraphs.toLocaleString()}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm transition-all hover:border-brand-500/40">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider mb-1">
            <span>Reading</span>
            <Clock className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            {stats.readingTimeMinutes} <span className="text-sm font-normal text-slate-400">min</span>
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
            ~200 wpm
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm transition-all hover:border-brand-500/40">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium uppercase tracking-wider mb-1">
            <span>Speaking</span>
            <Mic className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            {stats.speakingTimeMinutes} <span className="text-sm font-normal text-slate-400">min</span>
          </div>
          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
            ~130 wpm
          </div>
        </div>
      </div>

      {/* Editor Container */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden focus-within:ring-2 focus-within:ring-brand-500/20 focus-within:border-brand-500 transition-all">
        {/* Editor Controls Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-50/80 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={handleLoadSample}
              type="button"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 font-medium transition"
              title="Fill with sample text"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Sample Text
            </button>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <button
              onClick={() => handleTransformCase('upper')}
              disabled={!text}
              type="button"
              className="px-2.5 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition"
            >
              UPPERCASE
            </button>
            <button
              onClick={() => handleTransformCase('lower')}
              disabled={!text}
              type="button"
              className="px-2.5 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition"
            >
              lowercase
            </button>
            <button
              onClick={() => handleTransformCase('title')}
              disabled={!text}
              type="button"
              className="px-2.5 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition"
            >
              Title Case
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => openDonate('Word Counter')}
              type="button"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-200/60 dark:border-amber-800/60 font-medium transition text-xs shadow-2xs"
              title="Support the creator with a coffee"
            >
              <Coffee className="w-3.5 h-3.5 text-amber-500" />
              <span className="hidden sm:inline">Support</span>
            </button>
            <button
              onClick={handleCopy}
              disabled={!text}
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium disabled:opacity-40 disabled:cursor-not-allowed transition shadow-sm"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
            <button
              onClick={handleClear}
              disabled={!text}
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-medium disabled:opacity-40 disabled:cursor-not-allowed transition"
              title="Clear all text"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* Text Input Area */}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type your text here to count words, characters, sentences, and analyze reading time in real-time..."
          rows={14}
          className="w-full p-5 bg-transparent resize-y border-0 focus:outline-none focus:ring-0 text-slate-900 dark:text-slate-100 text-base leading-relaxed placeholder:text-slate-400 dark:placeholder:text-slate-600 font-sans"
        />

        {/* Footer info within editor */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-slate-50/50 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Private & Secure • Your text never leaves your device</span>
          </div>

          <div className="text-slate-400 dark:text-slate-500">
            {text.length > 0 ? `${text.length} characters` : 'Ready to count'}
          </div>
        </div>
      </div>

      {/* Keyword Frequency Breakdown */}
      {stats.topWords.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
            Top Keyword Density
          </h3>
          <div className="flex flex-wrap gap-2">
            {stats.topWords.map((item) => (
              <div
                key={item.word}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-medium"
              >
                <span className="font-semibold">{item.word}</span>
                <span className="text-slate-400 dark:text-slate-500 font-mono">
                  {item.count}× ({item.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
