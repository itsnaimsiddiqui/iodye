import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, FileText, CheckCircle2 } from 'lucide-react';
import { WordCounter } from '@/components/tools/WordCounter';
import { ToolFullscreenWrapper } from '@/components/tools/ToolFullscreenWrapper';
import { getToolById } from '@/lib/registry';
import { createToolMetadata, TOOL_FAQS, buildToolJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { ToolFaqSection } from '@/components/seo/ToolFaqSection';

export const metadata: Metadata = createToolMetadata({
  pageTitle: 'Word Counter — Count Words, Characters & Reading Time',
  description:
    'Free, instant, privacy-first online word counter. Measure words, characters (with and without spaces), sentences, paragraphs, reading and speaking time in real-time in your browser.',
  ogTitle: 'Word Counter — Real-Time Text Analyzer | iodye',
  ogDescription:
    'Analyze words, characters, sentences, paragraphs, and reading time in real-time. Private, on-device processing.',
  route: '/tools/word-counter',
  keywords: [
    'word counter',
    'character count',
    'sentence counter',
    'paragraph counter',
    'reading time calculator',
    'wordcount online',
    'essay word counter',
    'private word counter',
  ],
});

export default function WordCounterPage() {
  const tool = getToolById('word-counter');
  const faqs = TOOL_FAQS['word-counter'] || [];

  return (
    <div className="min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      {tool && <JsonLd data={buildToolJsonLd(tool, faqs)} />}
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Breadcrumb & Navigation */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to iodye Chat</span>
          </Link>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            Private & Instant
          </span>
        </div>

        {/* Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 dark:bg-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Word Counter
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Accurate, instantaneous text statistics that stay completely private on your device.
              </p>
            </div>
          </div>
        </div>

        {/* Word Counter Component */}
        <ToolFullscreenWrapper title="Word Counter">
          <WordCounter />
        </ToolFullscreenWrapper>

        {/* Informational / SEO Section */}
        <div className="pt-12 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-8 text-sm">
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Why use iodye Word Counter?
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Most online word counters send your text across the internet to remote servers.
              iodye runs directly on your computer or phone, meaning none of your personal
              drafts, articles, homework, or private documents ever leave your device.
            </p>
            <ul className="space-y-2 pt-1">
              {tool?.features.map((feature) => (
                <li key={feature} className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Reading & Speaking Calculations
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Standard reading time is calculated at an average pace of 200 words per minute (WPM),
              which reflects typical adult reading speed for comprehension.
            </p>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Speaking time is estimated at 130 words per minute, optimal for public speeches, podcasts,
              video scripts, and presentations.
            </p>
          </div>
        </div>

        <ToolFaqSection toolName={tool?.name || 'Word Counter'} faqs={faqs} />
      </div>
    </div>
  );
}
