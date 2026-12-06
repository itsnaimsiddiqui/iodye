import { describe, it, expect } from 'vitest';
import {
  detectFormatFromFile,
  detectFormatFromText,
  getCompatibleTargets,
  convertTextData,
  parseDelimitedText,
  createPdfFromJpegBytes,
} from '../file-converter';

describe('Lossless File Converter Core Logic', () => {
  describe('Format Detection', () => {
    it('detects common data, document, office, PDF, and image file formats', () => {
      expect(detectFormatFromFile('report.pdf')).toBe('pdf');
      expect(detectFormatFromFile('proposal.docx')).toBe('docx');
      expect(detectFormatFromFile('deck.pptx')).toBe('pptx');
      expect(detectFormatFromFile('budget.xlsx')).toBe('xlsx');
      expect(detectFormatFromFile('users.json')).toBe('json');
      expect(detectFormatFromFile('report.csv')).toBe('csv');
      expect(detectFormatFromFile('table.tsv')).toBe('tsv');
      expect(detectFormatFromFile('config.yml')).toBe('yaml');
      expect(detectFormatFromFile('config.yaml')).toBe('yaml');
      expect(detectFormatFromFile('feed.xml')).toBe('xml');
      expect(detectFormatFromFile('readme.md')).toBe('markdown');
      expect(detectFormatFromFile('page.html')).toBe('html');
      expect(detectFormatFromFile('notes.txt')).toBe('txt');
      expect(detectFormatFromFile('logo.png')).toBe('png');
      expect(detectFormatFromFile('photo.jpeg')).toBe('jpg');
      expect(detectFormatFromFile('banner.webp')).toBe('webp');
    });

    it('detects format from pasted raw text', () => {
      expect(detectFormatFromText('[{"name":"Naim"}]')).toBe('json');
      expect(detectFormatFromText('name,age,city\nNaim,26,Dhaka')).toBe('csv');
      expect(detectFormatFromText('name\tage\tcity\nNaim\t26\tDhaka')).toBe('tsv');
      expect(detectFormatFromText('title: iodye\nversion: 1')).toBe('yaml');
      expect(detectFormatFromText('<?xml version="1.0"?><root><item>1</item></root>')).toBe('xml');
      expect(detectFormatFromText('# Heading\n\n- item 1\n- item 2')).toBe('markdown');
      expect(detectFormatFromText('<!DOCTYPE html><html><body>Hi</body></html>')).toBe('html');
    });

    it('returns safe compatible target formats', () => {
      expect(getCompatibleTargets('json')).toContain('csv');
      expect(getCompatibleTargets('json')).toContain('yaml');
      expect(getCompatibleTargets('json')).not.toContain('json');
      expect(getCompatibleTargets('png')).toEqual(['png', 'webp', 'jpg', 'pdf']);
      expect(getCompatibleTargets('docx')).toContain('pdf');
      expect(getCompatibleTargets('pdf')).toContain('docx');
      expect(getCompatibleTargets('pptx')).toContain('pdf');
      expect(getCompatibleTargets('xlsx')).toContain('csv');
    });
  });

  describe('RFC-4180 CSV & JSON Lossless Conversion', () => {
    it('preserves commas inside quotes, escaped quotes, and Bengali UTF-8 text', () => {
      const csvInput =
        'name,location,quote,notes\n"Naim Siddiqui","Dhaka, Bangladesh","He said ""Hello""","বাংলা টেক্সট 🚀"\n"Aria","London, UK","Simple","Line1"';

      const jsonRes = convertTextData(csvInput, 'csv', 'json');
      expect(jsonRes.integrity.status).toBe('lossless');
      expect(jsonRes.integrity.recordCount).toBe(2);
      expect(jsonRes.integrity.fieldCount).toBe(4);

      const parsed = JSON.parse(jsonRes.outputText);
      expect(parsed).toHaveLength(2);
      expect(parsed[0].location).toBe('Dhaka, Bangladesh');
      expect(parsed[0].quote).toBe('He said "Hello"');
      expect(parsed[0].notes).toBe('বাংলা টেক্সট 🚀');

      // Round-trip back to CSV without losing any field
      const backToCsv = convertTextData(jsonRes.outputText, 'json', 'csv');
      const roundTripped = parseDelimitedText(backToCsv.outputText, ',');
      expect(roundTripped).toEqual(parsed);
    });

    it('flattens nested JSON objects cleanly without [object Object] corruption', () => {
      const nestedJson = JSON.stringify([
        { id: 1, user: { name: 'Naim', city: 'Dhaka' }, tags: ['dev', 'ai'] },
      ]);

      const csvRes = convertTextData(nestedJson, 'json', 'csv');
      expect(csvRes.outputText).not.toContain('[object Object]');
      expect(csvRes.outputText).toContain('user.name');
      expect(csvRes.outputText).toContain('user.city');
      expect(csvRes.outputText).toContain('Dhaka');
      expect(csvRes.outputText).toContain('dev; ai');
      expect(csvRes.integrity.warnings.length).toBeGreaterThan(0);
    });
  });

  describe('YAML & XML Round-Trip Fidelity', () => {
    it('preserves types and nested data between JSON and YAML', () => {
      const original = {
        app: 'iodye',
        version: 2,
        privacyFirst: true,
        url: 'https://iodye.com',
        tools: ['word-counter', 'qr-code', 'file-converter'],
      };

      const yamlRes = convertTextData(JSON.stringify(original), 'json', 'yaml');
      expect(yamlRes.outputText).toContain('app: iodye');
      expect(yamlRes.outputText).toContain('privacyFirst: true');

      const backToJson = convertTextData(yamlRes.outputText, 'yaml', 'json');
      expect(JSON.parse(backToJson.outputText)).toEqual(original);
    });

    it('escapes XML special characters and converts JSON arrays to XML and back', () => {
      const records = [
        { name: 'A & B <Corp>', status: 'active' },
        { name: 'Zero "Loss"', status: 'verified' },
      ];

      const xmlRes = convertTextData(JSON.stringify(records), 'json', 'xml');
      expect(xmlRes.outputText).toContain('&amp;');
      expect(xmlRes.outputText).toContain('&lt;Corp&gt;');

      const backToJson = convertTextData(xmlRes.outputText, 'xml', 'json');
      const parsed = JSON.parse(backToJson.outputText);
      expect(parsed).toEqual(records);
    });
  });

  describe('Markdown & HTML Conversions', () => {
    it('converts Markdown safely to standalone HTML and escapes script tags', () => {
      const md = '# iodye Guide\n\nUse **bold** and <script>alert(1)</script> safely.';
      const htmlRes = convertTextData(md, 'markdown', 'html');

      expect(htmlRes.outputText).toContain('<h1>iodye Guide</h1>');
      expect(htmlRes.outputText).toContain('<strong>bold</strong>');
      expect(htmlRes.outputText).not.toContain('<script>alert(1)</script>');
      expect(htmlRes.outputText).toContain('&lt;script&gt;');
    });

    it('converts HTML cleanly to Markdown and Plain Text', () => {
      const html = '<h1>Title</h1><p>Hello <strong>World</strong></p><ul><li>One</li><li>Two</li></ul>';
      const mdRes = convertTextData(html, 'html', 'markdown');
      expect(mdRes.outputText).toContain('# Title');
      expect(mdRes.outputText).toContain('**World**');
      expect(mdRes.outputText).toContain('- One');

      const txtRes = convertTextData(html, 'html', 'txt');
      expect(txtRes.outputText).toContain('Title');
      expect(txtRes.outputText).toContain('Hello World');
    });
  });

  describe('Syntax Validation (Prevents Corrupt Conversions)', () => {
    it('throws clear errors on malformed JSON, CSV, or XML', () => {
      expect(() => convertTextData('{bad json', 'json', 'csv')).toThrow(/Invalid JSON/i);
      expect(() => convertTextData('a,b\n"unclosed,2', 'csv', 'json')).toThrow(/unclosed double quote/i);
      expect(() => convertTextData('<root><open></wrong></root>', 'xml', 'json')).toThrow(/mismatched closing tag/i);
    });
  });

  describe('PDF Binary Generator', () => {
    it('creates valid PDF 1.4 header, xref table, and EOF marker', () => {
      const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
      const pdfBytes = createPdfFromJpegBytes(fakeJpeg, 800, 600);
      const pdfText = new TextDecoder().decode(pdfBytes);

      expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
      expect(pdfText).toContain('/MediaBox [0 0 800 600]');
      expect(pdfText).toContain('/Filter /DCTDecode');
      expect(pdfText).toContain('xref');
      expect(pdfText.trimEnd().endsWith('%%EOF')).toBe(true);
    });
  });
});
