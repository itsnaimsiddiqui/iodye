'use client';

import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import {
  CvDocument,
  BiodataSectionKey,
  BiodataMotif,
  CustomFieldPair,
  BIODATA_SECTION_LABELS,
  createUid,
} from '@/lib/tools/cv-builder';

interface BiodataEditorPanelProps {
  doc: CvDocument;
  onChange: (updater: (prev: CvDocument) => CvDocument) => void;
}

const MOTIF_OPTIONS: Array<{ id: BiodataMotif; label: string; preview: string }> = [
  { id: 'ornamental', label: 'Classic Floral', preview: '❖ ✦ ❖' },
  { id: 'bismillah', label: 'Islamic Bismillah', preview: 'بِسْمِ ٱللَّٰهِ' },
  { id: 'auspicious', label: 'Shubho Bibaho', preview: '✦ Auspicious ✦' },
  { id: 'minimal', label: 'Clean Minimal', preview: 'None' },
];

export function BiodataEditorPanel({ doc, onChange }: BiodataEditorPanelProps) {
  const [openSection, setOpenSection] = useState<BiodataSectionKey | null>('personal');

  const getFieldsForSection = (key: BiodataSectionKey): CustomFieldPair[] => {
    switch (key) {
      case 'personal':
        return doc.biodata.personalFields;
      case 'educationCareer':
        return doc.biodata.educationCareerFields;
      case 'family':
        return doc.biodata.familyFields;
      case 'partnerPreferences':
        return doc.biodata.partnerPreferenceFields;
      case 'guardianContact':
        return doc.biodata.guardianContactFields;
      default:
        return [];
    }
  };

  const setFieldsForSection = (
    key: BiodataSectionKey,
    updater: (list: CustomFieldPair[]) => CustomFieldPair[]
  ) => {
    onChange((prev) => {
      const next = { ...prev.biodata };
      if (key === 'personal') next.personalFields = updater(prev.biodata.personalFields);
      else if (key === 'educationCareer')
        next.educationCareerFields = updater(prev.biodata.educationCareerFields);
      else if (key === 'family') next.familyFields = updater(prev.biodata.familyFields);
      else if (key === 'partnerPreferences')
        next.partnerPreferenceFields = updater(prev.biodata.partnerPreferenceFields);
      else if (key === 'guardianContact')
        next.guardianContactFields = updater(prev.biodata.guardianContactFields);
      return { ...prev, biodata: next };
    });
  };

  const toggleHidden = (key: BiodataSectionKey) => {
    onChange((prev) => {
      const isHidden = prev.hiddenBiodataSections.includes(key);
      return {
        ...prev,
        hiddenBiodataSections: isHidden
          ? prev.hiddenBiodataSections.filter((k) => k !== key)
          : [...prev.hiddenBiodataSections, key],
      };
    });
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    onChange((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.biodataSectionOrder.length) return prev;
      const order = [...prev.biodataSectionOrder];
      const [item] = order.splice(index, 1);
      order.splice(target, 0, item);
      return { ...prev, biodataSectionOrder: order };
    });
  };

  return (
    <div className="space-y-4">
      {/* Header Motif & Title Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Matrimonial Header Style &amp; Cultural Motif</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {MOTIF_OPTIONS.map((opt) => {
            const active = doc.biodata.motif === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    biodata: { ...prev.biodata, motif: opt.id },
                  }))
                }
                className={`p-2 rounded-lg border text-center transition cursor-pointer ${
                  active
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-600 dark:text-slate-300'
                }`}
              >
                <div className="text-xs font-semibold truncate">{opt.preview}</div>
                <div className="text-[10px] opacity-80 mt-0.5">{opt.label}</div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 pt-1">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Document Header Title (Supports English, বাংলা, Arabic, etc.)
            </label>
            <input
              type="text"
              value={doc.biodata.customHeaderLine}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  biodata: { ...prev.biodata, customHeaderLine: e.target.value },
                }))
              }
              placeholder="e.g. MARRIAGE BIODATA or বিবাহের জীবনবৃত্তান্ত"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Short Introduction / About Me
            </label>
            <textarea
              rows={2}
              value={doc.biodata.aboutMe}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  biodata: { ...prev.biodata, aboutMe: e.target.value },
                }))
              }
              placeholder="Write 2–3 polite lines about personality, family values, and lifestyle..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30 resize-y"
            />
          </div>
        </div>
      </div>

      {/* Ordered Editable Matrimonial Sections */}
      {doc.biodataSectionOrder.map((secKey, idx) => {
        const isHidden = doc.hiddenBiodataSections.includes(secKey);
        const isOpen = openSection === secKey;

        if (secKey === 'custom') {
          return (
            <div
              key={secKey}
              className={`rounded-xl border transition ${
                isHidden
                  ? 'border-dashed border-slate-300 dark:border-slate-700 opacity-60'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center justify-between px-3.5 py-2.5 gap-2">
                <button
                  type="button"
                  onClick={() => setOpenSection(isOpen ? null : secKey)}
                  className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100 flex-1 text-left cursor-pointer"
                >
                  {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  <span>Custom Matrimonial Sections ({doc.customSections.length})</span>
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveSection(idx, -1)}
                    disabled={idx === 0}
                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    title="Move up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, 1)}
                    disabled={idx === doc.biodataSectionOrder.length - 1}
                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    title="Move down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleHidden(secKey)}
                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    title={isHidden ? 'Show section' : 'Hide section'}
                  >
                    {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="px-3.5 pb-3.5 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  {doc.customSections.map((cs) => (
                    <div
                      key={cs.id}
                      className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={cs.title}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              customSections: prev.customSections.map((s) =>
                                s.id === cs.id ? { ...s, title: e.target.value } : s
                              ),
                            }))
                          }
                          placeholder="Section Title (e.g., Maternal Family / Property)"
                          className="flex-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({
                              ...prev,
                              customSections: prev.customSections.filter((s) => s.id !== cs.id),
                            }))
                          }
                          className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {cs.items.map((row) => (
                        <div key={row.id} className="grid grid-cols-[1fr_1.4fr_auto] gap-1.5">
                          <input
                            type="text"
                            value={row.label}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                customSections: prev.customSections.map((s) =>
                                  s.id === cs.id
                                    ? {
                                        ...s,
                                        items: s.items.map((it) =>
                                          it.id === row.id ? { ...it, label: e.target.value } : it
                                        ),
                                      }
                                    : s
                                ),
                              }))
                            }
                            placeholder="Label"
                            className="px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <input
                            type="text"
                            value={row.value}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                customSections: prev.customSections.map((s) =>
                                  s.id === cs.id
                                    ? {
                                        ...s,
                                        items: s.items.map((it) =>
                                          it.id === row.id ? { ...it, value: e.target.value } : it
                                        ),
                                      }
                                    : s
                                ),
                              }))
                            }
                            placeholder="Details"
                            className="px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onChange((prev) => ({
                                ...prev,
                                customSections: prev.customSections.map((s) =>
                                  s.id === cs.id
                                    ? { ...s, items: s.items.filter((it) => it.id !== row.id) }
                                    : s
                                ),
                              }))
                            }
                            className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            customSections: prev.customSections.map((s) =>
                              s.id === cs.id
                                ? {
                                    ...s,
                                    items: [...s.items, { id: createUid('cf'), label: '', value: '' }],
                                  }
                                : s
                            ),
                          }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> Add Field Row
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        hiddenBiodataSections: prev.hiddenBiodataSections.filter((k) => k !== 'custom'),
                        customSections: [
                          ...prev.customSections,
                          {
                            id: createUid('cs'),
                            title: 'Extended Family / References',
                            items: [{ id: createUid('cf'), label: 'Maternal Uncle', value: '' }],
                          },
                        ],
                      }))
                    }
                    className="w-full py-2 rounded-lg border border-dashed border-brand-400 text-brand-600 dark:text-brand-400 text-xs font-medium hover:bg-brand-50/50 dark:hover:bg-brand-950/30 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Custom Biodata Section
                  </button>
                </div>
              )}
            </div>
          );
        }

        const fields = getFieldsForSection(secKey);

        return (
          <div
            key={secKey}
            className={`rounded-xl border transition ${
              isHidden
                ? 'border-dashed border-slate-300 dark:border-slate-700 opacity-60'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60'
            }`}
          >
            <div className="flex items-center justify-between px-3.5 py-2.5 gap-2">
              <button
                type="button"
                onClick={() => setOpenSection(isOpen ? null : secKey)}
                className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100 flex-1 text-left cursor-pointer"
              >
                {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                <span>{BIODATA_SECTION_LABELS[secKey]}</span>
                <span className="text-[10px] font-mono text-slate-400">({fields.length})</span>
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveSection(idx, -1)}
                  disabled={idx === 0}
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                  title="Move up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(idx, 1)}
                  disabled={idx === doc.biodataSectionOrder.length - 1}
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                  title="Move down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleHidden(secKey)}
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  title={isHidden ? 'Show section' : 'Hide section'}
                >
                  {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {isOpen && (
              <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                {fields.map((field) => (
                  <div key={field.id} className="grid grid-cols-[1fr_1.45fr_auto] gap-1.5 items-center">
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) =>
                        setFieldsForSection(secKey, (list) =>
                          list.map((f) => (f.id === field.id ? { ...f, label: e.target.value } : f))
                        )
                      }
                      placeholder="Label"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs font-medium text-slate-700 dark:text-slate-200"
                    />
                    <input
                      type="text"
                      value={field.value}
                      onChange={(e) =>
                        setFieldsForSection(secKey, (list) =>
                          list.map((f) => (f.id === field.id ? { ...f, value: e.target.value } : f))
                        )
                      }
                      placeholder="Value"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFieldsForSection(secKey, (list) => list.filter((f) => f.id !== field.id))
                      }
                      className="p-1.5 text-slate-400 hover:text-rose-500 rounded cursor-pointer"
                      aria-label="Remove row"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() =>
                    setFieldsForSection(secKey, (list) => [
                      ...list,
                      { id: createUid('bd'), label: '', value: '' },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline pt-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Field to {BIODATA_SECTION_LABELS[secKey]}</span>
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
