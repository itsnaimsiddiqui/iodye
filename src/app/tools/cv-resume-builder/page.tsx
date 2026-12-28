import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Briefcase, CheckCircle2, ShieldCheck } from 'lucide-react';
import { CvBuilderStudio } from '@/components/tools/cv-builder/CvBuilderStudio';
import { ToolFullscreenWrapper } from '@/components/tools/ToolFullscreenWrapper';
import { getToolById } from '@/lib/registry';
import { createToolMetadata, TOOL_FAQS, buildToolJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { ToolFaqSection } from '@/components/seo/ToolFaqSection';
import { CV_CATEGORIES, CV_INDUSTRIES } from '@/lib/tools/cv-builder';

export const metadata: Metadata = createToolMetadata({
  pageTitle: 'Free CV, Resume & Wedding Biodata Maker — ATS & Industry Templates',
  description:
    'Create ATS-friendly corporate CVs, law firm & industry resumes, academic CVs, and marriage/wedding biodata privately in your browser. Export crisp vector PDF & editable Word (.docx) with zero signup or watermarks.',
  ogTitle: 'CV, Resume & Wedding Biodata Maker — Corporate, Law & ATS Studio | iodye',
  ogDescription:
    'Build corporate CVs, law firm & 12+ industry resumes, or traditional & modern wedding biodata locally with live ATS scoring and instant PDF/DOCX export.',
  route: '/tools/cv-resume-builder',
  keywords: [
    'cv maker',
    'free cv builder',
    'resume builder online',
    'ats resume maker',
    'wedding biodata maker',
    'marriage biodata generator',
    'biodata format for marriage',
    'corporate cv template',
    'law firm cv maker',
    'legal resume template',
    'academic cv builder',
    'free cv maker pdf docx',
    'no signup resume builder',
    'private biodata maker',
  ],
});

export default function CvResumeBuilderPage() {
  const tool = getToolById('cv-resume-builder');
  const faqs = TOOL_FAQS['cv-resume-builder'] || [];

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      {tool && <JsonLd data={buildToolJsonLd(tool, faqs)} />}

      <div className="max-w-7xl mx-auto space-y-8">
        {/* Breadcrumb & Privacy Pill */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to iodye Chat</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>100% On-Device • Zero Uploads • Vector PDF &amp; DOCX</span>
          </span>
        </div>

        {/* Page Hero Header */}
        <header className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-brand-500/10 dark:bg-brand-500/20 flex items-center justify-center text-brand-600 dark:text-brand-400 shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                CV, Resume &amp; Wedding Biodata Maker
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Craft ATS-optimized corporate CVs, law firm &amp; industry resumes, academic CVs, or
                elegant marriage biodata — privately in your browser.
              </p>
            </div>
          </div>
        </header>

        {/* Interactive Split-Screen Studio */}
        <ToolFullscreenWrapper title="CV, Resume & Wedding Biodata Maker" badge="Split-Screen Studio">
          <CvBuilderStudio />
        </ToolFullscreenWrapper>

        {/* Rich Semantic SEO Content Sections */}
        <section className="pt-10 border-t border-slate-200 dark:border-slate-800 space-y-10 text-sm">
          {/* Categories Overview */}
          <div className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                One Studio for Every CV, Resume &amp; Matrimonial Biodata Category
              </h2>
              <p className="text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
                Most online builders lock you into a single generic resume format and charge a
                subscription just to download a PDF. iodye adapts structure, typography, and export
                formatting across six purpose-built document categories — completely free and private.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {CV_CATEGORIES.map((cat) => (
                <div
                  key={cat.id}
                  className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {cat.name}
                    </h3>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300">
                      {cat.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {cat.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Industries Coverage */}
          <div className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Industry-Specific Resume Intelligence (Law Firms, Tech, Finance, Healthcare &amp; More)
              </h2>
              <p className="text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
                Selecting your target industry automatically renames section headings (such as{' '}
                <em>Representative Matters &amp; Cases</em> and{' '}
                <em>Bar Admissions &amp; Court Enrollments</em> for Law Firms), recommends proven
                action verbs, and scores your draft against real ATS keywords.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {CV_INDUSTRIES.map((ind) => (
                <div
                  key={ind.id}
                  className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-3.5 space-y-1"
                >
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {ind.name}
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    {ind.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Two-Column Practical Guidance */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
            <div className="space-y-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Why Privacy Matters When Building a CV or Marriage Biodata
              </h2>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                A CV or wedding biodata contains your most sensitive personal information: phone
                numbers, home addresses, family member names, salaries, and portrait photographs.
                Unlike cloud resume websites that store and resell candidate profiles, iodye renders
                your PDF, Word (.docx), and JSON backups strictly inside browser memory on your own
                device.
              </p>
              <ul className="space-y-2 pt-1">
                {tool?.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 text-slate-700 dark:text-slate-300"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Best Practices for ATS Resumes &amp; Matrimonial Biodata
              </h2>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                <strong>For Corporate &amp; Law Firm Applications:</strong> Use{' '}
                <em>Executive Classic</em>, <em>Minimalist ATS Clean</em>, or{' '}
                <em>Legal &amp; Academic Serif</em>, quantify achievements with numbers and deal
                sizes, and aim for an ATS Score above 85/100 before exporting to Vector PDF or Word
                (.docx).
              </p>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                <strong>For Wedding / Marriage Biodata:</strong> Choose the{' '}
                <em>Royal Biodata Frame</em> with warm Ivory paper, upload a well-lit portrait photo,
                pick your preferred cultural motif (Classic Floral, Islamic Bismillah, Shubho
                Bibaho, or Clean Minimal), and organize Personal, Education, Family Background, and
                Guardian Contact cleanly on 1–2 A4 pages.
              </p>
            </div>
          </div>
        </section>

        <ToolFaqSection toolName={tool?.name || 'CV, Resume & Biodata Maker'} faqs={faqs} />
      </div>
    </div>
  );
}
