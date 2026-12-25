'use client';

import React, { useState } from 'react';
import { Plus, Trash2, Sparkles, Eye, EyeOff } from 'lucide-react';
import {
  CvDocument,
  BiodataSectionKey,
  CustomFieldPair,
  DEFAULT_CAREER_SECTION_TITLES,
  BIODATA_SECTION_LABELS,
  getIndustryMeta,
  createUid,
} from '@/lib/tools/cv-builder';

interface StepContentEditorsProps {
  doc: CvDocument;
  onChange: (updater: (prev: CvDocument) => CvDocument) => void;
}

type CareerSubTab = 'experience' | 'education' | 'skills' | 'extras';
type BiodataSubTab = 'educationCareer' | 'family' | 'partnerPreferences' | 'guardianContact';

const INPUT_CLASS =
  'w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition';

export function StepContentEditors({ doc, onChange }: StepContentEditorsProps) {
  const isBiodata = doc.category === 'wedding-biodata';
  const [careerTab, setCareerTab] = useState<CareerSubTab>('experience');
  const [biodataTab, setBiodataTab] = useState<BiodataSubTab>('educationCareer');

  const industry = getIndustryMeta(doc.industry);

  /* ---------------------------------------------------------------------- */
  /*                     WEDDING / MARRIAGE BIODATA MODE                    */
  /* ---------------------------------------------------------------------- */
  if (isBiodata) {
    const subTabs: Array<{ id: BiodataSubTab; label: string; short: string }> = [
      { id: 'educationCareer', label: 'Education & Career', short: '1. Career' },
      { id: 'family', label: 'Family Background', short: '2. Family' },
      { id: 'partnerPreferences', label: 'Partner Preferences', short: '3. Preferences' },
      { id: 'guardianContact', label: 'Guardian Contact', short: '4. Contact' },
    ];

    const getFields = (key: BiodataSubTab): CustomFieldPair[] => {
      if (key === 'educationCareer') return doc.biodata.educationCareerFields;
      if (key === 'family') return doc.biodata.familyFields;
      if (key === 'partnerPreferences') return doc.biodata.partnerPreferenceFields;
      return doc.biodata.guardianContactFields;
    };

    const setFields = (
      key: BiodataSubTab,
      updater: (list: CustomFieldPair[]) => CustomFieldPair[]
    ) => {
      onChange((prev) => {
        const next = { ...prev.biodata };
        if (key === 'educationCareer')
          next.educationCareerFields = updater(prev.biodata.educationCareerFields);
        else if (key === 'family') next.familyFields = updater(prev.biodata.familyFields);
        else if (key === 'partnerPreferences')
          next.partnerPreferenceFields = updater(prev.biodata.partnerPreferenceFields);
        else next.guardianContactFields = updater(prev.biodata.guardianContactFields);
        return { ...prev, biodata: next };
      });
    };

    const isHidden = doc.hiddenBiodataSections.includes(biodataTab as BiodataSectionKey);
    const toggleHideSection = () => {
      onChange((prev) => ({
        ...prev,
        hiddenBiodataSections: isHidden
          ? prev.hiddenBiodataSections.filter((k) => k !== biodataTab)
          : [...prev.hiddenBiodataSections, biodataTab],
      }));
    };

    const activeFields = getFields(biodataTab);
    const currentIdx = subTabs.findIndex((t) => t.id === biodataTab);

    return (
      <div className="space-y-4">
        {/* Clean Sub-step Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {subTabs.map((t) => {
            const active = biodataTab === t.id;
            const hidden = doc.hiddenBiodataSections.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setBiodataTab(t.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border shrink-0 transition cursor-pointer ${
                  active
                    ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                    : hidden
                    ? 'bg-slate-50 dark:bg-slate-900/40 text-slate-400 border-dashed border-slate-300 dark:border-slate-700'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-brand-400'
                }`}
              >
                {t.short}
              </button>
            );
          })}
        </div>

        {/* Focused Section Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {BIODATA_SECTION_LABELS[biodataTab]}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Edit any label or detail below, or remove rows you don&apos;t want to share.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleHideSection}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                isHidden
                  ? 'border-amber-300 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{isHidden ? 'Hidden (Click to Show)' : 'Hide Section'}</span>
            </button>
          </div>

          {isHidden ? (
            <div className="py-6 text-center rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              This section is hidden from your biodata. Click &ldquo;Show&rdquo; above anytime to
              include it.
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeFields.map((field) => (
                <div
                  key={field.id}
                  className="grid grid-cols-1 sm:grid-cols-[0.9fr_1.4fr_auto] gap-2 items-center p-2.5 sm:p-0 rounded-xl bg-slate-50/70 sm:bg-transparent dark:bg-slate-950/40 sm:dark:bg-transparent"
                >
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) =>
                      setFields(biodataTab, (list) =>
                        list.map((f) => (f.id === field.id ? { ...f, label: e.target.value } : f))
                      )
                    }
                    placeholder="Field name"
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                  />
                  <input
                    type="text"
                    value={field.value}
                    onChange={(e) =>
                      setFields(biodataTab, (list) =>
                        list.map((f) => (f.id === field.id ? { ...f, value: e.target.value } : f))
                      )
                    }
                    placeholder="Enter detail..."
                    className={INPUT_CLASS}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setFields(biodataTab, (list) => list.filter((f) => f.id !== field.id))
                    }
                    className="p-2 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer justify-self-end"
                    title="Delete row"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              <div className="flex items-center justify-between pt-2 flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setFields(biodataTab, (list) => [
                      ...list,
                      { id: createUid('bd'), label: '', value: '' },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-brand-400 text-brand-600 dark:text-brand-400 text-xs font-semibold hover:bg-brand-50/50 dark:hover:bg-brand-950/30 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Another Row</span>
                </button>

                {currentIdx < subTabs.length - 1 && (
                  <button
                    type="button"
                    onClick={() => setBiodataTab(subTabs[currentIdx + 1].id)}
                    className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
                  >
                    Next: {subTabs[currentIdx + 1].label} →
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ---------------------------------------------------------------------- */
  /*                      CAREER CV / RESUME MODE                           */
  /* ---------------------------------------------------------------------- */
  const expTitle = doc.sectionTitles.experience || DEFAULT_CAREER_SECTION_TITLES.experience;
  const eduTitle = doc.sectionTitles.education || DEFAULT_CAREER_SECTION_TITLES.education;
  const skillTitle = doc.sectionTitles.skills || DEFAULT_CAREER_SECTION_TITLES.skills;
  const projTitle = doc.sectionTitles.projects || DEFAULT_CAREER_SECTION_TITLES.projects;
  const certTitle =
    doc.sectionTitles.certifications || DEFAULT_CAREER_SECTION_TITLES.certifications;

  const careerTabs: Array<{ id: CareerSubTab; label: string; count?: number }> = [
    { id: 'experience', label: '1. Experience', count: doc.experience.length },
    { id: 'education', label: '2. Education', count: doc.education.length },
    { id: 'skills', label: '3. Skills', count: doc.skills.length },
    {
      id: 'extras',
      label: '4. More (Cases, Licenses)',
      count: doc.projects.length + doc.certifications.length + doc.languages.length,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Focused Sub-step Selector */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {careerTabs.map((t) => {
          const active = careerTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setCareerTab(t.id)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border shrink-0 transition cursor-pointer inline-flex items-center gap-1.5 ${
                active
                  ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-brand-400'
              }`}
            >
              <span>{t.label}</span>
              {typeof t.count === 'number' && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* SUB-TAB 1: EXPERIENCE */}
      {careerTab === 'experience' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{expTitle}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                List your recent jobs, internships, or clerkships (newest first).
              </p>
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
                    list[0] = { ...list[0], bullets: [...list[0].bullets, sample] };
                    return { ...prev, experience: list };
                  });
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-brand-50 dark:bg-brand-950/50 border border-brand-200/70 dark:border-brand-800/60 text-brand-700 dark:text-brand-300 text-xs font-semibold hover:bg-brand-100 dark:hover:bg-brand-900/50 transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>+ Add {industry.shortName} Example Bullet</span>
              </button>
            )}
          </div>

          <div className="space-y-4">
            {doc.experience.map((exp, idx) => (
              <div
                key={exp.id}
                className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Role #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        experience: prev.experience.filter((e) => e.id !== exp.id),
                      }))
                    }
                    className="inline-flex items-center gap-1 text-xs text-rose-500 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Job Title / Role
                    </label>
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
                      placeholder="e.g. Senior Associate / Software Engineer"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Company / Firm / Organization
                    </label>
                    <input
                      type="text"
                      value={exp.organization}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          experience: prev.experience.map((item) =>
                            item.id === exp.id ? { ...item, organization: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="e.g. Sterling & Partners LLP"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Location
                    </label>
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
                      placeholder="e.g. Dhaka / London / Remote"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        Start Date
                      </label>
                      <input
                        type="text"
                        value={exp.startDate}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            experience: prev.experience.map((item) =>
                              item.id === exp.id ? { ...item, startDate: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="Jan 2022"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        End Date
                      </label>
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
                        placeholder="Present"
                        className={`${INPUT_CLASS} disabled:opacity-60`}
                      />
                    </div>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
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
                  <span>I currently work here</span>
                </label>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Key Achievements (one bullet point per line)
                  </label>
                  <textarea
                    rows={4}
                    value={exp.bullets.join('\n')}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        experience: prev.experience.map((item) =>
                          item.id === exp.id
                            ? { ...item, bullets: e.target.value.split('\n') }
                            : item
                        ),
                      }))
                    }
                    placeholder="Write each achievement on a new line..."
                    className={`${INPUT_CLASS} leading-relaxed resize-y`}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-dashed border-brand-400 text-brand-600 dark:text-brand-400 text-xs font-semibold hover:bg-brand-50/50 dark:hover:bg-brand-950/30 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Another Job / Role
            </button>

            <button
              type="button"
              onClick={() => setCareerTab('education')}
              className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
            >
              Next: Education →
            </button>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: EDUCATION */}
      {careerTab === 'education' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 sm:p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{eduTitle}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add your university degrees, diplomas, or school qualifications.
            </p>
          </div>

          <div className="space-y-4">
            {doc.education.map((edu, idx) => (
              <div
                key={edu.id}
                className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Education #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        education: prev.education.filter((e) => e.id !== edu.id),
                      }))
                    }
                    className="inline-flex items-center gap-1 text-xs text-rose-500 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Degree / Qualification
                    </label>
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
                      placeholder="e.g. LL.B. (Hons) / B.Sc. / MBA"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      University / Institution
                    </label>
                    <input
                      type="text"
                      value={edu.institution}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          education: prev.education.map((item) =>
                            item.id === edu.id ? { ...item, institution: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="e.g. University of Dhaka / UCL"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Result / Grade (Optional)
                    </label>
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
                      placeholder="e.g. First Class / CGPA 3.85"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        Start Year
                      </label>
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
                        placeholder="2018"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        End Year
                      </label>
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
                        placeholder="2022"
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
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
                    },
                  ],
                }))
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-dashed border-brand-400 text-brand-600 dark:text-brand-400 text-xs font-semibold hover:bg-brand-50/50 dark:hover:bg-brand-950/30 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Education
            </button>

            <button
              type="button"
              onClick={() => setCareerTab('skills')}
              className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
            >
              Next: Skills →
            </button>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: SKILLS */}
      {careerTab === 'skills' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 sm:p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{skillTitle}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Type skills separated by commas, or tap suggested {industry.shortName} skills below.
            </p>
          </div>

          {/* 1-Click Industry Suggested Skill Chips */}
          <div className="p-3 rounded-xl bg-brand-50/60 dark:bg-brand-950/30 border border-brand-200/60 dark:border-brand-800/50 space-y-2">
            <div className="text-[11px] font-semibold text-brand-700 dark:text-brand-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Quick-Add Popular {industry.shortName} Skills</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {industry.atsKeywords.map((kw) => {
                const alreadyAdded = doc.skills.some((g) =>
                  g.items.some((i) => i.toLowerCase() === kw.toLowerCase())
                );
                return (
                  <button
                    key={kw}
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => {
                      onChange((prev) => {
                        if (prev.skills.length === 0) {
                          return {
                            ...prev,
                            skills: [
                              { id: createUid('sk'), category: 'Core Skills', items: [kw] },
                            ],
                          };
                        }
                        const groups = [...prev.skills];
                        groups[0] = { ...groups[0], items: [...groups[0].items, kw] };
                        return { ...prev, skills: groups };
                      });
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${
                      alreadyAdded
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 cursor-default'
                        : 'bg-white dark:bg-slate-900 border border-brand-200 dark:border-brand-800 text-slate-700 dark:text-slate-200 hover:bg-brand-600 hover:text-white cursor-pointer'
                    }`}
                  >
                    {alreadyAdded ? `✓ ${kw}` : `+ ${kw}`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            {doc.skills.map((group) => (
              <div
                key={group.id}
                className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-2.5"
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
                    placeholder="Category (e.g. Practice Areas / Technical Skills)"
                    className={`${INPUT_CLASS} font-semibold`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        skills: prev.skills.filter((g) => g.id !== group.id),
                      }))
                    }
                    className="p-2 text-slate-400 hover:text-rose-500 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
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
                  placeholder="Separate skills with commas (e.g. Litigation, Contract Drafting, Arbitration)"
                  className={INPUT_CLASS}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-dashed border-brand-400 text-brand-600 dark:text-brand-400 text-xs font-semibold hover:bg-brand-50/50 dark:hover:bg-brand-950/30 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Skill Group
            </button>

            <button
              type="button"
              onClick={() => setCareerTab('extras')}
              className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
            >
              Next: Projects, Licenses &amp; Languages →
            </button>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: OPTIONAL EXTRAS (Projects/Cases, Licenses/Bar, Languages, References) */}
      {careerTab === 'extras' && (
        <div className="space-y-4">
          {/* Projects / Representative Matters */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{projTitle}</h3>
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
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>

            {doc.projects.length === 0 ? (
              <p className="text-xs text-slate-400">Optional — click &ldquo;+ Add&rdquo; if you want to highlight key projects or legal cases.</p>
            ) : (
              doc.projects.map((proj) => (
                <div
                  key={proj.id}
                  className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center gap-2">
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
                      placeholder="Title"
                      className={`${INPUT_CLASS} font-semibold`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          projects: prev.projects.filter((p) => p.id !== proj.id),
                        }))
                      }
                      className="p-2 text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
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
                      placeholder="Role / Context"
                      className={INPUT_CLASS}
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
                      className={INPUT_CLASS}
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={proj.highlights.join('\n')}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        projects: prev.projects.map((p) =>
                          p.id === proj.id ? { ...p, highlights: e.target.value.split('\n') } : p
                        ),
                      }))
                    }
                    placeholder="Key outcomes (one per line)"
                    className={INPUT_CLASS}
                  />
                </div>
              ))
            )}
          </div>

          {/* Certifications / Bar Admissions */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{certTitle}</h3>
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
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            {doc.certifications.map((cert) => (
              <div key={cert.id} className="grid grid-cols-1 sm:grid-cols-[1.3fr_1fr_0.5fr_auto] gap-2 items-center">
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
                  placeholder="Certificate / Bar Admission"
                  className={INPUT_CLASS}
                />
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
                  placeholder="Issuer"
                  className={INPUT_CLASS}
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
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      certifications: prev.certifications.filter((c) => c.id !== cert.id),
                    }))
                  }
                  className="p-2 text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Languages */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Languages</h3>
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    languages: [
                      ...prev.languages,
                      { id: createUid('lang'), name: '', proficiency: 'Fluent' },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            {doc.languages.map((lang) => (
              <div key={lang.id} className="grid grid-cols-[1fr_1.2fr_auto] gap-2 items-center">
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
                  placeholder="Language (e.g. English, Bengali)"
                  className={INPUT_CLASS}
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
                  placeholder="Level (e.g. Native / Fluent)"
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      languages: prev.languages.filter((l) => l.id !== lang.id),
                    }))
                  }
                  className="p-2 text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
