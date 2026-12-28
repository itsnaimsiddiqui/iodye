import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Keyboard, CheckCircle2 } from 'lucide-react';
import { TypingTest } from '@/components/tools/TypingTest';
import { ToolFullscreenWrapper } from '@/components/tools/ToolFullscreenWrapper';
import { getToolById } from '@/lib/registry';
import { createToolMetadata, TOOL_FAQS, buildToolJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { ToolFaqSection } from '@/components/seo/ToolFaqSection';

export const metadata: Metadata = createToolMetadata({
  pageTitle: 'Typing Speed Test — Free Online WPM & Accuracy Test',
  description:
    'Test and improve your typing speed (WPM), accuracy, and consistency privately in your browser. Practice with common words, quotes, code snippets, or custom text with live WPM graphs and weak-key insights.',
  ogTitle: 'Typing Speed Test — Live WPM, Accuracy & Key Insights | iodye',
  ogDescription:
    'Clean, zero-lag WPM typing test with 15s–120s timed runs, code & quote modes, live speed chart, and weakest-key breakdown.',
  route: '/tools/typing-test',
  keywords: [
    'typing speed test',
    'typing test',
    'wpm test',
    'words per minute test',
    'online typing test',
    'check typing speed',
    'code typing test',
    'touch typing practice',
  ],
});

export default function TypingTestPage() {
  const tool = getToolById('typing-test');
  const faqs = TOOL_FAQS['typing-test'] || [];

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
            Live WPM Chart
          </span>
        </div>

        {/* Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 dark:bg-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400">
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Typing Speed Test
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Measure real-time WPM, accuracy, consistency, and weakest keys — zero lag, zero ads.
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Typing Arena */}
        <ToolFullscreenWrapper title="Typing Speed Test" badge="Distraction-Free Arena">
          <TypingTest />
        </ToolFullscreenWrapper>

        {/* Informational / SEO Section */}
        <div className="pt-10 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-8 text-sm">
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Engineered for True Typing Precision
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Unlike cluttered typing sites covered in ads, iodye measures every keystroke cleanly at
              high precision and tracks both Net WPM and Raw WPM second-by-second. Identify exactly
              which characters slow you down so every minute of practice builds real speed.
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
              How to Improve Your WPM Faster
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              1. <strong>Prioritize 96%+ Accuracy First:</strong> Correcting mistakes costs far more
              time than typing slightly slower with clean rhythm.
            </p>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              2. <strong>Train Weak Keys &amp; Code Syntax:</strong> Check the post-test{' '}
              <em>Keys Needing Practice</em> breakdown and switch to <strong>Quotes</strong> or{' '}
              <strong>Code</strong> mode to master punctuation and brackets.
            </p>
          </div>
        </div>

        <ToolFaqSection toolName={tool?.name || 'Typing Speed Test'} faqs={faqs} />
      </div>
    </div>
  );
}
