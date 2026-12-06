import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, PenTool, CheckCircle2 } from 'lucide-react';
import { PdfImageAnnotator } from '@/components/tools/PdfImageAnnotator';
import { getToolById } from '@/lib/registry';
import { createToolMetadata, TOOL_FAQS, buildToolJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { ToolFaqSection } from '@/components/seo/ToolFaqSection';

export const metadata: Metadata = createToolMetadata({
  pageTitle: 'Annotate & Markup — Edit PDF & Pictures with Shapes & Overlays',
  description:
    'Free, private online PDF & image annotation studio. Draw arrows, rectangles, circles, step callouts, text notes, highlighter, blur sensitive info, or overlay another picture and mark across both — all on your device.',
  ogTitle: 'Annotate & Markup — Visual Feedback Studio for PDF & Pictures | iodye',
  ogDescription:
    'Open multi-page PDFs or images, place overlay pictures on top, add arrows, boxes, numbered step callouts, text, and blur redactions — 100% locally in your browser.',
  route: '/tools/pdf-image-annotator',
  keywords: [
    'pdf annotator',
    'image annotator',
    'markup pdf online',
    'draw on image',
    'screenshot feedback tool',
    'overlay image and annotate',
    'add arrows to pdf',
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
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            PDF &amp; Image Studio
          </span>
        </div>

        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 dark:bg-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400">
              <PenTool className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Annotate &amp; Markup Studio
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Mark up PDFs and pictures with shapes, step callouts, blur redactions, or overlay another image and annotate over both.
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
              Built for Fast Visual Instructions &amp; Design Feedback
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Instead of juggling separate tools to crop screenshots, combine reference pictures, and draw arrows,
              iodye gives you a single non-destructive layered canvas. Every shape, step badge, text card,
              redaction box, and overlaid picture stays editable until you export.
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
              How to Overlay Two Images &amp; Mark Over Both
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              1. Open any PDF page or picture (or paste directly with <code className="font-mono text-xs">Ctrl+V</code> / <code className="font-mono text-xs">Cmd+V</code>).
            </p>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              2. Click <strong>+ Place Picture</strong> (or drag/paste another screenshot) to add a second image on top, resize its corners, and adjust opacity or rounded borders.
            </p>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              3. Use <strong>Arrow</strong>, <strong>Step Callout</strong>, <strong>Box</strong>, or <strong>Text</strong> right across both pictures — then copy to clipboard or export as PDF/PNG.
            </p>
          </div>
        </div>

        <ToolFaqSection toolName={tool?.name || 'Annotate & Markup'} faqs={faqs} />
      </div>
    </div>
  );
}
