import { describe, it, expect } from 'vitest';
import {
  CV_CATEGORIES,
  CV_INDUSTRIES,
  CV_TEMPLATES,
  createSampleDocument,
  getSectionTitlesForIndustry,
  analyzeCvReadiness,
  generatePlainText,
  buildCvDocumentBlocks,
  exportCvToDocxBytes,
  buildStandaloneDocumentHtml,
  serializeCvToJson,
  parseCvFromJson,
  sanitizeFilename,
} from '../cv-builder';
import { isZipHeader } from '../office-converter';

describe('CV, Resume & Biodata Engine', () => {
  it('provides 6 document categories including corporate and wedding-biodata, and 12 industries including law-firm', () => {
    expect(CV_CATEGORIES).toHaveLength(6);
    expect(CV_CATEGORIES.some((c) => c.id === 'corporate')).toBe(true);
    expect(CV_CATEGORIES.some((c) => c.id === 'wedding-biodata')).toBe(true);

    expect(CV_INDUSTRIES.length).toBeGreaterThanOrEqual(12);
    expect(CV_INDUSTRIES.some((i) => i.id === 'law-firm')).toBe(true);
    expect(CV_INDUSTRIES.some((i) => i.id === 'software-tech')).toBe(true);
    expect(CV_INDUSTRIES.some((i) => i.id === 'finance-banking')).toBe(true);
    expect(CV_INDUSTRIES.some((i) => i.id === 'healthcare-medical')).toBe(true);

    expect(CV_TEMPLATES.length).toBeGreaterThanOrEqual(6);
  });

  it('adapts section headings specifically for Law Firm & Legal Practice', () => {
    const labels = getSectionTitlesForIndustry('law-firm');
    expect(labels.projects).toBe('Representative Matters & Cases');
    expect(labels.certifications).toBe('Bar Admissions & Court Enrollments');
    expect(labels.skills).toBe('Practice Areas & Legal Expertise');
  });

  it('generates realistic high-scoring Law Firm Corporate CV preset', () => {
    const doc = createSampleDocument('corporate', 'law-firm');
    expect(doc.category).toBe('corporate');
    expect(doc.industry).toBe('law-firm');
    expect(doc.experience.length).toBeGreaterThanOrEqual(2);
    expect(doc.certifications.length).toBeGreaterThanOrEqual(1);

    const report = analyzeCvReadiness(doc);
    expect(report.score).toBeGreaterThanOrEqual(85);
    expect(report.matchedIndustryKeywords.length).toBeGreaterThanOrEqual(3);
    expect(report.wordCount).toBeGreaterThan(150);
  });

  it('generates complete Wedding / Marriage Biodata preset with family & guardian fields', () => {
    const doc = createSampleDocument('wedding-biodata', 'general');
    expect(doc.category).toBe('wedding-biodata');
    expect(doc.design.template).toBe('royal-biodata');
    expect(doc.biodata.personalFields.length).toBeGreaterThanOrEqual(6);
    expect(doc.biodata.familyFields.length).toBeGreaterThanOrEqual(4);
    expect(doc.biodata.guardianContactFields.length).toBeGreaterThanOrEqual(2);

    const report = analyzeCvReadiness(doc);
    expect(report.score).toBeGreaterThanOrEqual(85);

    const plain = generatePlainText(doc);
    expect(plain).toContain('MARRIAGE BIODATA');
    expect(plain).toContain('FAMILY BACKGROUND');
    expect(plain).toContain("Father's Name");
  });

  it('builds valid Microsoft Word (.docx) ZIP archive for both Career CV and Wedding Biodata', () => {
    const lawDoc = createSampleDocument('corporate', 'law-firm');
    const lawBlocks = buildCvDocumentBlocks(lawDoc);
    expect(lawBlocks.length).toBeGreaterThan(10);

    const lawDocx = exportCvToDocxBytes(lawDoc);
    expect(lawDocx.byteLength).toBeGreaterThan(500);
    expect(isZipHeader(lawDocx)).toBe(true);

    const biodataDoc = createSampleDocument('wedding-biodata', 'general');
    const biodataDocx = exportCvToDocxBytes(biodataDoc);
    expect(biodataDocx.byteLength).toBeGreaterThan(500);
    expect(isZipHeader(biodataDocx)).toBe(true);
  });

  it('exports print-ready standalone HTML with XSS escaping, @page rules, and Unicode/Bengali support', () => {
    const doc = createSampleDocument('wedding-biodata', 'general');
    doc.personal.fullName = 'আরাফাত রহমান <script>alert(1)</script>';
    doc.biodata.motif = 'bismillah';

    const html = buildStandaloneDocumentHtml(doc);
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('@page');
    expect(html).toContain('royal-frame');
    expect(html).toContain('আরাফাত রহমান');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('بِسْمِ');
  });

  it('renders Modern Split Sidebar and Bold Accent Header templates cleanly in HTML export', () => {
    const techDoc = createSampleDocument('resume', 'software-tech');
    techDoc.design.template = 'modern-sidebar';
    const sidebarHtml = buildStandaloneDocumentHtml(techDoc);
    expect(sidebarHtml).toContain('sidebar-layout');
    expect(sidebarHtml).toContain('Tanvir Ahmed Siddiqui');

    techDoc.design.template = 'accent-header';
    const bannerHtml = buildStandaloneDocumentHtml(techDoc);
    expect(bannerHtml).toContain('accent-banner');
  });

  it('serializes and restores CV drafts cleanly via JSON and rejects invalid payloads', () => {
    const original = createSampleDocument('academic', 'education-academia');
    original.personal.fullName = 'Dr. Test Researcher';
    const serialized = serializeCvToJson(original);
    const restored = parseCvFromJson(serialized);

    expect(restored).not.toBeNull();
    expect(restored?.personal.fullName).toBe('Dr. Test Researcher');
    expect(restored?.category).toBe('academic');

    expect(parseCvFromJson('not valid json')).toBeNull();
    expect(parseCvFromJson('{}')).toBeNull();
  });

  it('sanitizes filenames safely for downloads', () => {
    expect(sanitizeFilename('Barrister Nadia Karim, LL.M.')).toBe('barrister-nadia-karim-ll-m');
    expect(sanitizeFilename('   ', 'fallback')).toBe('fallback');
  });
});
