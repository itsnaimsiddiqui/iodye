import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import { getAvailableTools } from '@/lib/registry';
import { createToolMetadata, buildToolsHubJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { ToolIcon } from '@/components/ToolIcon';
import { ToolCategory } from '@/types/tool';

const CATEGORY_TITLES: Record<ToolCategory, string> = {
  media: 'Media, Image & PDF Tools',
  converters: 'Document & File Converters',
  text: 'Text & Writing Utilities',
  utilities: 'Everyday Generators & Utilities',
  developer: 'Developer Tools',
  security: 'Security & Privacy Tools',
};

export const metadata = createToolMetadata({
  pageTitle: 'All Free Private Browser Tools Directory',
  description:
    'Browse every zero-upload browser software utility on iodye: CV, resume & wedding biodata maker, PDF & image annotation studio, DOCX/PDF/PPTX file converter, image compressor, screen recorder, favicon maker, QR generator, typing speed test, and word counter.',
  route: '/tools',
  keywords: [
    'iodye tools',
    'free online tools',
    'privacy first browser tools',
    'cv resume wedding biodata maker',
    'no upload pdf tools',
    'online utilities directory',
  ],
});

export default function ToolsDirectoryPage() {
  const tools = getAvailableTools();
  const categories = (Object.keys(CATEGORY_TITLES) as ToolCategory[]).filter((cat) =>
    tools.some((t) => t.category === cat)
  );

  return (
    <div className="min-h-screen py-10 px-4 sm:px-6 lg:px-8">
      <JsonLd data={buildToolsHubJsonLd(tools)} />

      <div className="max-w-5xl mx-auto space-y-10">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to iodye Chat</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{tools.length} Zero-Upload Tools</span>
          </span>
        </div>

        <header className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            All iodye Browser Tools
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            Every tool runs 100% locally in your browser with zero file uploads, zero accounts, and
            zero watermarks. Pick a utility below or describe what you need on the homepage.
          </p>
        </header>

        <div className="space-y-10">
          {categories.map((cat) => {
            const group = tools.filter((t) => t.category === cat);
            return (
              <section key={cat} className="space-y-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {CATEGORY_TITLES[cat]}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {group.map((tool) => (
                    <Link
                      key={tool.id}
                      href={tool.route}
                      className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 hover:border-brand-500/60 hover:shadow-md transition-all flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-brand-500/10 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
                              <ToolIcon icon={tool.icon} className="w-5 h-5" />
                            </div>
                            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                              {tool.name}
                            </h3>
                          </div>
                          {tool.badge && (
                            <span className="text-[10px] font-medium uppercase tracking-wide px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {tool.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                          {tool.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/70 text-xs font-medium text-brand-600 dark:text-brand-400">
                        <span>Open {tool.name}</span>
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
