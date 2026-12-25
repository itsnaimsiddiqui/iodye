'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  FileDown,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Upload,
  Download,
  RotateCcw,
  Maximize2,
  X,
  Briefcase,
  Heart,
  GraduationCap,
  Code2,
  Building2,
  Scale,
  Stethoscope,
  Megaphone,
  Ruler,
  PenTool,
  TrendingUp,
  Users,
  Globe,
  Eye,
  Edit3,
  ImagePlus,
  Trash2,
  Printer,
  FolderOpen,
  Plus,
  ChevronDown,
  ChevronUp,
  ArrowUp,
  ArrowDown,
  EyeOff,
} from 'lucide-react';
import {
  CvDocument,
  CvCategoryId,
  CvIndustryId,
  CvTemplateId,
  CvFontPairing,
  CvPageSize,
  CvDensity,
  PhotoShape,
  BiodataMotif,
  CareerSectionKey,
  CV_CATEGORIES,
  CV_INDUSTRIES,
  CV_TEMPLATES,
  COLOR_PALETTES,
  DEFAULT_CAREER_SECTION_TITLES,
  createSampleDocument,
  getCategoryMeta,
  getIndustryMeta,
  getSectionTitlesForIndustry,
  analyzeCvReadiness,
  generatePlainText,
  exportCvToDocxBytes,
  buildStandaloneDocumentHtml,
  serializeCvToJson,
  parseCvFromJson,
  sanitizeFilename,
  createUid,
} from '@/lib/tools/cv-builder';
import { CvPreviewSheet } from './CvPreviewSheet';
import { StepContentEditors } from './StepContentEditors';

const STORAGE_KEY = 'iodye-cv-builder-draft-v1';

type WizardStep = 1 | 2 | 3 | 4 | 5;

const MOTIF_OPTIONS: Array<{ id: BiodataMotif; label: string; preview: string }> = [
  { id: 'ornamental', label: 'Classic Floral', preview: '❖ ✦ ❖' },
  { id: 'bismillah', label: 'Islamic Bismillah', preview: 'بِسْمِ ٱللَّٰهِ' },
  { id: 'auspicious', label: 'Shubho Bibaho', preview: '✦ Auspicious ✦' },
  { id: 'minimal', label: 'Clean Minimal', preview: 'Simple Text' },
];

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition';

function CategoryIcon({ id, className = 'w-5 h-5' }: { id: CvCategoryId; className?: string }) {
  switch (id) {
    case 'wedding-biodata':
      return <Heart className={className} />;
    case 'academic':
      return <GraduationCap className={className} />;
    case 'fresher':
      return <Sparkles className={className} />;
    case 'creative':
      return <PenTool className={className} />;
    case 'resume':
      return <FileText className={className} />;
    default:
      return <Briefcase className={className} />;
  }
}

