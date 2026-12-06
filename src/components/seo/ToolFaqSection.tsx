import React from 'react';
import { HelpCircle } from 'lucide-react';
import { ToolFaqItem } from '@/lib/seo';

interface ToolFaqSectionProps {
  toolName: string;
  faqs: ToolFaqItem[];
}

/**
 * Renders visible accessible FAQ items paired 1:1 with FAQPage JSON-LD schema.
 */
export function ToolFaqSection({ toolName, faqs }: ToolFaqSectionProps) {
  if (!faqs || faqs.length === 0) return null;

  return (
    <section
      aria-labelledby="tool-faq-heading"
      className="pt-8 border-t border-slate-200 dark:border-slate-800 space-y-4"
    >
      <div className="flex items-center gap-2">
        <HelpCircle className="w-4 h-4 text-brand-500" />
        <h2
          id="tool-faq-heading"
          className="text-base font-semibold text-slate-900 dark:text-slate-100"
        >
          Frequently Asked Questions — {toolName}
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {faqs.map((item) => (
          <div
            key={item.question}
            className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 space-y-1.5"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {item.question}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {item.answer}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
