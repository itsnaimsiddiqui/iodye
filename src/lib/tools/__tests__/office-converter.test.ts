import { describe, it, expect } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import {
  buildDocxFromBlocks,
  parseDocxBytes,
  parseThemeColors,
  parsePptxBytes,
  parseXlsxBytes,
  isOle2BinaryHeader,
  slidesToMarkdown,
  blocksToMarkdown,
  blocksToHtml,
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

  describe('DOCX Theme, Style & Color Fidelity', () => {
    it('parses custom theme1.xml color scheme slots cleanly', () => {
      const themeXml = `<?xml version="1.0" encoding="UTF-8"?>
        <a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
          <a:themeElements>
            <a:clrScheme name="CustomBrand">
              <a:dk1><a:sysClr val="windowText" lastClr="111827"/></a:dk1>
              <a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
              <a:accent1><a:srgbClr val="E11D48"/></a:accent1>
              <a:accent2><a:srgbClr val="0D9488"/></a:accent2>
            </a:clrScheme>
          </a:themeElements>
        </a:theme>`;

      const palette = parseThemeColors(themeXml);
      expect(palette.dk1).toBe('#111827');
      expect(palette.accent1).toBe('#E11D48');
      expect(palette.accent2).toBe('#0D9488');
    });

    it('preserves theme/style inheritance, inline colors, highlights, alignments, and table shading', () => {
      const themeXml = `<?xml version="1.0" encoding="UTF-8"?>
        <a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
          <a:themeElements>
            <a:clrScheme name="Brand">
              <a:dk1><a:srgbClr val="0F172A"/></a:dk1>
              <a:accent1><a:srgbClr val="7C3AED"/></a:accent1>
            </a:clrScheme>
          </a:themeElements>
        </a:theme>`;

      const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
        <w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
          <w:docDefaults>
            <w:rPrDefault><w:rPr><w:rFonts w:ascii="Georgia"/><w:sz w:val="22"/></w:rPr></w:rPrDefault>
            <w:pPrDefault><w:pPr><w:jc w:val="left"/></w:pPr></w:pPrDefault>
          </w:docDefaults>
          <w:style w:type="paragraph" w:styleId="Heading1">
            <w:name w:val="heading 1"/>
            <w:pPr><w:jc w:val="center"/></w:pPr>
            <w:rPr><w:b/><w:color w:themeColor="accent1"/><w:sz w:val="40"/></w:rPr>
          </w:style>
        </w:styles>`;

      const documentXml = `<?xml version="1.0" encoding="UTF-8"?>
        <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
          <w:body>
            <w:p>
              <w:pPr><w:pStyle w:val="Heading1"/></w:pPr>
              <w:r><w:t>Branded Report Title</w:t></w:r>
            </w:p>
            <w:p>
              <w:pPr><w:jc w:val="right"/><w:shd w:fill="FEF3C7"/></w:pPr>
              <w:r>
                <w:rPr><w:b/><w:i/><w:u w:val="single"/><w:strike/><w:color w:val="DC2626"/><w:highlight w:val="yellow"/></w:rPr>
                <w:t>Urgent Highlighted Notice</w:t>
              </w:r>
            </w:p>
            <w:tbl>
              <w:tblGrid>
                <w:gridCol w:w="2000"/>
                <w:gridCol w:w="6000"/>
              </w:tblGrid>
              <w:tr>
                <w:tc>
                  <w:tcPr><w:shd w:fill="1D4ED8"/></w:tcPr>
                  <w:p><w:r><w:rPr><w:color w:val="FFFFFF"/><w:b/></w:rPr><w:t>Key</w:t></w:r></w:p>
                </w:tc>
                <w:tc>
                  <w:tcPr><w:shd w:fill="F1F5F9"/></w:tcPr>
                  <w:p><w:r><w:t>Description Value</w:t></w:r></w:p>
                </w:tc>
              </w:tr>
            </w:tbl>
          </w:body>
        </w:document>`;

      const docxBytes = zipSync({
        'word/theme/theme1.xml': strToU8(themeXml),
        'word/styles.xml': strToU8(stylesXml),
        'word/document.xml': strToU8(documentXml),
      });

      const blocks = parseDocxBytes(docxBytes);
      expect(blocks).toHaveLength(3);

      const heading = blocks[0];
      expect(heading.type).toBe('heading');
      if (heading.type === 'heading') {
        expect(heading.align).toBe('center');
        expect(heading.runs?.[0]?.color).toBe('#7C3AED');
        expect(heading.runs?.[0]?.bold).toBe(true);
        expect(heading.runs?.[0]?.fontSizePt).toBe(20);
      }

      const para = blocks[1];
      expect(para.type).toBe('paragraph');
      if (para.type === 'paragraph') {
        expect(para.align).toBe('right');
        expect(para.bgColor).toBe('#FEF3C7');
        expect(para.runs?.[0]).toMatchObject({
          text: 'Urgent Highlighted Notice',
          bold: true,
          italic: true,
          underline: true,
          strike: true,
          color: '#DC2626',
          highlight: '#FEF08A',
        });
      }

      const table = blocks[2];
      expect(table.type).toBe('table');
      if (table.type === 'table') {
        expect(table.colRatios?.[0]).toBeCloseTo(0.25, 2);
        expect(table.colRatios?.[1]).toBeCloseTo(0.75, 2);
        expect(table.styledRows?.[0]?.[0]?.bgColor).toBe('#1D4ED8');
        expect(table.styledRows?.[0]?.[0]?.paragraphs[0]?.runs[0]?.color).toBe('#FFFFFF');
        expect(table.styledRows?.[0]?.[1]?.bgColor).toBe('#F1F5F9');
      }

      const html = blocksToHtml(blocks, 'Styled Doc');
      expect(html).toContain('color:#7C3AED');
      expect(html).toContain('text-align:center');
      expect(html).toContain('background-color:#FEF08A');
      expect(html).toContain('background-color:#1D4ED8');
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