function IndustryIcon({ id, className = 'w-4 h-4' }: { id: CvIndustryId; className?: string }) {
  switch (id) {
    case 'law-firm':
      return <Scale className={className} />;
    case 'software-tech':
      return <Code2 className={className} />;
    case 'finance-banking':
      return <Building2 className={className} />;
    case 'healthcare-medical':
      return <Stethoscope className={className} />;
    case 'management-consulting':
      return <Briefcase className={className} />;
    case 'marketing-media':
      return <Megaphone className={className} />;
    case 'architecture-engineering':
      return <Ruler className={className} />;
    case 'education-academia':
      return <GraduationCap className={className} />;
    case 'design-creative':
      return <PenTool className={className} />;
    case 'sales-bd':
      return <TrendingUp className={className} />;
    case 'hr-operations':
      return <Users className={className} />;
    default:
      return <Globe className={className} />;
  }
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function CvBuilderStudio() {
  const [step, setStep] = useState<WizardStep>(1);
  const [doc, setDoc] = useState<CvDocument>(() => createSampleDocument('corporate', 'law-firm'));
  const [hasCustomEdits, setHasCustomEdits] = useState(false);
  const [hasSavedDraftBanner, setHasSavedDraftBanner] = useState(false);

  const [mobileShowPreview, setMobileShowPreview] = useState(false);
  const [showAdvancedSections, setShowAdvancedSections] = useState(false);
  const [previewWidth, setPreviewWidth] = useState(540);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const studioTopRef = useRef<HTMLDivElement | null>(null);
  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2600);
  }, []);

  // Restore saved local draft if present
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = parseCvFromJson(saved);
        if (parsed) {
          setDoc(parsed);
          setHasCustomEdits(true);
          setHasSavedDraftBanner(true);
        }
      }
    } catch {
      // Ignore storage access restrictions
    } finally {
      setHydrated(true);
    }
  }, []);

  // Auto-save edits locally
  useEffect(() => {
    if (!hydrated || !hasCustomEdits) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, serializeCvToJson(doc));
      } catch {
        // Ignore quota limits
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [doc, hasCustomEdits, hydrated]);

  // Auto-fit preview scaling
  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0) {
        setPreviewWidth(rect.width);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [step, mobileShowPreview]);

  const goToStep = (next: WizardStep) => {
    setStep(next);
    setMobileShowPreview(false);
    studioTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const updateDoc = useCallback((updater: (prev: CvDocument) => CvDocument) => {
    setDoc((prev) => updater(prev));
    setHasCustomEdits(true);
    setHasSavedDraftBanner(false);
  }, []);

  const readiness = useMemo(() => analyzeCvReadiness(doc), [doc]);
  const currentCategory = useMemo(() => getCategoryMeta(doc.category), [doc.category]);
  const currentIndustry = useMemo(() => getIndustryMeta(doc.industry), [doc.industry]);
  const isBiodata = doc.category === 'wedding-biodata';

  const stepsMeta: Array<{ num: WizardStep; title: string; short: string }> = [
    { num: 1, title: 'Choose Type', short: 'Type' },
    { num: 2, title: isBiodata ? 'Personal Info' : 'Basic Details', short: 'Basics' },
    { num: 3, title: isBiodata ? 'Family & Career' : 'Experience & Skills', short: 'Details' },
    { num: 4, title: 'Design & Style', short: 'Design' },
    { num: 5, title: 'Download', short: 'Download' },
  ];

  // Category selection on Step 1
  const handleSelectCategory = (catId: CvCategoryId) => {
    const meta = getCategoryMeta(catId);
    if (!hasCustomEdits) {
      setDoc(createSampleDocument(catId, catId === 'wedding-biodata' ? 'general' : doc.industry));
      return;
    }
    setDoc((prev) => ({
      ...prev,
      category: catId,
      design: {
        ...prev.design,
        template:
          catId === 'wedding-biodata'
            ? 'royal-biodata'
            : prev.design.template === 'royal-biodata'
            ? meta.recommendedTemplate
            : prev.design.template,
        paperTint: catId === 'wedding-biodata' ? 'ivory' : 'white',
      },
    }));
  };

  // Industry selection on Step 1
  const handleSelectIndustry = (indId: CvIndustryId) => {
    const meta = getIndustryMeta(indId);
    if (!hasCustomEdits && !isBiodata) {
      setDoc(createSampleDocument(doc.category, indId));
      return;
    }
    setDoc((prev) => ({
      ...prev,
      industry: indId,
      sectionTitles: getSectionTitlesForIndustry(indId),
      design: {
        ...prev.design,
        accentColor: meta.recommendedAccent,
      },
    }));
  };

  const handleStartFreshSample = () => {
    setDoc(createSampleDocument(doc.category, doc.industry));
    setHasCustomEdits(false);
    setHasSavedDraftBanner(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    showToast('Loaded clean sample preset');
  };

  // Local portrait photo upload
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const maxSide = 480;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
          updateDoc((prev) => ({
            ...prev,
            personal: { ...prev.personal, photoDataUrl: dataUrl },
            design: {
              ...prev.design,
              photoShape:
                prev.design.photoShape === 'hidden'
                  ? prev.category === 'wedding-biodata'
                    ? 'portrait'
                    : 'circle'
                  : prev.design.photoShape,
            },
          }));
          showToast('Photo added privately');
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Vector PDF Export via hidden iframe
  const handleExportPdf = () => {
    const html = buildStandaloneDocumentHtml(doc);
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(iframe);

    const frameDoc = iframe.contentWindow?.document;
    if (!frameDoc) {
      document.body.removeChild(iframe);
      showToast('Could not open print preview — try downloading HTML.');
      return;
    }

    frameDoc.open();
    frameDoc.write(html);
    frameDoc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => {
          if (iframe.parentNode) document.body.removeChild(iframe);
        }, 1500);
      }
    }, 220);
  };

  const handleExportDocx = () => {
    const bytes = exportCvToDocxBytes(doc);
    const base = sanitizeFilename(
      doc.personal.fullName || (isBiodata ? 'marriage-biodata' : 'resume')
    );
    const copy = new Uint8Array(bytes);
    downloadBlob(
      new Blob([copy], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      }),
      `${base}-${isBiodata ? 'biodata' : 'cv'}.docx`
    );
    showToast('Downloaded Word (.docx)');
  };

  const handleExportHtml = () => {
    const html = buildStandaloneDocumentHtml(doc);
    const base = sanitizeFilename(doc.personal.fullName || 'cv-document');
    downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), `${base}.html`);
    showToast('Downloaded standalone HTML');
  };

  const handleCopyPlainText = async () => {
    try {
      await navigator.clipboard.writeText(generatePlainText(doc));
      setCopiedText(true);
      showToast('Copied clean plain text');
      setTimeout(() => setCopiedText(false), 1800);
    } catch {
      showToast('Clipboard unavailable');
    }
  };

  const handleExportJson = () => {
    const base = sanitizeFilename(doc.personal.fullName || 'iodye-cv-draft');
    downloadBlob(
      new Blob([serializeCvToJson(doc)], { type: 'application/json;charset=utf-8' }),
      `${base}-draft.json`
    );
    showToast('Saved local backup (.json)');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCvFromJson(String(reader.result || ''));
      if (parsed) {
        setDoc(parsed);
        setHasCustomEdits(true);
        setHasSavedDraftBanner(false);
        goToStep(2);
        showToast('Draft restored!');
      } else {
        showToast('Invalid JSON backup file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddKeywordToSkills = (keyword: string) => {
    updateDoc((prev) => {
      if (prev.skills.length === 0) {
        return {
          ...prev,
          skills: [{ id: createUid('sk'), category: 'Core Skills', items: [keyword] }],
        };
      }
      const groups = [...prev.skills];
      if (!groups[0].items.includes(keyword)) {
        groups[0] = { ...groups[0], items: [...groups[0].items, keyword] };
      }
      return { ...prev, skills: groups };
    });
    showToast(`Added "${keyword}" to your Skills`);
  };

  const moveCareerSection = (index: number, delta: -1 | 1) => {
    updateDoc((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.sectionOrder.length) return prev;
      const order = [...prev.sectionOrder];
      const [item] = order.splice(index, 1);
      order.splice(target, 0, item);
      return { ...prev, sectionOrder: order };
    });
  };

  const toggleCareerSectionHidden = (key: CareerSectionKey) => {
    updateDoc((prev) => {
      const hidden = prev.hiddenSections.includes(key);
      return {
        ...prev,
        hiddenSections: hidden
          ? prev.hiddenSections.filter((k) => k !== key)
          : [...prev.hiddenSections, key],
      };
    });
  };

  const sheetNaturalWidth = doc.design.pageSize === 'LETTER' ? 816 : 794;
  const sheetNaturalHeight = doc.design.pageSize === 'LETTER' ? 1056 : 1123;
  const effectiveScale = Math.min(1, Math.max(0.32, (previewWidth - 24) / sheetNaturalWidth));

  // Prioritize relevant templates first so users pick effortlessly
  const orderedTemplates = useMemo(() => {
    if (isBiodata) {
      return [...CV_TEMPLATES].sort((a, b) =>
        a.id === 'royal-biodata' ? -1 : b.id === 'royal-biodata' ? 1 : 0
      );
    }
    return CV_TEMPLATES.filter((t) => t.id !== 'royal-biodata');
  }, [isBiodata]);

  return (
    <div ref={studioTopRef} className="space-y-5 scroll-mt-20">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-xl flex items-center gap-2 animate-slide-up">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* Hidden JSON File Input */}
      <input
        ref={jsonInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleImportJson}
        className="hidden"
      />

      {/* 1. CLEAN 5-STEP PROGRESS BAR */}
      <nav
        aria-label="CV builder steps"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-3 sm:p-4 shadow-xs"
      >
        <ol className="grid grid-cols-5 gap-1.5 sm:gap-3">
          {stepsMeta.map((s) => {
            const isCurrent = step === s.num;
            const isCompleted = step > s.num;
            return (
              <li key={s.num}>
                <button
                  type="button"
                  onClick={() => goToStep(s.num)}
                  className={`w-full flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1.5 sm:gap-2.5 p-2 sm:px-3 sm:py-2 rounded-xl border text-center sm:text-left transition cursor-pointer ${
                    isCurrent
                      ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                      : isCompleted
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 border-emerald-200/80 dark:border-emerald-800/50 hover:border-emerald-400'
                      : 'bg-slate-50/70 dark:bg-slate-950/50 text-slate-500 dark:text-slate-400 border-slate-200/70 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                      isCurrent
                        ? 'bg-white text-brand-600'
                        : isCompleted
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {isCompleted ? <Check className="w-3.5 h-3.5" /> : s.num}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] sm:text-xs font-semibold truncate">
                      <span className="hidden md:inline">{s.title}</span>
                      <span className="md:hidden">{s.short}</span>
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Returning User Saved Draft Banner (only on Step 1) */}
      {step === 1 && hasSavedDraftBanner && (
        <div className="rounded-xl border border-brand-200 dark:border-brand-800/70 bg-brand-50/70 dark:bg-brand-950/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-brand-900 dark:text-brand-100">
            <strong>Saved draft found:</strong> {doc.personal.fullName || 'Untitled'} (
            {currentCategory.shortName})
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setHasSavedDraftBanner(false);
                goToStep(2);
              }}
              className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold cursor-pointer"
            >
              Continue Editing →
            </button>
            <button
              type="button"
              onClick={handleStartFreshSample}
              className="px-3 py-1.5 rounded-lg border border-brand-300 dark:border-brand-700 text-brand-700 dark:text-brand-300 text-xs font-medium hover:bg-white/60 dark:hover:bg-slate-900 cursor-pointer"
            >
              Start Fresh
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* STEP 1: CALM, SIMPLE CATEGORY & INDUSTRY SELECTION                   */}
      {/* ==================================================================== */}
      {step === 1 && (
        <div className="max-w-4xl mx-auto space-y-6">
          {/* 1A: Pick Category */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                Step 1 of 5
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                What would you like to create today?
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Pick a category below — we&apos;ll automatically set up the right layout and sample
                format for you.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {CV_CATEGORIES.map((cat) => {
                const active = doc.category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectCategory(cat.id)}
                    className={`p-4 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-2.5 ${
                      active
                        ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/50 ring-2 ring-brand-500/20 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 hover:border-brand-400/70 bg-slate-50/40 dark:bg-slate-950/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          active
                            ? 'bg-brand-600 text-white'
                            : cat.isBiodata
                            ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <CategoryIcon id={cat.id} className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                        {cat.badge}
                      </span>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {cat.name}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed line-clamp-2">
                        {cat.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1B: Industry Picker (for Career) OR Cultural Style (for Wedding Biodata) */}
          {isBiodata ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Choose a Header Style for Your Wedding Biodata
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Optional traditional or modern greeting at the top of the page.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {MOTIF_OPTIONS.map((opt) => {
                  const active = doc.biodata.motif === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setDoc((prev) => ({
                          ...prev,
                          biodata: { ...prev.biodata, motif: opt.id },
                        }))
                      }
                      className={`p-3.5 rounded-xl border text-center transition cursor-pointer ${
                        active
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 ring-2 ring-brand-500/20'
                          : 'border-slate-200 dark:border-slate-800 hover:border-brand-400 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <div className="text-sm font-semibold truncate">{opt.preview}</div>
                      <div className="text-xs opacity-80 mt-1">{opt.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Select Your Industry
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  We customize section titles (like <em>Representative Matters</em> for Law Firms)
                  and suggest relevant ATS keywords.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {CV_INDUSTRIES.map((ind) => {
                  const active = doc.industry === ind.id;
                  return (
                    <button
                      key={ind.id}
                      type="button"
                      onClick={() => handleSelectIndustry(ind.id)}
                      className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white shadow-xs'
                          : 'bg-slate-50/60 dark:bg-slate-950/40 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-brand-400'
                      }`}
                    >
                      <IndustryIcon id={ind.id} className="w-4 h-4 shrink-0" />
                      <span className="text-xs font-semibold truncate">{ind.shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 1 Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
            >
              <FolderOpen className="w-4 h-4" />
              <span>Have a saved JSON draft? Import it</span>
            </button>

            <button
              type="button"
              onClick={() => goToStep(2)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold shadow-sm transition cursor-pointer"
            >
              <span>Continue: {isBiodata ? 'Personal Info' : 'Basic Details'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* STEPS 2 TO 5: FOCUSED LEFT FORM + LIVE PREVIEW RIGHT                 */}
      {/* ==================================================================== */}
      {step >= 2 && (
        <>
          {/* Mobile Edit / Live Preview Switcher */}
          <div className="flex lg:hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 gap-1">
            <button
              type="button"
              onClick={() => setMobileShowPreview(false)}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                !mobileShowPreview
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Step {step} Form</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileShowPreview(true)}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                mobileShowPreview
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Live Preview</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: ACTIVE STEP FORM */}
            <div
              className={`lg:col-span-6 space-y-5 ${
                mobileShowPreview ? 'hidden lg:block' : 'block'
              }`}
            >
              {/* STEP 2: BASIC DETAILS */}
              {step === 2 && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6 space-y-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                        Step 2 of 5
                      </span>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {isBiodata ? 'Personal Information & Photo' : 'Your Basic Details'}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Changes update your live preview immediately on the right.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleStartFreshSample}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                      title="Reset to sample text"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset
                    </button>
                  </div>

                  {/* Photo Upload Box */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 flex items-center gap-4">
                    {doc.personal.photoDataUrl ? (
                      <img
                        src={doc.personal.photoDataUrl}
                        alt="Portrait preview"
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-slate-200/70 dark:bg-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                        <ImagePlus className="w-6 h-6" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {doc.personal.photoDataUrl ? 'Change Photo' : 'Add Photo (Optional)'}
                          </span>
                        </button>
                        {doc.personal.photoDataUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              updateDoc((prev) => ({
                                ...prev,
                                personal: { ...prev.personal, photoDataUrl: undefined },
                              }))
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs text-rose-500 hover:underline cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove
                          </button>
                        )}
                        <input
                          ref={photoInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {(
                          [
                            { id: 'circle', label: 'Circle' },
                            { id: 'portrait', label: 'Portrait' },
                            { id: 'rounded', label: 'Square' },
                            { id: 'hidden', label: 'No Photo' },
                          ] as Array<{ id: PhotoShape; label: string }>
                        ).map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() =>
                              updateDoc((prev) => ({
                                ...prev,
                                design: { ...prev.design, photoShape: s.id },
                              }))
                            }
                            className={`px-2 py-0.5 rounded-md text-[11px] font-medium cursor-pointer ${
                              doc.design.photoShape === s.id
                                ? 'bg-brand-600 text-white'
                                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Basic Inputs */}
                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={doc.personal.fullName}
                        onChange={(e) =>
                          updateDoc((prev) => ({
                            ...prev,
                            personal: { ...prev.personal, fullName: e.target.value },
                          }))
                        }
                        placeholder={
                          isBiodata ? 'e.g. Arafat Rahman Chowdhury' : 'e.g. Barrister Nadia Karim'
                        }
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {isBiodata ? 'Short Profession & City' : 'Job Title / Headline'}
                      </label>
                      <input
                        type="text"
                        value={doc.personal.headline}
                        onChange={(e) =>
                          updateDoc((prev) => ({
                            ...prev,
                            personal: { ...prev.personal, headline: e.target.value },
                          }))
                        }
                        placeholder={
                          isBiodata
                            ? 'e.g. Software Architect • Dhaka'
                            : 'e.g. Senior Corporate Associate'
                        }
                        className={INPUT_CLASS}
                      />
                    </div>

                    {isBiodata ? (
                      <>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Top Title (English or বাংলা)
                          </label>
                          <input
                            type="text"
                            value={doc.biodata.customHeaderLine}
                            onChange={(e) =>
                              updateDoc((prev) => ({
                                ...prev,
                                biodata: { ...prev.biodata, customHeaderLine: e.target.value },
                              }))
                            }
                            placeholder="MARRIAGE BIODATA / বিবাহের জীবনবৃত্তান্ত"
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Short Introduction (About Me)
                          </label>
                          <textarea
                            rows={3}
                            value={doc.biodata.aboutMe}
                            onChange={(e) =>
                              updateDoc((prev) => ({
                                ...prev,
                                biodata: { ...prev.biodata, aboutMe: e.target.value },
                              }))
                            }
                            className={INPUT_CLASS}
                          />
                        </div>

                        {/* Personal Details Rows right inside Step 2 for Wedding Biodata */}
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                            Personal Details (Age, Height, Religion, Address)
                          </div>
                          {doc.biodata.personalFields.map((field) => (
                            <div
                              key={field.id}
                              className="grid grid-cols-1 sm:grid-cols-[0.9fr_1.4fr_auto] gap-2 items-center"
                            >
                              <input
                                type="text"
                                value={field.label}
                                onChange={(e) =>
                                  updateDoc((prev) => ({
                                    ...prev,
                                    biodata: {
                                      ...prev.biodata,
                                      personalFields: prev.biodata.personalFields.map((f) =>
                                        f.id === field.id ? { ...f, label: e.target.value } : f
                                      ),
                                    },
                                  }))
                                }
                                placeholder="Field"
                                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold"
                              />
                              <input
                                type="text"
                                value={field.value}
                                onChange={(e) =>
                                  updateDoc((prev) => ({
                                    ...prev,
                                    biodata: {
                                      ...prev.biodata,
                                      personalFields: prev.biodata.personalFields.map((f) =>
                                        f.id === field.id ? { ...f, value: e.target.value } : f
                                      ),
                                    },
                                  }))
                                }
                                placeholder="Details"
                                className={INPUT_CLASS}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateDoc((prev) => ({
                                    ...prev,
                                    biodata: {
                                      ...prev.biodata,
                                      personalFields: prev.biodata.personalFields.filter(
                                        (f) => f.id !== field.id
                                      ),
                                    },
                                  }))
                                }
                                className="p-2 text-slate-400 hover:text-rose-500 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              updateDoc((prev) => ({
                                ...prev,
                                biodata: {
                                  ...prev.biodata,
                                  personalFields: [
                                    ...prev.biodata.personalFields,
                                    { id: createUid('pf'), label: '', value: '' },
                                  ],
                                },
                              }))
                            }
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" /> Add Personal Field
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                              Email Address
                            </label>
                            <input
                              type="email"
                              value={doc.personal.email}
                              onChange={(e) =>
                                updateDoc((prev) => ({
                                  ...prev,
                                  personal: { ...prev.personal, email: e.target.value },
                                }))
                              }
                              className={INPUT_CLASS}
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                              Phone Number
                            </label>
                            <input
                              type="text"
                              value={doc.personal.phone}
                              onChange={(e) =>
                                updateDoc((prev) => ({
                                  ...prev,
                                  personal: { ...prev.personal, phone: e.target.value },
                                }))
                              }
                              className={INPUT_CLASS}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                              City / Location
                            </label>
                            <input
                              type="text"
                              value={doc.personal.location}
                              onChange={(e) =>
                                updateDoc((prev) => ({
                                  ...prev,
                                  personal: { ...prev.personal, location: e.target.value },
                                }))
                              }
                              className={INPUT_CLASS}
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                              LinkedIn or Website (Optional)
                            </label>
                            <input
                              type="text"
                              value={doc.personal.linkedin}
                              onChange={(e) =>
                                updateDoc((prev) => ({
                                  ...prev,
                                  personal: { ...prev.personal, linkedin: e.target.value },
                                }))
                              }
                              placeholder="linkedin.com/in/yourname"
                              className={INPUT_CLASS}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Short Professional Summary (2–3 sentences)
                          </label>
                          <textarea
                            rows={3}
                            value={doc.personal.summary}
                            onChange={(e) =>
                              updateDoc((prev) => ({
                                ...prev,
                                personal: { ...prev.personal, summary: e.target.value },
                              }))
                            }
                            placeholder="Summarize your years of experience and key strengths..."
                            className={INPUT_CLASS}
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 3: FOCUSED CONTENT SUB-STEPS */}
              {step === 3 && (
                <div className="space-y-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                      Step 3 of 5
                    </span>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                      {isBiodata
                        ? 'Education, Family & Contact Details'
                        : 'Add Experience, Education & Skills'}
                    </h2>
                  </div>
                  <StepContentEditors doc={doc} onChange={updateDoc} />
                </div>
              )}

              {/* STEP 4: SIMPLE DESIGN & TEMPLATE PICKER */}
              {step === 4 && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6 space-y-6">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                      Step 4 of 5
                    </span>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                      Choose Your Look &amp; Style
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Switch templates and colors freely — your content stays completely safe.
                    </p>
                  </div>

                  {/* Templates */}
                  <div className="space-y-2.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      1. Pick a Template
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {orderedTemplates.map((tpl) => {
                        const active = doc.design.template === tpl.id;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() =>
                              updateDoc((prev) => ({
                                ...prev,
                                design: { ...prev.design, template: tpl.id as CvTemplateId },
                              }))
                            }
                            className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                              active
                                ? 'border-brand-500 bg-brand-50/80 dark:bg-brand-950/50 ring-2 ring-brand-500/20'
                                : 'border-slate-200 dark:border-slate-800 hover:border-brand-400'
                            }`}
                          >
                            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                              {tpl.name}
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {tpl.tagline}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Colors */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        2. Pick an Accent Color
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer">
                        <span>Custom:</span>
                        <input
                          type="color"
                          value={doc.design.accentColor}
                          onChange={(e) =>
                            updateDoc((prev) => ({
                              ...prev,
                              design: { ...prev.design, accentColor: e.target.value },
                            }))
                          }
                          className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {COLOR_PALETTES.map((pal) => {
                        const active =
                          doc.design.accentColor.toLowerCase() === pal.hex.toLowerCase();
                        return (
                          <button
                            key={pal.hex}
                            type="button"
                            onClick={() =>
                              updateDoc((prev) => ({
                                ...prev,
                                design: { ...prev.design, accentColor: pal.hex },
                              }))
                            }
                            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs transition cursor-pointer ${
                              active
                                ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 font-bold'
                                : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                            }`}
                          >
                            <span
                              className="w-4 h-4 rounded-full border border-black/15"
                              style={{ backgroundColor: pal.hex }}
                            />
                            <span>{pal.name.split(' ')[1] || pal.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Font, Page Size & Spacing */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                        Font Style
                      </label>
                      <select
                        value={doc.design.fontPairing}
                        onChange={(e) =>
                          updateDoc((prev) => ({
                            ...prev,
                            design: { ...prev.design, fontPairing: e.target.value as CvFontPairing },
                          }))
                        }
                        className={INPUT_CLASS}
                      >
                        <option value="sans">Modern Sans</option>
                        <option value="editorial">Editorial Mix</option>
                        <option value="serif">Classic Serif</option>
                        <option value="technical">Clean Tech</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                        Paper Size
                      </label>
                      <select
                        value={doc.design.pageSize}
                        onChange={(e) =>
                          updateDoc((prev) => ({
                            ...prev,
                            design: { ...prev.design, pageSize: e.target.value as CvPageSize },
                          }))
                        }
                        className={INPUT_CLASS}
                      >
                        <option value="A4">A4 (Standard)</option>
                        <option value="LETTER">US Letter</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                        Spacing
                      </label>
                      <select
                        value={doc.design.density}
                        onChange={(e) =>
                          updateDoc((prev) => ({
                            ...prev,
                            design: { ...prev.design, density: e.target.value as CvDensity },
                          }))
                        }
                        className={INPUT_CLASS}
                      >
                        <option value="compact">Compact (Fit More)</option>
                        <option value="balanced">Balanced</option>
                        <option value="spacious">Spacious</option>
                      </select>
                    </div>
                  </div>

                  {/* Optional Collapsible Section Order (tucked away for simplicity!) */}
                  {!isBiodata && (
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setShowAdvancedSections((v) => !v)}
                        className="flex items-center justify-between w-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        <span>Optional: Reorder or Hide Sections</span>
                        {showAdvancedSections ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>

                      {showAdvancedSections && (
                        <div className="mt-3 space-y-1.5">
                          {doc.sectionOrder
                            .filter((k) => k !== 'custom')
                            .map((secKey, idx) => {
                              const hidden = doc.hiddenSections.includes(secKey);
                              return (
                                <div
                                  key={secKey}
                                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 text-xs"
                                >
                                  <span className={hidden ? 'line-through text-slate-400' : 'font-medium'}>
                                    {doc.sectionTitles[secKey] ||
                                      DEFAULT_CAREER_SECTION_TITLES[secKey]}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => moveCareerSection(idx, -1)}
                                      disabled={idx === 0}
                                      className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => moveCareerSection(idx, 1)}
                                      disabled={idx === doc.sectionOrder.length - 2}
                                      className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => toggleCareerSectionHidden(secKey)}
                                      className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                                    >
                                      {hidden ? (
                                        <EyeOff className="w-3.5 h-3.5 text-amber-500" />
                                      ) : (
                                        <Eye className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* STEP 5: REVIEW & DOWNLOAD */}
              {step === 5 && (
                <div className="space-y-4">
                  {/* Primary Download Card */}
                  <div className="rounded-2xl border border-brand-200 dark:border-brand-800/70 bg-white dark:bg-slate-900/80 p-5 sm:p-6 space-y-5 shadow-xs">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                          Step 5 of 5 • Ready!
                        </span>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                          Your {currentCategory.shortName} is Ready
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Free, crisp, zero watermarks — exported directly on your device.
                        </p>
                      </div>
                      <div className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-center shrink-0">
                        <div className="text-lg font-extrabold leading-none">{readiness.score}</div>
                        <div className="text-[10px] font-semibold mt-0.5">
                          {isBiodata ? 'Score' : 'ATS Score'}
                        </div>
                      </div>
                    </div>

                    {/* Big Obvious Export Buttons */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={handleExportPdf}
                        className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold shadow-sm transition cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                        <span>Download PDF</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleExportDocx}
                        className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-sm font-bold transition cursor-pointer"
                      >
                        <FileDown className="w-4 h-4" />
                        <span>Download Word (.docx)</span>
                      </button>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/60 px-3 py-2 rounded-lg">
                      <strong>PDF Tip:</strong> In the print window, choose{' '}
                      <strong>&ldquo;Save as PDF&rdquo;</strong> and keep{' '}
                      <em>Background graphics</em> enabled for exact colors and borders.
                    </p>

                    {/* Secondary Export Row */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={handleExportHtml}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" /> HTML File
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyPlainText}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {copiedText ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedText ? 'Copied Text' : 'Copy Plain Text'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleExportJson}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> Save Backup (.json)
                      </button>
                    </div>
                  </div>

                  {/* Quick Quality Checklist & 1-Click Keyword Boost */}
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-3.5">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Quick Quality Check ({readiness.tier})
                    </h3>
                    <div className="space-y-2">
                      {readiness.checks.map((item) => (
                        <div key={item.id} className="flex items-start gap-2.5 text-xs">
                          {item.passed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                          )}
                          <div>
                            <div className="font-semibold text-slate-800 dark:text-slate-100">
                              {item.label}
                            </div>
                            {!item.passed && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {item.tip}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {!isBiodata && readiness.missingIndustryKeywords.length > 0 && (
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                          Boost your {currentIndustry.shortName} ATS score (click to add to Skills):
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {readiness.missingIndustryKeywords.slice(0, 6).map((kw) => (
                            <button
                              key={kw}
                              type="button"
                              onClick={() => handleAddKeywordToSkills(kw)}
                              className="px-2.5 py-1 rounded-lg bg-brand-50 dark:bg-brand-950/50 border border-brand-200 dark:border-brand-800 text-[11px] font-medium text-brand-700 dark:text-brand-300 hover:bg-brand-600 hover:text-white transition cursor-pointer"
                            >
                              + {kw}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* CLEAN BACK / NEXT WIZARD NAVIGATION BAR */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => goToStep((step - 1) as WizardStep)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                {step < 5 ? (
                  <button
                    type="button"
                    onClick={() => goToStep((step + 1) as WizardStep)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
                  >
                    <span>Next: {stepsMeta[step].title}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => goToStep(1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Change Category / Industry</span>
                  </button>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: STICKY LIVE PREVIEW */}
            <div
              className={`lg:col-span-6 lg:sticky lg:top-20 space-y-2.5 ${
                !mobileShowPreview ? 'hidden lg:block' : 'block'
              }`}
            >
              <div className="flex items-center justify-between px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    Live Preview
                  </span>
                  <span className="text-[11px] text-slate-400">({doc.design.pageSize})</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFullscreenOpen(true)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Zoom</span>
                  </button>
                  {step < 5 && (
                    <button
                      type="button"
                      onClick={() => goToStep(5)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      <Printer className="w-3 h-3" />
                      <span>Download</span>
                    </button>
                  )}
                </div>
              </div>

              <div
                ref={previewContainerRef}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-200/70 dark:bg-slate-950/90 p-3 overflow-auto max-h-[80vh] flex justify-center"
              >
                <div
                  style={{
                    width: `${Math.round(sheetNaturalWidth * effectiveScale)}px`,
                    minHeight: `${Math.round(sheetNaturalHeight * effectiveScale)}px`,
                    position: 'relative',
                  }}
                >
                  <div
                    style={{
                      transform: `scale(${effectiveScale})`,
                      transformOrigin: 'top left',
                      width: `${sheetNaturalWidth}px`,
                    }}
                  >
                    <CvPreviewSheet doc={doc} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Fullscreen Zoom Modal */}
      {fullscreenOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center p-4 overflow-auto"
          onClick={() => setFullscreenOpen(false)}
        >
          <div
            className="w-full max-w-4xl flex items-center justify-between mb-4 bg-white dark:bg-slate-900 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              Full-Size Preview ({doc.design.pageSize})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Download PDF
              </button>
              <button
                type="button"
                onClick={() => setFullscreenOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div onClick={(e) => e.stopPropagation()} className="pb-10">
            <CvPreviewSheet doc={doc} />
          </div>
        </div>
      )}
    </div>
  );
}
