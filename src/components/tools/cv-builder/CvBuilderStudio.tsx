'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  FileDown,
  FileText,
  Palette,
  User,
  Layers,
  ShieldCheck,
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
  CV_CATEGORIES,
  CV_INDUSTRIES,
  CV_TEMPLATES,
  COLOR_PALETTES,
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
import { BiodataEditorPanel } from './BiodataEditorPanel';
import { CareerContentPanel } from './CareerContentPanel';

const STORAGE_KEY = 'iodye-cv-builder-draft-v1';

type EditorTab = 'profile' | 'content' | 'design' | 'ats';

function IndustryIcon({ id, className = 'w-3.5 h-3.5' }: { id: CvIndustryId; className?: string }) {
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
  const [doc, setDoc] = useState<CvDocument>(() =>
    createSampleDocument('corporate', 'law-firm')
  );
  const [hasCustomEdits, setHasCustomEdits] = useState(false);
  const [activeTab, setActiveTab] = useState<EditorTab>('profile');
  const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit');
  const [zoomMode, setZoomMode] = useState<'fit' | 0.75 | 1>('fit');
  const [previewWidth, setPreviewWidth] = useState(560);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  // Restore saved local draft on client mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = parseCvFromJson(saved);
        if (parsed) {
          setDoc(parsed);
          setHasCustomEdits(true);
        }
      }
    } catch {
      // Ignore storage read errors in private browsing
    } finally {
      setHydrated(true);
    }
  }, []);

  // Auto-save to localStorage (debounced) once hydrated
  useEffect(() => {
    if (!hydrated || !hasCustomEdits) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, serializeCvToJson(doc));
      } catch {
        // Ignore quota errors (e.g., very large photo)
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [doc, hasCustomEdits, hydrated]);

  // Responsive auto-fit zoom measurement for the live A4/Letter preview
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
  }, [mobileView]);

  const updateDoc = useCallback((updater: (prev: CvDocument) => CvDocument) => {
    setDoc((prev) => updater(prev));
    setHasCustomEdits(true);
  }, []);

  const readiness = useMemo(() => analyzeCvReadiness(doc), [doc]);
  const currentCategory = useMemo(() => getCategoryMeta(doc.category), [doc.category]);
  const currentIndustry = useMemo(() => getIndustryMeta(doc.industry), [doc.industry]);
  const isBiodata = doc.category === 'wedding-biodata';

  // Category switch handler
  const handleSelectCategory = (catId: CvCategoryId) => {
    const meta = getCategoryMeta(catId);
    if (!hasCustomEdits) {
      setDoc(createSampleDocument(catId, catId === 'wedding-biodata' ? 'general' : doc.industry));
      showToast(`Loaded ${meta.shortName} studio preset`);
      return;
    }

    // Preserve user content while smartly switching category & recommended template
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
    showToast(`Switched to ${meta.name}`);
  };

  // Industry switch handler
  const handleSelectIndustry = (indId: CvIndustryId) => {
    const meta = getIndustryMeta(indId);
    if (!hasCustomEdits && !isBiodata) {
      setDoc(createSampleDocument(doc.category, indId));
      showToast(`Loaded ${meta.shortName} sample CV`);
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
    showToast(`Adapted headings & ATS keywords for ${meta.shortName}`);
  };

  const handleLoadFreshSample = () => {
    const sample = createSampleDocument(doc.category, doc.industry);
    setDoc(sample);
    setHasCustomEdits(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    showToast(
      isBiodata
        ? 'Loaded fresh Wedding Biodata sample'
        : `Loaded ${currentIndustry.shortName} sample CV`
    );
  };

  // Photo Upload (client-side resized dataURL so localStorage & print stay fast)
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
          showToast('Portrait photo added locally');
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Export 1: Crisp Vector PDF via isolated hidden print iframe (exact colors, selectable ATS text)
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

  // Export 2: Editable Word (.docx)
  const handleExportDocx = () => {
    const bytes = exportCvToDocxBytes(doc);
    const base = sanitizeFilename(
      doc.personal.fullName || (isBiodata ? 'marriage-biodata' : 'resume')
    );
    const suffix = isBiodata ? 'biodata' : 'cv';
    const copy = new Uint8Array(bytes);
    downloadBlob(
      new Blob([copy], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      }),
      `${base}-${suffix}.docx`
    );
    showToast('Downloaded editable Word (.docx)');
  };

  // Export 3: Standalone HTML
  const handleExportHtml = () => {
    const html = buildStandaloneDocumentHtml(doc);
    const base = sanitizeFilename(doc.personal.fullName || 'cv-document');
    downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), `${base}.html`);
    showToast('Downloaded standalone HTML file');
  };

  // Export 4: Copy Plain Text (ATS verification)
  const handleCopyPlainText = async () => {
    try {
      await navigator.clipboard.writeText(generatePlainText(doc));
      setCopiedText(true);
      showToast('Copied clean ATS plain text');
      setTimeout(() => setCopiedText(false), 1800);
    } catch {
      showToast('Clipboard permission unavailable');
    }
  };

  // Export 5: Save / Import JSON Project
  const handleExportJson = () => {
    const base = sanitizeFilename(doc.personal.fullName || 'iodye-cv-backup');
    downloadBlob(
      new Blob([serializeCvToJson(doc)], { type: 'application/json;charset=utf-8' }),
      `${base}-draft.json`
    );
    showToast('Saved private JSON backup');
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
        showToast('Imported saved CV / Biodata draft');
      } else {
        showToast('Invalid JSON draft file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Add missing ATS keyword directly into Skills
  const handleAddKeywordToSkills = (keyword: string) => {
    updateDoc((prev) => {
      if (prev.skills.length === 0) {
        return {
          ...prev,
          skills: [{ id: createUid('sk'), category: 'Core Competencies', items: [keyword] }],
        };
      }
      const groups = [...prev.skills];
      if (!groups[0].items.includes(keyword)) {
        groups[0] = { ...groups[0], items: [...groups[0].items, keyword] };
      }
      return { ...prev, skills: groups };
    });
    showToast(`Added "${keyword}" to Skills`);
  };

  const sheetNaturalWidth = doc.design.pageSize === 'LETTER' ? 816 : 794;
  const sheetNaturalHeight = doc.design.pageSize === 'LETTER' ? 1056 : 1123;
  const effectiveScale =
    zoomMode === 'fit'
      ? Math.min(1, Math.max(0.32, (previewWidth - 28) / sheetNaturalWidth))
      : zoomMode;

  const scoreColorClass =
    readiness.score >= 85
      ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60'
      : readiness.score >= 65
      ? 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/60'
      : 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800/60';

  return (
    <div className="space-y-4">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-xl flex items-center gap-2 animate-slide-up">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* 1. Top Category & Industry Command Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 space-y-3.5 shadow-xs">
        {/* Document Categories */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. Choose Document Category
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLoadFreshSample}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 transition cursor-pointer"
                title="Load realistic sample content for current category & industry"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Load Sample</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ats')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${scoreColorClass}`}
              >
                <Sparkles className="w-3 h-3" />
                <span>
                  {isBiodata ? 'Completeness' : 'ATS Score'}: {readiness.score}/100
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {CV_CATEGORIES.map((cat) => {
              const active = doc.category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between gap-1 ${
                    active
                      ? 'border-brand-500 bg-brand-50/80 dark:bg-brand-950/50 ring-1 ring-brand-500/30'
                      : 'border-slate-200 dark:border-slate-800 hover:border-brand-400/60 bg-slate-50/50 dark:bg-slate-950/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {cat.shortName}
                    </span>
                    {cat.isBiodata && <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0" />}
                  </div>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {cat.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Industry Specialization Bar (for all career categories) */}
        {!isBiodata && (
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                2. Select Your Industry (Adapts Sections, Power Verbs &amp; ATS Keywords)
              </span>
              <span className="hidden sm:inline text-[11px] text-brand-600 dark:text-brand-400 font-medium">
                Active: {currentIndustry.name}
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {CV_INDUSTRIES.map((ind) => {
                const active = doc.industry === ind.id;
                return (
                  <button
                    key={ind.id}
                    type="button"
                    onClick={() => handleSelectIndustry(ind.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border shrink-0 transition cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-brand-400'
                    }`}
                  >
                    <IndustryIcon id={ind.id} className="w-3.5 h-3.5" />
                    <span>{ind.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Export & Actions Bar */}
        <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Export Vector PDF</span>
            </button>

            <button
              type="button"
              onClick={handleExportDocx}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold transition cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Word (.docx)</span>
            </button>

            <button
              type="button"
              onClick={handleExportHtml}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>HTML</span>
            </button>

            <button
              type="button"
              onClick={handleCopyPlainText}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition cursor-pointer"
            >
              {copiedText ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedText ? 'Copied' : 'Copy Text'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              title="Save local JSON backup"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save Draft</span>
            </button>
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              title="Import previously saved JSON draft"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Import</span>
            </button>
            <input
              ref={jsonInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJson}
              className="hidden"
            />
          </div>
        </div>
      </div>

      {/* Mobile Edit / Preview Switcher */}
      <div className="flex lg:hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 gap-1">
        <button
          type="button"
          onClick={() => setMobileView('edit')}
          className={`flex-1 py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
            mobileView === 'edit'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Edit Content</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileView('preview')}
          className={`flex-1 py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
            mobileView === 'preview'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Live Preview</span>
        </button>
      </div>

      {/* 2. Main Split Workspace: Editor Left + Sticky Live Preview Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT PANE: Interactive Editor */}
        <div
          className={`lg:col-span-5 xl:col-span-5 space-y-4 ${
            mobileView === 'preview' ? 'hidden lg:block' : 'block'
          }`}
        >
          {/* Editor Navigation Tabs */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            {[
              { id: 'profile' as EditorTab, label: 'Profile', icon: User },
              { id: 'content' as EditorTab, label: 'Sections', icon: Layers },
              { id: 'design' as EditorTab, label: 'Design', icon: Palette },
              { id: 'ats' as EditorTab, label: isBiodata ? 'Check' : 'ATS', icon: ShieldCheck },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: PROFILE & PHOTO */}
          {activeTab === 'profile' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isBiodata ? 'Candidate Identity & Portrait' : 'Personal & Contact Details'}
                </h2>
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                  Auto-saved locally
                </span>
              </div>

              {/* Photo Uploader */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 flex items-center gap-3.5">
                {doc.personal.photoDataUrl ? (
                  <img
                    src={doc.personal.photoDataUrl}
                    alt="Uploaded portrait"
                    className="w-14 h-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-slate-200/70 dark:bg-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                    <ImagePlus className="w-5 h-5" />
                  </div>
                )}

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[11px] font-semibold cursor-pointer"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{doc.personal.photoDataUrl ? 'Change Photo' : 'Upload Photo'}</span>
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
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Remove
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
                  <div className="flex items-center gap-1 flex-wrap">
                    {(
                      [
                        { id: 'circle', label: 'Circle' },
                        { id: 'rounded', label: 'Square' },
                        { id: 'portrait', label: 'Portrait' },
                        { id: 'hidden', label: 'Hide' },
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
                        className={`px-2 py-0.5 rounded text-[10px] font-medium cursor-pointer ${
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

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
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
                    placeholder="e.g. Barrister Nadia Karim / Arafat Rahman"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    {isBiodata ? 'Profession & City Subtitle' : 'Professional Headline / Target Title'}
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
                        ? 'e.g. Senior Software Architect • Dhaka, Bangladesh'
                        : 'e.g. Senior Corporate Litigation Associate'
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                  />
                </div>

                {!isBiodata && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                          Email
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
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                          Phone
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
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950 text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                          Location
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
                          placeholder="City, Country / Remote"
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                          LinkedIn / Bar / ORCID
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
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                        Website / Portfolio / GitHub (Optional)
                      </label>
                      <input
                        type="text"
                        value={doc.personal.website}
                        onChange={(e) =>
                          updateDoc((prev) => ({
                            ...prev,
                            personal: { ...prev.personal, website: e.target.value },
                          }))
                        }
                        placeholder="yourportfolio.com"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950 text-xs"
                      />
                    </div>
                  </>
                )}

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('content')}
                    className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition cursor-pointer"
                  >
                    Next: Edit {isBiodata ? 'Personal, Family & Contact Details' : 'Experience, Education & Skills'} →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CONTENT SECTIONS */}
          {activeTab === 'content' &&
            (isBiodata ? (
              <BiodataEditorPanel doc={doc} onChange={updateDoc} />
            ) : (
              <CareerContentPanel doc={doc} onChange={updateDoc} />
            ))}

          {/* TAB 3: DESIGN & TEMPLATES */}
          {activeTab === 'design' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 space-y-5">
              {/* Visual Templates */}
              <div className="space-y-2.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Layout Template
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CV_TEMPLATES.map((tpl) => {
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
                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                          active
                            ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/50 ring-1 ring-brand-500/30'
                            : 'border-slate-200 dark:border-slate-800 hover:border-brand-400/50'
                        }`}
                      >
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {tpl.name}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                          {tpl.tagline}
                        </p>
                        <div className="text-[10px] font-medium text-brand-600 dark:text-brand-400 mt-1.5">
                          Best for: {tpl.bestFor}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Accent Color Palette */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Accent Color
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 cursor-pointer">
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
                <div className="grid grid-cols-4 gap-2">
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
                        className={`flex items-center gap-1.5 p-1.5 rounded-lg border text-[11px] transition cursor-pointer ${
                          active
                            ? 'border-slate-900 dark:border-white bg-slate-50 dark:bg-slate-800 font-semibold'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full shrink-0 border border-black/10"
                          style={{ backgroundColor: pal.hex }}
                        />
                        <span className="truncate">{pal.name.split(' ')[1] || pal.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Typography & Paper Tint */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Typography
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'sans', label: 'Modern Sans' },
                        { id: 'serif', label: 'Classic Serif' },
                        { id: 'editorial', label: 'Editorial Mix' },
                        { id: 'technical', label: 'Tech Clean' },
                      ] as Array<{ id: CvFontPairing; label: string }>
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() =>
                          updateDoc((prev) => ({
                            ...prev,
                            design: { ...prev.design, fontPairing: f.id },
                          }))
                        }
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                          doc.design.fontPairing === f.id
                            ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Paper Background
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'white', label: 'White' },
                        { id: 'ivory', label: 'Ivory' },
                        { id: 'warm-gray', label: 'Soft Gray' },
                      ] as Array<{ id: 'white' | 'ivory' | 'warm-gray'; label: string }>
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          updateDoc((prev) => ({
                            ...prev,
                            design: { ...prev.design, paperTint: p.id },
                          }))
                        }
                        className={`px-2 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                          doc.design.paperTint === p.id
                            ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Page Size & Spacing Density */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Paper Size
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['A4', 'LETTER'] as CvPageSize[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() =>
                          updateDoc((prev) => ({
                            ...prev,
                            design: { ...prev.design, pageSize: sz },
                          }))
                        }
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                          doc.design.pageSize === sz
                            ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {sz === 'A4' ? 'A4 (Intl)' : 'US Letter'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Spacing Density
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['compact', 'balanced', 'spacious'] as CvDensity[]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() =>
                          updateDoc((prev) => ({
                            ...prev,
                            design: { ...prev.design, density: d },
                          }))
                        }
                        className={`px-2 py-1.5 rounded-lg border text-xs font-medium capitalize cursor-pointer ${
                          doc.design.density === d
                            ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ATS & READINESS CHECKER */}
          {activeTab === 'ats' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {isBiodata ? 'Wedding Biodata Readiness' : `${currentIndustry.shortName} ATS Readiness`}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {readiness.wordCount} words • Rating: <strong>{readiness.tier}</strong>
                  </p>
                </div>
                <div className={`px-3 py-1.5 rounded-xl border text-lg font-extrabold ${scoreColorClass}`}>
                  {readiness.score}
                  <span className="text-xs font-medium opacity-70">/100</span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-brand-600 transition-all duration-300"
                  style={{ width: `${readiness.score}%` }}
                />
              </div>

              {/* Checklist */}
              <div className="space-y-2">
                {readiness.checks.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-start gap-2.5"
                  >
                    {item.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {item.label}
                      </div>
                      {!item.passed && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.tip}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Industry ATS Keyword Suggestions */}
              {!isBiodata && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Recommended {currentIndustry.shortName} Keywords
                  </div>

                  {readiness.matchedIndustryKeywords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {readiness.matchedIndustryKeywords.map((kw) => (
                        <span
                          key={kw}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-[11px] text-emerald-700 dark:text-emerald-300"
                        >
                          <Check className="w-3 h-3" /> {kw}
                        </span>
                      ))}
                    </div>
                  )}

                  {readiness.missingIndustryKeywords.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] text-slate-500">
                        Click to add relevant missing keywords directly to your Skills:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {readiness.missingIndustryKeywords.map((kw) => (
                          <button
                            key={kw}
                            type="button"
                            onClick={() => handleAddKeywordToSkills(kw)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-brand-600 hover:text-white text-[11px] text-slate-700 dark:text-slate-200 transition cursor-pointer"
                          >
                            <span>+ {kw}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT PANE: Sticky Live Paper Preview */}
        <div
          className={`lg:col-span-7 xl:col-span-7 lg:sticky lg:top-20 space-y-2.5 ${
            mobileView === 'edit' ? 'hidden lg:block' : 'block'
          }`}
        >
          {/* Preview Toolbar */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 text-xs">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="font-semibold">Live Preview</span>
              <span className="hidden sm:inline text-[11px] text-slate-400">
                • {doc.design.pageSize} • {currentCategory.shortName}
              </span>
            </div>

            <div className="flex items-center gap-1">
              {(['fit', 0.75, 1] as Array<'fit' | 0.75 | 1>).map((z) => (
                <button
                  key={String(z)}
                  type="button"
                  onClick={() => setZoomMode(z)}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                    zoomMode === z
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {z === 'fit' ? 'Auto Fit' : `${Math.round(z * 100)}%`}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setFullscreenOpen(true)}
                className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Fullscreen preview"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Scaled Paper Viewport */}
          <div
            ref={previewContainerRef}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-200/70 dark:bg-slate-950/90 p-3.5 overflow-auto max-h-[82vh] flex justify-center"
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

          <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
            Tip: Click <strong>Export Vector PDF</strong> and choose &ldquo;Save as PDF&rdquo; for
            razor-sharp ATS-readable text, exact colors, and zero watermarks.
          </p>
        </div>
      </div>

      {/* Fullscreen Preview Lightbox */}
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
              Full-Size Print Preview ({doc.design.pageSize})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Export PDF
              </button>
              <button
                type="button"
                onClick={() => setFullscreenOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close fullscreen preview"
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
