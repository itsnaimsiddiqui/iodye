import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, PenTool, CheckCircle2 } from 'lucide-react';
import { PdfImageAnnotator } from '@/components/tools/PdfImageAnnotator';
import { getToolById } from '@/lib/registry';
import { createToolMetadata, TOOL_FAQS, buildToolJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { ToolFaqSection } from '@/components/seo/ToolFaqSection';

export const metadata: Metadata = createToolMetadata({
  pageTitle: 'PDF Editor & Markup — Edit, Sign, Merge, Split, Stamp & Annotate PDFs',
  description:
    'Free, private online PDF editor and image markup studio. Add styled text, sign documents, whiteout or blur text, apply stamps, search PDFs, merge/split/rotate pages, or overlay pictures and annotate across both locally.',
  ogTitle: 'PDF Editor & Markup Studio — Edit, Sign & Organize PDFs Privately | iodye',
  ogDescription:
    'Edit PDFs & images in your browser with zero paywalls: styled text, signatures, rubber stamps, whiteout/blur, Manage Pages (merge/split/rotate), and overlay images.',
  route: '/tools/pdf-image-annotator',
  keywords: [
    'pdf editor online',
    'edit pdf free',
    'sign pdf online',
    'merge pdf',
    'split pdf',
    'whiteout pdf',
    'pdf annotator',
    'image annotator',
    'add stamp to pdf',
    'blur screenshot online',
  ],
});

export default function PdfImageAnnotatorPage() {
  const tool = getToolById('pdf-image-annotator');
  const faqs = TOOL_FAQS['pdf-image-annotator'] || [];

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      {tool && <JsonLd data={buildToolJsonLd(tool, faqs)} />}
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Breadcrumb & Navigation */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to iodye Chat</span>
          </Link>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/70">
            Edit • Sign • Merge • Split
          </span>
        </div>

        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
              <PenTool className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                PDF Editor &amp; Markup Studio
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Edit PDFs &amp; pictures with text, e-signatures, stamps, whiteout/blur, page merge/split/rotate, and picture overlays — 100% locally.
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Studio */}
        <PdfImageAnnotator />

        {/* Informational / SEO Section */}
        <div className="pt-10 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-8 text-sm">
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              All-In-One PDF Editor Without Uploads or Subscription Paywalls
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Edit documents cleanly inside a unified studio: add formatted text with Helvetica, Georgia, Courier,
              or Times New Roman fonts, sign electronically by drawing, typing, or uploading your signature,
              stamp approvals, whiteout unwanted text, search across every PDF page, and organize pages without uploading anything.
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
              Quick Workflows: Sign, Merge, Split &amp; Overlay Pictures
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              1. <strong>Sign &amp; Whiteout:</strong> Use <strong>Whiteout</strong> to cover old values, type clean updated text, then click <strong>Sign</strong> to draw or type your signature and reuse it anytime.
            </p>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              2. <strong>Merge, Split &amp; Rotate:</strong> Click <strong>Manage Pages</strong> to merge additional PDFs, rotate sideways scans, reorder thumbnails, or split selected pages into a separate PDF.
            </p>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              3. <strong>Overlay Two Pictures:</strong> Click <strong>+ Picture</strong> (or press <code className="font-mono text-xs">Ctrl+V</code>) to stack another screenshot on top and mark arrows or numbered steps across both.
            </p>
          </div>
        </div>

        <ToolFaqSection toolName={tool?.name || 'PDF Editor & Markup'} faqs={faqs} />
      </div>
    </div>
  );
}
