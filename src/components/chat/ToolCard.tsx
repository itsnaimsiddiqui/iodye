'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, FileText, QrCode, ShieldCheck, Sparkles, Crop, ArrowLeftRight, Video, Shapes, PenTool } from 'lucide-react';
import { Tool } from '@/types/tool';

interface ToolCardProps {
  tool: Tool;
}

export function ToolCard({ tool }: ToolCardProps) {
  const IconComponent =
    tool.id === 'word-counter'
      ? FileText
      : tool.id === 'qr-code-generator'
      ? QrCode
      : tool.id === 'image-editor'
      ? Crop
      : tool.id === 'file-converter'
      ? ArrowLeftRight
      : tool.id === 'screen-recorder'
      ? Video
      : tool.id === 'favicon-generator'
      ? Shapes
      : tool.id === 'pdf-image-annotator'
      ? PenTool
      : Sparkles;

  return (
    <div className="w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm hover:shadow-md hover:border-brand-500/50 transition-all group">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-brand-500/10 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0 mt-0.5">
            <IconComponent className="w-5 h-5" />
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                {tool.name}
              </h3>
              {tool.badge && (
                <span className="text-[10px] font-medium tracking-wide uppercase px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-200/60 dark:border-brand-800/60">
                  {tool.badge}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 line-clamp-2 max-w-lg">
              {tool.tagline}
            </p>
          </div>
        </div>

        <Link
          href={tool.route}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs sm:text-sm font-semibold transition shadow-xs group-hover:scale-[1.02] shrink-0"
        >
          <span>Open {tool.name}</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/70 flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
        <span>Private & Secure • Instant • No Sign-up Needed</span>
      </div>
    </div>
  );
}
