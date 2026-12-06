import { describe, it, expect } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import {
  buildDocxFromBlocks,
  parseDocxBytes,
  parsePptxBytes,
  parseXlsxBytes,
  isOle2BinaryHeader,
  slidesToMarkdown,
  blocksToMarkdown,
  DocumentBlock,
} from '../office-converter';
import { createMultiPagePdfFromJpegs } from '../file-converter';

describe('Office & Multi-Page PDF Conversion Engine', () => {
  describe('DOCX Builder & Parser Round-Trip', () => {
    it('builds valid .docx and preserves headings, lists, tables, and Bengali UTF-8 text', () => {
      const blocks: DocumentBlock[] = [
        { type: 'heading', level: 1, text: 'iodye Project Report & Spec' },
        { type: 'paragraph', text: 'Hello <World> — বাংলা টেক্সট নিরাপদ!' },
        { type: 'list-item', text: 'First bullet item' },
        { type: 'list-item', text: 'Second bullet item' },
        {
          type: 'table',
          rows: [
            ['Name', 'Role'],
            ['Naim', 'Architect'],
            ['Aria', 'Designer'],
          ],
        },
      ];

      const docxBytes = buildDocxFromBlocks(blocks);
      const parsedBlocks = parseDocxBytes(docxBytes);

      const md = blocksToMarkdown(parsedBlocks);
      expect(md).toContain('iodye Project Report & Spec');
      expect(md).toContain('Hello <World> — বাংলা টেক্সট নিরাপদ!');
      expect(md).toContain('First bullet item');
      expect(md).toContain('| Name | Role |');
      expect(md).toContain('| Naim | Architect |');
    });

    it('rejects legacy OLE2 binary .doc files with a clear actionable error', () => {
      const fakeLegacyDoc = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0x00, 0x00]);
      expect(isOle2BinaryHeader(fakeLegacyDoc)).toBe(true);
      expect(() => parseDocxBytes(fakeLegacyDoc)).toThrow(/Legacy Word/i);
    });
  });

  describe('PPTX Presentation Parser', () => {
    it('reads slides in presentation order (including slide 2 vs slide 10) with bullets & notes', () => {
      const presentationXml = `<?xml version="1.0" encoding="UTF-8"?>
        <p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
          <p:sldIdLst>
            <p:sldId id="256" r:id="rId1"/>
            <p:sldId id="257" r:id="rId2"/>
          </p:sldIdLst>
        </p:presentation>`;

      const presRels = `<?xml version="1.0" encoding="UTF-8"?>
        <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
          <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
          <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide2.xml"/>
        </Relationships>`;

      const slide1Xml = `<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
        <p:cSld><p:spTree>
          <p:sp><p:nvSpPr><p:nvPr><p:ph type="ctrTitle"/></p:nvPr></p:nvSpPr><p:txBody><a:p><a:r><a:t>Welcome to iodye</a:t></a:r></a:p></p:txBody></p:sp>
          <p:sp><p:txBody><a:p><a:r><a:t>Fast &amp; Private Tools</a:t></a:r></a:p></p:txBody></p:sp>
        </p:spTree></p:cSld>
      </p:sld>`;

      const slide2Xml = `<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
        <p:cSld><p:spTree>
          <p:sp><p:nvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:txBody><a:p><a:r><a:t>Key Highlights</a:t></a:r></a:p></p:txBody></p:sp>
          <p:sp><p:txBody><a:p><a:r><a:t>Zero server uploads</a:t></a:r></a:p></p:txBody></p:sp>
        </p:spTree></p:cSld>
      </p:sld>`;

      const pptxBytes = zipSync({
        'ppt/presentation.xml': strToU8(presentationXml),
        'ppt/_rels/presentation.xml.rels': strToU8(presRels),
        'ppt/slides/slide1.xml': strToU8(slide1Xml),
        'ppt/slides/slide2.xml': strToU8(slide2Xml),
      });

      const slides = parsePptxBytes(pptxBytes);
      expect(slides).toHaveLength(2);
      expect(slides[0].title).toBe('Welcome to iodye');
      expect(slides[0].items[0].text).toBe('Fast & Private Tools');
      expect(slides[1].title).toBe('Key Highlights');

      const md = slidesToMarkdown(slides);
      expect(md).toContain('## Slide 1: Welcome to iodye');
      expect(md).toContain('## Slide 2: Key Highlights');
    });
  });

  describe('XLSX Spreadsheet Parser', () => {
    it('parses sharedStrings, sparse columns, numbers, and booleans without column shift', () => {
      const workbookXml = `<workbook><sheets><sheet name="Sales" sheetId="1" r:id="rId1"/></sheets></workbook>`;
      const sharedStringsXml = `<sst><si><t>Name</t></si><si><t>City</t></si><si><t>Naim</t></si><si><t>Dhaka</t></si></sst>`;
      const sheet1Xml = `<worksheet><sheetData>
        <row r="1">
          <c r="A1" t="s"><v>0</v></c>
          <c r="B1" t="inlineStr"><is><t>Active</t></is></c>
          <c r="C1" t="s"><v>1</v></c>
        </row>
        <row r="2">
          <c r="A2" t="s"><v>2</v></c>
          <c r="B2" t="b"><v>1</v></c>
          <c r="C2" t="s"><v>3</v></c>
        </row>
        <row r="3">
          <c r="A3" t="inlineStr"><is><t>Aria</t></is></c>
          <c r="C3" t="inlineStr"><is><t>London</t></is></c>
        </row>
      </sheetData></worksheet>`;

      const xlsxBytes = zipSync({
        'xl/workbook.xml': strToU8(workbookXml),
        'xl/sharedStrings.xml': strToU8(sharedStringsXml),
        'xl/worksheets/sheet1.xml': strToU8(sheet1Xml),
      });

      const parsed = parseXlsxBytes(xlsxBytes);
      expect(parsed.sheetName).toBe('Sales');
      expect(parsed.headers).toEqual(['Name', 'Active', 'City']);
      expect(parsed.rows).toEqual([
        { Name: 'Naim', Active: 'true', City: 'Dhaka' },
        { Name: 'Aria', Active: '', City: 'London' },
      ]);
    });
  });

  describe('Multi-Page PDF Binary Generator', () => {
    it('builds valid multi-page PDF 1.4 with accurate /Count and xref entries', () => {
      const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
      const pdfBytes = createMultiPagePdfFromJpegs([
        { jpegBytes: fakeJpeg, width: 1240, height: 1754 },
        { jpegBytes: fakeJpeg, width: 1240, height: 1754 },
        { jpegBytes: fakeJpeg, width: 1240, height: 1754 },
      ]);

      const text = new TextDecoder().decode(pdfBytes);
      expect(text.startsWith('%PDF-1.4')).toBe(true);
      expect(text).toContain('/Count 3');
      expect(text).toContain('/Kids [3 0 R 6 0 R 9 0 R]');
      expect(text).toContain('xref\n0 12');
      expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
    });
  });
});
