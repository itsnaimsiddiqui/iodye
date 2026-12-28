import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Video, CheckCircle2 } from 'lucide-react';
import { ScreenRecorder } from '@/components/tools/ScreenRecorder';
import { ToolFullscreenWrapper } from '@/components/tools/ToolFullscreenWrapper';
import { getToolById } from '@/lib/registry';
import { createToolMetadata, TOOL_FAQS, buildToolJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { ToolFaqSection } from '@/components/seo/ToolFaqSection';

export const metadata: Metadata = createToolMetadata({
  pageTitle: 'Screen Recorder — Record Screen & Audio Without Watermarks',
  description:
    'Free, private online screen recorder. Capture your entire screen, application window, or browser tab in 1080p or 4K with system and microphone audio directly in your browser.',
  ogTitle: 'Screen Recorder — Record Screen & Audio Privately | iodye',
  ogDescription:
    'Capture your screen, window, or browser tab with system and microphone audio directly on your device with zero watermarks or uploads.',
  route: '/tools/screen-recorder',
  keywords: [
    'screen recorder',
    'online screen recorder',
    'free screen recorder no watermark',
    'record screen with audio',
    'browser screen capture',
    'record tab audio',
    'screencast tool',
    'private screen recorder',
  ],
});

export default function ScreenRecorderPage() {
  const tool = getToolById('screen-recorder');
  const faqs = TOOL_FAQS['screen-recorder'] || [];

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
            No Watermark
          </span>
        </div>

        {/* Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 dark:bg-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Screen Recorder
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Record your screen, app window, or browser tab with audio cleanly in your browser — zero watermarks.
              </p>
            </div>
          </div>
        </div>

        {/* Screen Recorder Component */}
        <ToolFullscreenWrapper title="Screen Recorder" allowNativeFullscreen={false}>
          <ScreenRecorder />
        </ToolFullscreenWrapper>

        {/* Informational / SEO Section */}
        <div className="pt-12 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-8 text-sm">
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Why record with iodye?
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Many online recorders require installing browser extensions, adding account logins, or
              uploading your private screen recordings to remote servers. iodye records directly in
              your browser memory using native WebRTC and MediaRecorder APIs—nothing ever leaves your device.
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
              Tips for Clean Audio & Sharp Video
            </h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              When your browser opens the sharing dialog, check &ldquo;Share tab audio&rdquo; or
              &ldquo;Share system audio&rdquo; if you want to capture sound from a meeting, video, or
              presentation alongside your screen.
            </p>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Enable Microphone Narration to mix your voice cleanly with system audio. Once finished,
              preview the recording directly on the page before downloading as WebM or MP4.
            </p>
          </div>
        </div>

        <ToolFaqSection toolName={tool?.name || 'Screen Recorder'} faqs={faqs} />
      </div>
    </div>
  );
}
