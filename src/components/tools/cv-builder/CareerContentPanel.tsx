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
  CareerSectionKey,
  DEFAULT_CAREER_SECTION_TITLES,
  getIndustryMeta,
  createUid,
} from '@/lib/tools/cv-builder';

interface CareerContentPanelProps {
  doc: CvDocument;
  onChange: (updater: (prev: CvDocument) => CvDocument) => void;
}

export function CareerContentPanel({ doc, onChange }: CareerContentPanelProps) {
  const [openSection, setOpenSection] = useState<CareerSectionKey | null>('experience');
  const industry = getIndustryMeta(doc.industry);

  const toggleHidden = (key: CareerSectionKey) => {
    onChange((prev) => {
      const isHidden = prev.hiddenSections.includes(key);
      return {
        ...prev,
        hiddenSections: isHidden
          ? prev.hiddenSections.filter((k) => k !== key)
          : [...prev.hiddenSections, key],
      };
    });
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    onChange((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.sectionOrder.length) return prev;
      const order = [...prev.sectionOrder];
      const [item] = order.splice(index, 1);
      order.splice(target, 0, item);
      return { ...prev, sectionOrder: order };
    });
  };

  const updateSectionTitle = (key: CareerSectionKey, newTitle: string) => {
    onChange((prev) => ({
      ...prev,
      sectionTitles: { ...prev.sectionTitles, [key]: newTitle },
    }));
  };

  const getCountLabel = (key: CareerSectionKey): string => {
    switch (key) {
      case 'experience':
        return `${doc.experience.length}`;
      case 'education':
        return `${doc.education.length}`;
      case 'projects':
        return `${doc.projects.length}`;
      case 'skills':
        return `${doc.skills.length}`;
      case 'certifications':
        return `${doc.certifications.length}`;
      case 'languages':
        return `${doc.languages.length}`;
      case 'references':
        return `${doc.references.length}`;
      case 'custom':
        return `${doc.customSections.length}`;
      default:
        return '';
    }
  };

  return (
    <div className="space-y-3">
      {doc.sectionOrder.map((secKey, idx) => {
        const isHidden = doc.hiddenSections.includes(secKey);
        const isOpen = openSection === secKey;
        const label = doc.sectionTitles[secKey] || DEFAULT_CAREER_SECTION_TITLES[secKey];
        const count = getCountLabel(secKey);

        return (
          <div
            key={secKey}
            className={`rounded-xl border transition ${
              isHidden
                ? 'border-dashed border-slate-300 dark:border-slate-700 opacity-60'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60'
            }`}
          >
            {/* Accordion Header */}
            <div className="flex items-center justify-between px-3.5 py-2.5 gap-2">
              <button
                type="button"
                onClick={() => setOpenSection(isOpen ? null : secKey)}
                className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100 flex-1 text-left cursor-pointer min-w-0"
              >
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" />
                )}
                <span className="truncate">{label}</span>
                {count && <span className="text-[10px] font-mono text-slate-400">({count})</span>}
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => moveSection(idx, -1)}
                  disabled={idx === 0}
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                  title="Move section up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(idx, 1)}
                  disabled={idx === doc.sectionOrder.length - 1}
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                  title="Move section down"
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
              <div className="px-3.5 pb-4 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                {/* Rename Section Heading */}
                {secKey !== 'custom' && (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400 shrink-0">Heading:</span>
                    <input
                      type="text"
                      value={label}
                      onChange={(e) => updateSectionTitle(secKey, e.target.value)}
                      className="flex-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-100"
                    />
                  </div>
                )}

                {/* SUMMARY */}
                {secKey === 'summary' && (
                  <div className="space-y-2">
                    <textarea
                      rows={4}
                      value={doc.personal.summary}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          personal: { ...prev.personal, summary: e.target.value },
                        }))
                      }
                      placeholder="Write a crisp 2–4 sentence professional summary tailored to your target role..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                    />
                    <div className="text-[11px] text-slate-400">
                      {doc.personal.summary.trim().length} characters (ideal: 120–450)
                    </div>
                  </div>
                )}

                {/* EXPERIENCE */}
                {secKey === 'experience' && (
                  <div className="space-y-3">
                    {/* Industry Power Verbs & Quick Bullet Helper */}
                    <div className="p-2.5 rounded-lg bg-brand-50/60 dark:bg-brand-950/30 border border-brand-200/60 dark:border-brand-800/40 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-brand-700 dark:text-brand-300">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{industry.shortName} Power Verbs &amp; Bullet Starters</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {industry.actionVerbs.map((verb) => (
                          <button
                            key={verb}
                            type="button"
                            onClick={() => {
                              if (doc.experience.length === 0) return;
                              onChange((prev) => {
                                const list = [...prev.experience];
                                list[0] = {
                                  ...list[0],
                                  bullets: [...list[0].bullets, `${verb} `],
                                };
                                return { ...prev, experience: list };
                              });
                            }}
                            className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-brand-200 dark:border-brand-800 text-[10px] font-medium text-brand-700 dark:text-brand-300 hover:bg-brand-600 hover:text-white transition cursor-pointer"
                            title="Append verb bullet to top experience"
                          >
                            + {verb}
                          </button>
                        ))}
                      </div>
                      {industry.bulletTemplates.length > 0 && doc.experience.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const sample =
                              industry.bulletTemplates[
                                doc.experience[0].bullets.length % industry.bulletTemplates.length
                              ];
                            onChange((prev) => {
                              const list = [...prev.experience];
                              list[0] = {
                                ...list[0],
                                bullets: [...list[0].bullets, sample],
                              };
                              return { ...prev, experience: list };
                            });
                          }}
                          className="text-[11px] font-medium text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
                        >
                          + Insert a quantified {industry.shortName} sample bullet
                        </button>
                      )}
                    </div>

                    {doc.experience.map((exp, eIdx) => (
                      <div
                        key={exp.id}
                        className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-slate-500">
                            Position #{eIdx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onChange((prev) => ({
                                ...prev,
                                experience: prev.experience.filter((e) => e.id !== exp.id),
                              }))
                            }
                            className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded cursor-pointer"
                            aria-label="Remove position"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={exp.role}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                experience: prev.experience.map((item) =>
                                  item.id === exp.id ? { ...item, role: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="Job Title / Role"
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <input
                            type="text"
                            value={exp.organization}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                experience: prev.experience.map((item) =>
                                  item.id === exp.id
                                    ? { ...item, organization: e.target.value }
                                    : item
                                ),
                              }))
                            }
                            placeholder="Company / Law Firm / Hospital"
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <input
                            type="text"
                            value={exp.location}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                experience: prev.experience.map((item) =>
                                  item.id === exp.id ? { ...item, location: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="Location (e.g. London / Remote)"
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={exp.startDate}
                              onChange={(e) =>
                                onChange((prev) => ({
                                  ...prev,
                                  experience: prev.experience.map((item) =>
                                    item.id === exp.id
                                      ? { ...item, startDate: e.target.value }
                                      : item
                                  ),
                                }))
                              }
                              placeholder="Start"
                              className="px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                            />
                            <input
                              type="text"
                              value={exp.current ? 'Present' : exp.endDate}
                              disabled={exp.current}
                              onChange={(e) =>
                                onChange((prev) => ({
                                  ...prev,
                                  experience: prev.experience.map((item) =>
                                    item.id === exp.id ? { ...item, endDate: e.target.value } : item
                                  ),
                                }))
                              }
                              placeholder="End"
                              className="px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs disabled:opacity-60"
                            />
                          </div>
                        </div>

                        <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(exp.current)}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                experience: prev.experience.map((item) =>
                                  item.id === exp.id
                                    ? {
                                        ...item,
                                        current: e.target.checked,
                                        endDate: e.target.checked ? 'Present' : item.endDate,
                                      }
                                    : item
                                ),
                              }))
                            }
                            className="rounded border-slate-300"
                          />
                          <span>Currently working here</span>
                        </label>

                        {/* Bullet Points */}
                        <div className="space-y-1.5 pt-1">
                          <div className="text-[11px] font-medium text-slate-500">
                            Impact Bullet Points
                          </div>
                          {exp.bullets.map((bullet, bIdx) => (
                            <div key={bIdx} className="flex items-start gap-1.5">
                              <textarea
                                rows={2}
                                value={bullet}
                                onChange={(e) =>
                                  onChange((prev) => ({
                                    ...prev,
                                    experience: prev.experience.map((item) =>
                                      item.id === exp.id
                                        ? {
                                            ...item,
                                            bullets: item.bullets.map((b, i) =>
                                              i === bIdx ? e.target.value : b
                                            ),
                                          }
                                        : item
                                    ),
                                  }))
                                }
                                placeholder="Describe measurable achievement..."
                                className="flex-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs resize-y"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  onChange((prev) => ({
                                    ...prev,
                                    experience: prev.experience.map((item) =>
                                      item.id === exp.id
                                        ? {
                                            ...item,
                                            bullets: item.bullets.filter((_, i) => i !== bIdx),
                                          }
                                        : item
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
                                experience: prev.experience.map((item) =>
                                  item.id === exp.id
                                    ? { ...item, bullets: [...item.bullets, ''] }
                                    : item
                                ),
                              }))
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
                          >
                            <Plus className="w-3 h-3" /> Add Bullet Point
                          </button>
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          experience: [
                            ...prev.experience,
                            {
                              id: createUid('exp'),
                              role: '',
                              organization: '',
                              location: '',
                              startDate: 'Jan 2024',
                              endDate: 'Present',
                              current: true,
                              bullets: [''],
                            },
                          ],
                        }))
                      }
                      className="w-full py-2 rounded-lg border border-dashed border-brand-400 text-brand-600 dark:text-brand-400 text-xs font-medium hover:bg-brand-50/50 dark:hover:bg-brand-950/30 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Experience Entry
                    </button>
                  </div>
                )}

                {/* EDUCATION */}
                {secKey === 'education' && (
                  <div className="space-y-3">
                    {doc.education.map((edu) => (
                      <div
                        key={edu.id}
                        className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-2"
                      >
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              onChange((prev) => ({
                                ...prev,
                                education: prev.education.filter((e) => e.id !== edu.id),
                              }))
                            }
                            className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={edu.degree}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                education: prev.education.map((item) =>
                                  item.id === edu.id ? { ...item, degree: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="Degree (e.g. LL.B. / B.Sc. / MBA)"
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <input
                            type="text"
                            value={edu.institution}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                education: prev.education.map((item) =>
                                  item.id === edu.id
                                    ? { ...item, institution: e.target.value }
                                    : item
                                ),
                              }))
                            }
                            placeholder="University / Institution"
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <input
                            type="text"
                            value={edu.location}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                education: prev.education.map((item) =>
                                  item.id === edu.id ? { ...item, location: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="City / Country"
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <input
                            type="text"
                            value={edu.grade || ''}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                education: prev.education.map((item) =>
                                  item.id === edu.id ? { ...item, grade: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="CGPA / Honours (Optional)"
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <input
                            type="text"
                            value={edu.startDate}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                education: prev.education.map((item) =>
                                  item.id === edu.id ? { ...item, startDate: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="Start Year"
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <input
                            type="text"
                            value={edu.endDate}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                education: prev.education.map((item) =>
                                  item.id === edu.id ? { ...item, endDate: e.target.value } : item
                                ),
                              }))
                            }
                            placeholder="End Year"
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                        </div>
                        <input
                          type="text"
                          value={edu.details || ''}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              education: prev.education.map((item) =>
                                item.id === edu.id ? { ...item, details: e.target.value } : item
                              ),
                            }))
                          }
                          placeholder="Thesis, awards, coursework, or honors (optional)"
                          className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                        />
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          education: [
                            ...prev.education,
                            {
                              id: createUid('edu'),
                              degree: '',
                              institution: '',
                              location: '',
                              startDate: '2020',
                              endDate: '2024',
                              grade: '',
                              details: '',
                            },
                          ],
                        }))
                      }
                      className="w-full py-2 rounded-lg border border-dashed border-brand-400 text-brand-600 dark:text-brand-400 text-xs font-medium hover:bg-brand-50/50 dark:hover:bg-brand-950/30 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Education
                    </button>
                  </div>
                )}

                {/* SKILLS */}
                {secKey === 'skills' && (
                  <div className="space-y-3">
                    {doc.skills.map((group) => (
                      <div
                        key={group.id}
                        className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-2"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={group.category}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                skills: prev.skills.map((g) =>
                                  g.id === group.id ? { ...g, category: e.target.value } : g
                                ),
                              }))
                            }
                            placeholder="Skill Group (e.g. Practice Areas / Tech Stack)"
                            className="flex-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onChange((prev) => ({
                                ...prev,
                                skills: prev.skills.filter((g) => g.id !== group.id),
                              }))
                            }
                            className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={group.items.join(', ')}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              skills: prev.skills.map((g) =>
                                g.id === group.id
                                  ? {
                                      ...g,
                                      items: e.target.value
                                        .split(',')
                                        .map((s) => s.trim())
                                        .filter(Boolean),
                                    }
                                  : g
                              ),
                            }))
                          }
                          placeholder="Comma-separated skills (e.g. Corporate M&A, Contract Drafting, Arbitration)"
                          className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                        />
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          skills: [
                            ...prev.skills,
                            { id: createUid('sk'), category: 'Additional Skills', items: [] },
                          ],
                        }))
                      }
                      className="w-full py-2 rounded-lg border border-dashed border-brand-400 text-brand-600 dark:text-brand-400 text-xs font-medium hover:bg-brand-50/50 dark:hover:bg-brand-950/30 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Skill Group
                    </button>
                  </div>
                )}

                {/* PROJECTS / REPRESENTATIVE MATTERS */}
                {secKey === 'projects' && (
                  <div className="space-y-3">
                    {doc.projects.map((proj) => (
                      <div
                        key={proj.id}
                        className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <input
                            type="text"
                            value={proj.name}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                projects: prev.projects.map((p) =>
                                  p.id === proj.id ? { ...p, name: e.target.value } : p
                                ),
                              }))
                            }
                            placeholder="Project / Case / Publication Title"
                            className="flex-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onChange((prev) => ({
                                ...prev,
                                projects: prev.projects.filter((p) => p.id !== proj.id),
                              }))
                            }
                            className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={proj.roleOrContext}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                projects: prev.projects.map((p) =>
                                  p.id === proj.id ? { ...p, roleOrContext: e.target.value } : p
                                ),
                              }))
                            }
                            placeholder="Role / Venue"
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <input
                            type="text"
                            value={proj.date}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                projects: prev.projects.map((p) =>
                                  p.id === proj.id ? { ...p, date: e.target.value } : p
                                ),
                              }))
                            }
                            placeholder="Year"
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <input
                            type="text"
                            value={proj.link || ''}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                projects: prev.projects.map((p) =>
                                  p.id === proj.id ? { ...p, link: e.target.value } : p
                                ),
                              }))
                            }
                            placeholder="URL (optional)"
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={proj.highlights.join('\n')}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              projects: prev.projects.map((p) =>
                                p.id === proj.id
                                  ? { ...p, highlights: e.target.value.split('\n') }
                                  : p
                              ),
                            }))
                          }
                          placeholder="One highlight per line..."
                          className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          projects: [
                            ...prev.projects,
                            {
                              id: createUid('proj'),
                              name: '',
                              roleOrContext: '',
                              date: '2025',
                              highlights: [''],
                            },
                          ],
                        }))
                      }
                      className="w-full py-2 rounded-lg border border-dashed border-brand-400 text-brand-600 dark:text-brand-400 text-xs font-medium hover:bg-brand-50/50 dark:hover:bg-brand-950/30 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add {label} Entry
                    </button>
                  </div>
                )}

                {/* CERTIFICATIONS / BAR ADMISSIONS */}
                {secKey === 'certifications' && (
                  <div className="space-y-2.5">
                    {doc.certifications.map((cert) => (
                      <div
                        key={cert.id}
                        className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-2"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={cert.title}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                certifications: prev.certifications.map((c) =>
                                  c.id === cert.id ? { ...c, title: e.target.value } : c
                                ),
                              }))
                            }
                            placeholder="Certificate / License / Bar Admission"
                            className="flex-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onChange((prev) => ({
                                ...prev,
                                certifications: prev.certifications.filter((c) => c.id !== cert.id),
                              }))
                            }
                            className="p-1 text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={cert.issuer}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                certifications: prev.certifications.map((c) =>
                                  c.id === cert.id ? { ...c, issuer: e.target.value } : c
                                ),
                              }))
                            }
                            placeholder="Issuing Body"
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <input
                            type="text"
                            value={cert.date}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                certifications: prev.certifications.map((c) =>
                                  c.id === cert.id ? { ...c, date: e.target.value } : c
                                ),
                              }))
                            }
                            placeholder="Year"
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          certifications: [
                            ...prev.certifications,
                            { id: createUid('cert'), title: '', issuer: '', date: '2025' },
                          ],
                        }))
                      }
                      className="w-full py-2 rounded-lg border border-dashed border-brand-400 text-brand-600 dark:text-brand-400 text-xs font-medium hover:bg-brand-50/50 dark:hover:bg-brand-950/30 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Credential
                    </button>
                  </div>
                )}

                {/* LANGUAGES */}
                {secKey === 'languages' && (
                  <div className="space-y-2">
                    {doc.languages.map((lang) => (
                      <div key={lang.id} className="grid grid-cols-[1fr_1.2fr_auto] gap-1.5">
                        <input
                          type="text"
                          value={lang.name}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              languages: prev.languages.map((l) =>
                                l.id === lang.id ? { ...l, name: e.target.value } : l
                              ),
                            }))
                          }
                          placeholder="Language"
                          className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                        />
                        <input
                          type="text"
                          value={lang.proficiency}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              languages: prev.languages.map((l) =>
                                l.id === lang.id ? { ...l, proficiency: e.target.value } : l
                              ),
                            }))
                          }
                          placeholder="Proficiency (e.g. Fluent / Native)"
                          className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({
                              ...prev,
                              languages: prev.languages.filter((l) => l.id !== lang.id),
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
                          languages: [
                            ...prev.languages,
                            { id: createUid('lang'), name: '', proficiency: 'Professional' },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Language
                    </button>
                  </div>
                )}

                {/* REFERENCES */}
                {secKey === 'references' && (
                  <div className="space-y-2.5">
                    {doc.references.map((ref) => (
                      <div
                        key={ref.id}
                        className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-2"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={ref.name}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                references: prev.references.map((r) =>
                                  r.id === ref.id ? { ...r, name: e.target.value } : r
                                ),
                              }))
                            }
                            placeholder="Referee Name (or 'Available upon request')"
                            className="flex-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onChange((prev) => ({
                                ...prev,
                                references: prev.references.filter((r) => r.id !== ref.id),
                              }))
                            }
                            className="p-1 text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={ref.title}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                references: prev.references.map((r) =>
                                  r.id === ref.id ? { ...r, title: e.target.value } : r
                                ),
                              }))
                            }
                            placeholder="Title"
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                          <input
                            type="text"
                            value={ref.organization}
                            onChange={(e) =>
                              onChange((prev) => ({
                                ...prev,
                                references: prev.references.map((r) =>
                                  r.id === ref.id ? { ...r, organization: e.target.value } : r
                                ),
                              }))
                            }
                            placeholder="Organization"
                            className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                        </div>
                        <input
                          type="text"
                          value={ref.contact}
                          onChange={(e) =>
                            onChange((prev) => ({
                              ...prev,
                              references: prev.references.map((r) =>
                                r.id === ref.id ? { ...r, contact: e.target.value } : r
                              ),
                            }))
                          }
                          placeholder="Email / Phone / Confidentiality note"
                          className="w-full px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          references: [
                            ...prev.references,
                            {
                              id: createUid('ref'),
                              name: '',
                              title: '',
                              organization: '',
                              contact: '',
                            },
                          ],
                        }))
                      }
                      className="w-full py-2 rounded-lg border border-dashed border-brand-400 text-brand-600 dark:text-brand-400 text-xs font-medium hover:bg-brand-50/50 dark:hover:bg-brand-950/30 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Reference
                    </button>
                  </div>
                )}

                {/* CUSTOM SECTIONS */}
                {secKey === 'custom' && (
                  <div className="space-y-3">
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
                            placeholder="Section Title (e.g. Volunteering, Moot Court, Patents)"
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
                            className="p-1.5 text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {cs.items.map((item) => (
                          <div key={item.id} className="grid grid-cols-[1fr_1.5fr_auto] gap-1.5">
                            <input
                              type="text"
                              value={item.label}
                              onChange={(e) =>
                                onChange((prev) => ({
                                  ...prev,
                                  customSections: prev.customSections.map((s) =>
                                    s.id === cs.id
                                      ? {
                                          ...s,
                                          items: s.items.map((it) =>
                                            it.id === item.id
                                              ? { ...it, label: e.target.value }
                                              : it
                                          ),
                                        }
                                      : s
                                  ),
                                }))
                              }
                              placeholder="Title / Label"
                              className="px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                            />
                            <input
                              type="text"
                              value={item.value}
                              onChange={(e) =>
                                onChange((prev) => ({
                                  ...prev,
                                  customSections: prev.customSections.map((s) =>
                                    s.id === cs.id
                                      ? {
                                          ...s,
                                          items: s.items.map((it) =>
                                            it.id === item.id
                                              ? { ...it, value: e.target.value }
                                              : it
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
                                      ? { ...s, items: s.items.filter((it) => it.id !== item.id) }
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
                                      items: [
                                        ...s.items,
                                        { id: createUid('cf'), label: '', value: '' },
                                      ],
                                    }
                                  : s
                              ),
                            }))
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Add Item
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          hiddenSections: prev.hiddenSections.filter((k) => k !== 'custom'),
                          customSections: [
                            ...prev.customSections,
                            {
                              id: createUid('cs'),
                              title: 'Awards & Extracurriculars',
                              items: [{ id: createUid('cf'), label: 'Honor', value: '' }],
                            },
                          ],
                        }))
                      }
                      className="w-full py-2 rounded-lg border border-dashed border-brand-400 text-brand-600 dark:text-brand-400 text-xs font-medium hover:bg-brand-50/50 dark:hover:bg-brand-950/30 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Custom Section
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
