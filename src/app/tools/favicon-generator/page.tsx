import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Shapes, CheckCircle2 } from 'lucide-react';
import { FaviconGenerator } from '@/components/tools/FaviconGenerator';
import { ToolFullscreenWrapper } from '@/components/tools/ToolFullscreenWrapper';
import { getToolById } from '@/lib/registry';
import { createToolMetadata, TOOL_FAQS, buildToolJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { ToolFaqSection } from '@/components/seo/ToolFaqSection';

export const metadata: Metadata = createToolMetadata({
  pageTitle: 'Favicon Generator — Multi-Size ICO, PNG & Web Manifest',
  description:
    'Free, private online favicon generator. Create multi-resolution favicon.ico, Apple Touch icons, Android Chrome PNGs, SVG, and site.webmanifest from any image, text monogram, or emoji.',
  ogTitle: 'Favicon Generator — ICO, PNG & PWA Icons in Seconds | iodye',
  ogDescription:
    'Generate a complete website favicon package (favicon.ico, PNG sizes 16–512px, SVG, and site.webmanifest) privately in your browser.',
  route: '/tools/favicon-generator',
  keywords: [
    'favicon generator',
    'create favicon.ico',
    'png to ico',
    'apple touch icon generator',
    'emoji favicon generator',
    'text favicon maker',
    'site.webmanifest generator',
    'website icon generator',
  ],
});

export default function FaviconGeneratorPage() {
  const tool = getToolById('favicon-generator');
  const faqs = TOOL_FAQS['favicon-generator'] || [];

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
            ICO + ZIP Bundle
          </span>
        </div>

        {/* Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 dark:bg-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400">
              <Shapes className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Favicon Generator
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Generate multi-size favicon.ico, Apple Touch, PWA icons, and HTML tags from any image, text, or emoji.
              </p>
            </div>
          </div>
        </div>

        {/* Favicon Generator Component */}
        <ToolFullscreenWrapper title="Favicon Generator">
          <FaviconGenerator />
        </ToolFullscreenWrapper>

        {/* Informational / SEO Section */}
        <div className="pt-12 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-8 text-sm">
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Everything Included in One ZIP
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Modern websites need more than a single 16×16 file. iodye generates a multi-resolution
              favicon.ico (containing 16px, 32px, and 48px icons), crisp PNGs for Retina tabs,
              180×180 Apple Touch icons, 192px &amp; 512px Android/PWA icons, and a ready-to-use
              site.webmanifest directly in your browser.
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
              How to Install on Your Website
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              1. Click <strong>Download All (.zip)</strong> and extract the files into your site&apos;s
              public or root folder (e.g. <code className="font-mono text-xs">/public</code> in Next.js).
            </p>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              2. Copy the generated <code className="font-mono text-xs">&lt;head&gt;</code> HTML tags
              into your document layout so every desktop browser, mobile home screen, and search
              engine displays your icon crisply.
            </p>
          </div>
        </div>

        <ToolFaqSection toolName={tool?.name || 'Favicon Generator'} faqs={faqs} />
      </div>
    </div>
  );
}
