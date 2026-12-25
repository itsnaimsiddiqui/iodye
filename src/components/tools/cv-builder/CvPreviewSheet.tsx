'use client';

import React from 'react';
import {
  CvDocument,
  CareerSectionKey,
  CustomFieldPair,
  DEFAULT_CAREER_SECTION_TITLES,
  BIODATA_SECTION_LABELS,
  getFontStacks,
  getPaperBackgroundHex,
  getMotifBadgeText,
} from '@/lib/tools/cv-builder';

interface CvPreviewSheetProps {
  doc: CvDocument;
}

/**
 * Live visual sheet renderer with exact structural parity to the print/PDF HTML exporter.
 * Renders at canonical A4 (794px) or US Letter (816px) width so scaling is crisp and predictable.
 */
export function CvPreviewSheet({ doc }: CvPreviewSheetProps) {
  const fonts = getFontStacks(doc.design.fontPairing);
  const accent = doc.design.accentColor || '#1e3a5f';
  const paperBg = getPaperBackgroundHex(doc.design.paperTint);
  const isLetter = doc.design.pageSize === 'LETTER';
  const sheetWidthPx = isLetter ? 816 : 794;
  const sheetMinHeightPx = isLetter ? 1056 : 1123;

  const padClass =
    doc.design.density === 'compact'
      ? 'px-10 py-8'
      : doc.design.density === 'spacious'
      ? 'px-14 py-12'
      : 'px-12 py-10';

  const baseTextSize =
    doc.design.density === 'compact'
      ? '12.5px'
      : doc.design.density === 'spacious'
      ? '14px'
      : '13.2px';

  const photoNode =
    doc.personal.photoDataUrl && doc.design.photoShape !== 'hidden' ? (
      <img
        src={doc.personal.photoDataUrl}
        alt={doc.personal.fullName || 'Profile Photo'}
        className={`object-cover shrink-0 ${
          doc.design.photoShape === 'circle'
            ? 'w-24 h-24 rounded-full'
            : doc.design.photoShape === 'rounded'
            ? 'w-24 h-24 rounded-xl'
            : 'w-24 h-32 rounded-md'
        }`}
        style={{ border: `2px solid ${accent}40` }}
      />
    ) : null;

  const contactsList = [
    doc.personal.email,
    doc.personal.phone,
    doc.personal.location,
    doc.personal.website,
    doc.personal.linkedin,
  ].filter((v) => v && v.trim().length > 0);

  const renderBiodataPairs = (title: string, pairs: CustomFieldPair[]) => {
    const valid = pairs.filter((p) => p.label.trim() || p.value.trim());
    if (valid.length === 0) return null;

    return (
      <section key={title} className="mb-4">
        <h2
          className="text-[12.5px] font-bold uppercase tracking-[0.09em] pb-1 mb-2"
          style={{
            fontFamily: fonts.heading,
            color: accent,
            borderBottom: `1px solid ${accent}45`,
          }}
        >
          {title}
        </h2>
        <div className="divide-y divide-slate-200/80">
          {valid.map((pair) => (
            <div key={pair.id} className="grid grid-cols-[35%_4%_61%] py-1.5 text-[12.8px]">
              <span className="font-semibold text-slate-700 pr-2">{pair.label}</span>
              <span className="text-slate-400 text-center">:</span>
              <span className="text-slate-900 break-words">{pair.value}</span>
            </div>
          ))}
        </div>
      </section>
    );
  };

  if (doc.category === 'wedding-biodata') {
    const motifText = getMotifBadgeText(doc.biodata.motif);
    const isRoyal = doc.design.template === 'royal-biodata';

    return (
      <div
        className="shadow-xl text-slate-900 select-text"
        style={{
          width: `${sheetWidthPx}px`,
          minHeight: `${sheetMinHeightPx}px`,
          backgroundColor: paperBg,
          fontFamily: fonts.body,
          fontSize: baseTextSize,
          lineHeight: 1.5,
          padding: isRoyal ? '28px' : undefined,
        }}
      >
        <div
          className={isRoyal ? 'px-10 py-9 relative' : padClass}
          style={
            isRoyal
              ? {
                  border: `2.5px solid ${accent}`,
                  outline: `1px solid ${accent}75`,
                  outlineOffset: '5px',
                  minHeight: `${sheetMinHeightPx - 56}px`,
                }
              : undefined
          }
        >
          {/* Ornamental Corner Flourishes for Royal Frame */}
          {isRoyal && (
            <>
              <span
                className="absolute top-2 left-2.5 text-sm leading-none pointer-events-none select-none"
                style={{ color: accent }}
              >
                ❦
              </span>
              <span
                className="absolute top-2 right-2.5 text-sm leading-none pointer-events-none select-none"
                style={{ color: accent }}
              >
                ❦
              </span>
              <span
                className="absolute bottom-2 left-2.5 text-sm leading-none pointer-events-none select-none"
                style={{ color: accent }}
              >
                ❦
              </span>
              <span
                className="absolute bottom-2 right-2.5 text-sm leading-none pointer-events-none select-none"
                style={{ color: accent }}
              >
                ❦
              </span>
            </>
          )}

          {/* Header */}
          <header
            className="text-center pb-4 mb-5"
            style={{ borderBottom: `1.2px solid ${accent}45` }}
          >
            {motifText && (
              <div className="text-base mb-1 tracking-wide" style={{ color: accent }}>
                {motifText}
              </div>
            )}
            {doc.biodata.customHeaderLine && (
              <div
                className="text-[11.5px] font-bold uppercase tracking-[0.22em] mb-3"
                style={{ color: accent }}
              >
                {doc.biodata.customHeaderLine}
              </div>
            )}

            <div
              className={`flex items-center gap-6 ${
                photoNode ? 'justify-between text-left' : 'justify-center text-center'
              }`}
            >
              <div className="flex-1 min-w-0">
                <h1
                  className="text-[26px] font-bold tracking-tight text-slate-900 leading-tight"
                  style={{ fontFamily: fonts.heading }}
                >
                  {doc.personal.fullName || 'Your Full Name'}
                </h1>
                {doc.personal.headline && (
                  <p className="text-[13.5px] font-medium mt-1" style={{ color: accent }}>
                    {doc.personal.headline}
                  </p>
                )}
                {doc.biodata.aboutMe.trim() && (
                  <p className="text-[12.5px] text-slate-600 mt-2.5 leading-relaxed">
                    {doc.biodata.aboutMe.trim()}
                  </p>
                )}
              </div>
              {photoNode}
            </div>
          </header>

          {/* Biodata Sections */}
          {doc.biodataSectionOrder.map((sec) => {
            if (doc.hiddenBiodataSections.includes(sec)) return null;
            if (sec === 'personal')
              return renderBiodataPairs(BIODATA_SECTION_LABELS.personal, doc.biodata.personalFields);
            if (sec === 'educationCareer')
              return renderBiodataPairs(
                BIODATA_SECTION_LABELS.educationCareer,
                doc.biodata.educationCareerFields
              );
            if (sec === 'family')
              return renderBiodataPairs(BIODATA_SECTION_LABELS.family, doc.biodata.familyFields);
            if (sec === 'partnerPreferences')
              return renderBiodataPairs(
                BIODATA_SECTION_LABELS.partnerPreferences,
                doc.biodata.partnerPreferenceFields
              );
            if (sec === 'guardianContact')
              return renderBiodataPairs(
                BIODATA_SECTION_LABELS.guardianContact,
                doc.biodata.guardianContactFields
              );
            if (sec === 'custom') {
              return doc.customSections.map((cs) => renderBiodataPairs(cs.title, cs.items));
            }
            return null;
          })}
        </div>
      </div>
    );
  }

  // Career CV / Resume Section Renderer
  const renderCareerSection = (sec: CareerSectionKey) => {
    if (doc.hiddenSections.includes(sec)) return null;
    const title = doc.sectionTitles[sec] || DEFAULT_CAREER_SECTION_TITLES[sec];

    const sectionHeading = (
      <h2
        className="text-[12.5px] font-bold uppercase tracking-[0.08em] pb-1 mb-2.5"
        style={{
          fontFamily: fonts.heading,
          color: accent,
          borderBottom: `1px solid ${accent}40`,
        }}
      >
        {title}
      </h2>
    );

    if (sec === 'summary' && doc.personal.summary.trim()) {
      return (
        <section key={sec} className="mb-4">
          {sectionHeading}
          <p className="text-slate-700 leading-relaxed">{doc.personal.summary.trim()}</p>
        </section>
      );
    }

    if (sec === 'experience' && doc.experience.length > 0) {
      return (
        <section key={sec} className="mb-4">
          {sectionHeading}
          <div className="space-y-3">
            {doc.experience.map((exp) => (
              <div key={exp.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <div className="font-bold text-slate-900 text-[13.5px]">{exp.role}</div>
                    <div className="text-[12.2px] font-medium text-slate-600">
                      {exp.organization}
                      {exp.location ? ` • ${exp.location}` : ''}
                    </div>
                  </div>
                  <div className="text-[11.5px] font-semibold text-slate-500 whitespace-nowrap">
                    {exp.startDate} – {exp.current ? 'Present' : exp.endDate}
                  </div>
                </div>
                {exp.bullets.filter((b) => b.trim()).length > 0 && (
                  <ul className="list-disc pl-4 mt-1.5 space-y-1 text-slate-800">
                    {exp.bullets
                      .filter((b) => b.trim())
                      .map((b, i) => (
                        <li key={i} className="leading-snug">
                          {b.trim()}
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (sec === 'education' && doc.education.length > 0) {
      return (
        <section key={sec} className="mb-4">
          {sectionHeading}
          <div className="space-y-2.5">
            {doc.education.map((edu) => (
              <div key={edu.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <div className="font-bold text-slate-900 text-[13.2px]">{edu.degree}</div>
                    <div className="text-[12.2px] text-slate-600">
                      {edu.institution}
                      {edu.location ? ` • ${edu.location}` : ''}
                      {edu.grade ? ` • ${edu.grade}` : ''}
                    </div>
                  </div>
                  <div className="text-[11.5px] font-semibold text-slate-500 whitespace-nowrap">
                    {edu.startDate} – {edu.endDate}
                  </div>
                </div>
                {edu.details && (
                  <p className="text-[12px] text-slate-600 mt-0.5">{edu.details}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (sec === 'projects' && doc.projects.length > 0) {
      return (
        <section key={sec} className="mb-4">
          {sectionHeading}
          <div className="space-y-2.5">
            {doc.projects.map((proj) => (
              <div key={proj.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <div className="font-bold text-slate-900 text-[13.2px]">{proj.name}</div>
                    <div className="text-[12px] text-slate-600">
                      {proj.roleOrContext}
                      {proj.link ? ` • ${proj.link}` : ''}
                    </div>
                  </div>
                  {proj.date && (
                    <div className="text-[11.5px] font-semibold text-slate-500 whitespace-nowrap">
                      {proj.date}
                    </div>
                  )}
                </div>
                {proj.highlights.filter((h) => h.trim()).length > 0 && (
                  <ul className="list-disc pl-4 mt-1 space-y-1 text-slate-800">
                    {proj.highlights
                      .filter((h) => h.trim())
                      .map((h, i) => (
                        <li key={i} className="leading-snug">
                          {h.trim()}
                        </li>
                      ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (sec === 'skills' && doc.skills.length > 0) {
      return (
        <section key={sec} className="mb-4">
          {sectionHeading}
          <div className="space-y-1.5">
            {doc.skills
              .filter((g) => g.items.length > 0)
              .map((g) => (
                <div key={g.id} className="text-[12.5px] text-slate-800">
                  <strong className="text-slate-900">{g.category}:</strong>{' '}
                  <span>{g.items.join(' • ')}</span>
                </div>
              ))}
          </div>
        </section>
      );
    }

    if (sec === 'certifications' && doc.certifications.length > 0) {
      return (
        <section key={sec} className="mb-4">
          {sectionHeading}
          <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-slate-800">
            {doc.certifications.map((c) => (
              <li key={c.id}>
                <strong className="text-slate-900">{c.title}</strong> — {c.issuer}
                {c.date ? ` (${c.date})` : ''}
                {c.credentialId ? ` • ID: ${c.credentialId}` : ''}
              </li>
            ))}
          </ul>
        </section>
      );
    }

    if (sec === 'languages' && doc.languages.length > 0) {
      return (
        <section key={sec} className="mb-4">
          {sectionHeading}
          <div className="flex flex-wrap gap-2">
            {doc.languages.map((l) => (
              <span
                key={l.id}
                className="text-[12px] px-2.5 py-0.5 rounded"
                style={{
                  backgroundColor: `${accent}14`,
                  border: `1px solid ${accent}30`,
                  color: '#1e293b',
                }}
              >
                <strong>{l.name}</strong> — {l.proficiency}
              </span>
            ))}
          </div>
        </section>
      );
    }

    if (sec === 'references' && doc.references.length > 0) {
      return (
        <section key={sec} className="mb-4">
          {sectionHeading}
          <div className="grid grid-cols-2 gap-3">
            {doc.references.map((r) => (
              <div
                key={r.id}
                className="p-2.5 bg-slate-50 rounded-r"
                style={{ borderLeft: `2.5px solid ${accent}60` }}
              >
                <div className="font-bold text-slate-900 text-[12.5px]">{r.name}</div>
                <div className="text-[11.5px] text-slate-600">
                  {r.title} • {r.organization}
                </div>
                <div className="text-[11.5px] text-slate-500 mt-0.5">{r.contact}</div>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (sec === 'custom' && doc.customSections.length > 0) {
      return (
        <React.Fragment key={sec}>
          {doc.customSections.map((cs) => (
            <section key={cs.id} className="mb-4">
              <h2
                className="text-[12.5px] font-bold uppercase tracking-[0.08em] pb-1 mb-2"
                style={{
                  fontFamily: fonts.heading,
                  color: accent,
                  borderBottom: `1px solid ${accent}40`,
                }}
              >
                {cs.title}
              </h2>
              <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-slate-800">
                {cs.items
                  .filter((i) => i.label.trim() || i.value.trim())
                  .map((i) => (
                    <li key={i.id}>
                      {i.label && <strong className="text-slate-900">{i.label}: </strong>}
                      {i.value}
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </React.Fragment>
      );
    }

    return null;
  };

  // Layout 1: Modern Split Sidebar
  if (doc.design.template === 'modern-sidebar') {
    const sidebarKeys: CareerSectionKey[] = ['skills', 'languages', 'certifications'];
    const mainKeys = doc.sectionOrder.filter((s) => !sidebarKeys.includes(s));
    const sideKeys = doc.sectionOrder.filter((s) => sidebarKeys.includes(s));

    return (
      <div
        className="shadow-xl text-slate-900 grid grid-cols-[32%_68%] select-text"
        style={{
          width: `${sheetWidthPx}px`,
          minHeight: `${sheetMinHeightPx}px`,
          backgroundColor: paperBg,
          fontFamily: fonts.body,
          fontSize: baseTextSize,
          lineHeight: 1.48,
        }}
      >
        <aside
          className="px-7 py-10 space-y-5"
          style={{
            backgroundColor: `${accent}12`,
            borderRight: `1px solid ${accent}25`,
          }}
        >
          {photoNode && <div>{photoNode}</div>}
          <div>
            <h1
              className="text-[21px] font-bold text-slate-900 leading-tight"
              style={{ fontFamily: fonts.heading }}
            >
              {doc.personal.fullName || 'Your Name'}
            </h1>
            {doc.personal.headline && (
              <p className="text-[12.5px] font-semibold mt-1.5" style={{ color: accent }}>
                {doc.personal.headline}
              </p>
            )}
          </div>
          {contactsList.length > 0 && (
            <div
              className="space-y-1 text-[11.5px] text-slate-700 pb-4 break-words"
              style={{ borderBottom: `1px solid ${accent}30` }}
            >
              {contactsList.map((c, idx) => (
                <div key={idx}>{c}</div>
              ))}
            </div>
          )}
          <div>{sideKeys.map(renderCareerSection)}</div>
        </aside>
        <main className="px-9 py-10">{mainKeys.map(renderCareerSection)}</main>
      </div>
    );
  }

  // Layout 2: Bold Accent Header
  if (doc.design.template === 'accent-header') {
    return (
      <div
        className="shadow-xl text-slate-900 select-text"
        style={{
          width: `${sheetWidthPx}px`,
          minHeight: `${sheetMinHeightPx}px`,
          backgroundColor: paperBg,
          fontFamily: fonts.body,
          fontSize: baseTextSize,
          lineHeight: 1.48,
        }}
      >
        <header
          className="px-12 py-9 text-white flex items-center justify-between gap-6"
          style={{ backgroundColor: accent }}
        >
          <div className="min-w-0">
            <h1
              className="text-[26px] font-bold tracking-tight leading-tight text-white"
              style={{ fontFamily: fonts.heading }}
            >
              {doc.personal.fullName || 'Your Name'}
            </h1>
            {doc.personal.headline && (
              <p className="text-[13.5px] text-white/90 font-medium mt-1">
                {doc.personal.headline}
              </p>
            )}
            {contactsList.length > 0 && (
              <div className="text-[11.8px] text-white/80 mt-2.5">
                {contactsList.join('  •  ')}
              </div>
            )}
          </div>
          {photoNode}
        </header>
        <div className={padClass}>{doc.sectionOrder.map(renderCareerSection)}</div>
      </div>
    );
  }

  // Layout 3: Executive Classic / Minimal ATS / Academic Serif
  const isAcademic = doc.design.template === 'academic-serif';

  return (
    <div
      className={`shadow-xl text-slate-900 select-text ${padClass}`}
      style={{
        width: `${sheetWidthPx}px`,
        minHeight: `${sheetMinHeightPx}px`,
        backgroundColor: paperBg,
        fontFamily: fonts.body,
        fontSize: baseTextSize,
        lineHeight: 1.48,
      }}
    >
      <header
        className={`pb-4 mb-5 flex gap-5 ${
          isAcademic
            ? 'flex-col items-center text-center'
            : 'items-start justify-between text-left'
        }`}
        style={{ borderBottom: `2px solid ${accent}` }}
      >
        <div className="min-w-0">
          <h1
            className="text-[26px] font-bold tracking-tight text-slate-900 leading-tight"
            style={{ fontFamily: fonts.heading }}
          >
            {doc.personal.fullName || 'Your Name'}
          </h1>
          {doc.personal.headline && (
            <p className="text-[13.5px] font-medium mt-1" style={{ color: accent }}>
              {doc.personal.headline}
            </p>
          )}
          {contactsList.length > 0 && (
            <div className="text-[11.8px] text-slate-600 mt-2">{contactsList.join('  •  ')}</div>
          )}
        </div>
        {photoNode}
      </header>
      {doc.sectionOrder.map(renderCareerSection)}
    </div>
  );
}
