import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ChatInterface } from '@/components/chat/ChatInterface';
import { getAvailableTools } from '@/lib/registry';
import { buildHomeJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { ToolIcon } from '@/components/ToolIcon';

export const metadata: Metadata = {
  alternates: {
    canonical: 'https://iodye.com/',
  },
};

export default function HomePage() {
  const tools = getAvailableTools();

  return (
    <div className="flex-1 flex flex-col items-center px-4 sm:px-6 py-6 sm:py-10 gap-10">
      <JsonLd data={buildHomeJsonLd()} />

      <div className="w-full flex-1 flex flex-col justify-center items-center">
        <ChatInterface />
      </div>

      {/* Statically rendered tool links for search engine crawlability & quick browsing */}
      <section
        aria-label="Browse all iodye tools"
        className="w-full max-w-4xl pt-6 border-t border-slate-200/70 dark:border-slate-800/70 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Privacy-First Browser Tools ({tools.length})
          </h2>
          <Link
            href="/tools/"
            className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"
          >
            <span>View Full Directory</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {tools.map((tool) => (
            <Link
              key={tool.id}
              href={tool.route}
              className="flex items-center gap-3 p-3 rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/50 hover:border-brand-500/50 hover:bg-white dark:hover:bg-slate-900 transition group"
            >
              <div className="w-8 h-8 rounded-lg bg-brand-500/10 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
                <ToolIcon icon={tool.icon} className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 group-hover:text-brand-600 dark:group-hover:text-brand-400 truncate">
                  {tool.name}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {tool.tagline}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
