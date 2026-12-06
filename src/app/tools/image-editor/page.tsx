import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Crop, CheckCircle2 } from 'lucide-react';
import { ImageEditor } from '@/components/tools/ImageEditor';
import { getToolById } from '@/lib/registry';
import { createToolMetadata, TOOL_FAQS, buildToolJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { ToolFaqSection } from '@/components/seo/ToolFaqSection';

export const metadata: Metadata = createToolMetadata({
  pageTitle: 'Image Editor — Crop, Resize & Compress to Target Size',
  description:
    'Free, private online image editor. Crop with aspect ratios, rotate, adjust tone, convert formats (JPEG, PNG, WebP), and compress to target file sizes like 50KB or 1MB on your device.',
  ogTitle: 'Image Editor — Crop, Rotate & Compress to Target File Size | iodye',
  ogDescription:
    'Fast, private image editor. Crop with preset ratios, rotate, adjust colors, and compress to target file sizes directly on your device.',
  route: '/tools/image-editor',
  keywords: [
    'image editor',
    'photo cropper',
    'image resizer',
    'compress image to 50kb',
    'compress image to 1mb',
    'rotate image online',
    'convert image to webp',
    'private photo editor',
    'target file size image compressor',
  ],
});

export default function ImageEditorPage() {
  const tool = getToolById('image-editor');
  const faqs = TOOL_FAQS['image-editor'] || [];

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
            Crop & Compress
          </span>
        </div>

        {/* Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 dark:bg-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400">
              <Crop className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Image Editor & Compressor
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Crop, rotate, enhance colors, and compress images to your exact target file size right on your device.
              </p>
            </div>
          </div>
        </div>

        {/* Image Editor Component */}
        <ImageEditor />

        {/* Informational / SEO Section */}
        <div className="pt-12 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-8 text-sm">
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Why use iodye Image Editor?
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Unlike cloud-based image tools that upload your personal photos and sensitive documents
              to third-party servers, iodye processes all image modifications directly in your browser.
              Your photos never leave your computer or phone.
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
              Target File Size Optimization
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Many government websites, job portals, and visa applications enforce strict maximum file sizes
              (such as under 50 KB or 1 MB).
            </p>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              iodye uses an intelligent binary-search compression algorithm to automatically optimize quality
              and dimensions so your exported image fits comfortably within your required size limit without
              unnecessary blur.
            </p>
          </div>
        </div>

        <ToolFaqSection toolName={tool?.name || 'Image Editor'} faqs={faqs} />
      </div>
    </div>
  );
}
