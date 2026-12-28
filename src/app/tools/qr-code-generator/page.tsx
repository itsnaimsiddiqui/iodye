import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, QrCode as QrIcon, CheckCircle2 } from 'lucide-react';
import { QrCodeGenerator } from '@/components/tools/QrCodeGenerator';
import { ToolFullscreenWrapper } from '@/components/tools/ToolFullscreenWrapper';
import { getToolById } from '@/lib/registry';
import { createToolMetadata, TOOL_FAQS, buildToolJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { ToolFaqSection } from '@/components/seo/ToolFaqSection';

export const metadata: Metadata = createToolMetadata({
  pageTitle: 'QR Code Generator — Custom PNG & Vector SVG QR Codes',
  description:
    'Generate high-resolution PNG and SVG QR codes for URLs, Wi-Fi networks, emails, and phone numbers. Private and secure with zero tracking.',
  ogTitle: 'QR Code Generator — High-Res PNG & Vector SVG | iodye',
  ogDescription:
    'Fast, customizable QR code generator with live preview and instant download. Private and secure.',
  route: '/tools/qr-code-generator',
  keywords: [
    'qr code generator',
    'free qr code',
    'svg qr code',
    'wifi qr code generator',
    'high resolution qr code',
    'private qr generator',
    'download qr code png',
  ],
});

export default function QrCodeGeneratorPage() {
  const tool = getToolById('qr-code-generator');
  const faqs = TOOL_FAQS['qr-code-generator'] || [];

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
            Instant & High Quality
          </span>
        </div>

        {/* Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 dark:bg-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400">
              <QrIcon className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                QR Code Generator
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Create clean, high-resolution scannable QR codes for links, Wi-Fi, emails, and phone numbers.
              </p>
            </div>
          </div>
        </div>

        {/* QR Code Generator Component */}
        <ToolFullscreenWrapper title="QR Code Generator">
          <QrCodeGenerator />
        </ToolFullscreenWrapper>

        {/* Informational / SEO Section */}
        <div className="pt-12 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-8 text-sm">
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Why use iodye QR Code Generator?
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Unlike many QR code generators that expire your links, display pop-up ads, or redirect users through intermediary tracking domains, iodye creates direct, permanent QR codes that never expire and never track your users.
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
              SVG vs. PNG Format
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Use <strong>SVG</strong> for printing flyers, posters, packaging, and banners because it stays perfectly sharp and crisp at any size.
            </p>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Use <strong>PNG</strong> (up to 1024×1024) for digital presentations, websites, email signatures, and sharing on social media.
            </p>
          </div>
        </div>

        <ToolFaqSection toolName={tool?.name || 'QR Code Generator'} faqs={faqs} />
      </div>
    </div>
  );
}
