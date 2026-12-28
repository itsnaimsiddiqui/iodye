import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowLeftRight, CheckCircle2 } from 'lucide-react';
import { FileConverter } from '@/components/tools/FileConverter';
import { ToolFullscreenWrapper } from '@/components/tools/ToolFullscreenWrapper';
import { getToolById } from '@/lib/registry';
import { createToolMetadata, TOOL_FAQS, buildToolJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { ToolFaqSection } from '@/components/seo/ToolFaqSection';

export const metadata: Metadata = createToolMetadata({
  pageTitle: 'File Converter — Word, PDF, PPTX, Excel & Images',
  description:
    'Free, private file and document converter. Safely convert Word (.docx) to PDF, PDF to Word (.docx) or PNG/TXT, PowerPoint (.pptx) to PDF, Excel (.xlsx) to CSV/JSON, and data formats directly on your device.',
  ogTitle: 'File Converter — Word, PDF, PPTX, Excel & Data Conversion | iodye',
  ogDescription:
    'Convert Word (.docx), PDF, PowerPoint (.pptx), Excel (.xlsx), JSON, CSV, YAML, XML, Markdown, HTML, TXT, and images directly on your device.',
  route: '/tools/file-converter',
  keywords: [
    'file converter',
    'doc to pdf',
    'docx to pdf',
    'pdf to doc',
    'pdf to docx',
    'pptx to pdf',
    'xlsx to csv',
    'lossless file converter',
    'json to csv',
    'csv to json',
    'image to pdf',
    'private file converter',
  ],
});

export default function FileConverterPage() {
  const tool = getToolById('file-converter');
  const faqs = TOOL_FAQS['file-converter'] || [];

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
            Lossless
          </span>
        </div>

        {/* Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 dark:bg-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Lossless File Converter
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Convert files cleanly across formats on your device with built-in data integrity verification.
              </p>
            </div>
          </div>
        </div>

        {/* File Converter Component */}
        <ToolFullscreenWrapper title="Lossless File Converter">
          <FileConverter />
        </ToolFullscreenWrapper>

        {/* Informational / SEO Section */}
        <div className="pt-12 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-8 text-sm">
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              How iodye prevents data loss
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Many quick online converters corrupt commas inside CSV quotes, turn nested JSON objects
              into unreadable text, or strip special Unicode characters. iodye parses your data
              strictly, flattens nested fields safely when moving to spreadsheets, and verifies record
              and field counts before letting you download.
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
              Supported Conversions
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Convert documents cleanly across <strong>Word (.docx) → PDF / HTML / Markdown / TXT</strong>,{' '}
              <strong>PDF → Word (.docx) / PNG / JPG / TXT / Markdown</strong>,{' '}
              <strong>PowerPoint (.pptx) → PDF / Markdown / HTML</strong>, and{' '}
              <strong>Excel (.xlsx) → CSV / JSON / YAML / PDF</strong> — all inside your browser.
            </p>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              You can also convert between JSON, CSV, TSV, YAML, XML, Markdown, HTML, and TXT, or
              drop PNG, JPEG, WebP, SVG, GIF, BMP, or AVIF images to export lossless PNG, WebP,
              JPEG, or PDF.
            </p>
          </div>
        </div>

        <ToolFaqSection toolName={tool?.name || 'File Converter'} faqs={faqs} />
      </div>
    </div>
  );
}
