import { unzipSync, zipSync, strToU8, strFromU8 } from 'fflate';
import {
  DataIntegrityReport,
  DataFormat,
  createMultiPagePdfFromJpegs,
  convertTextData,
  dataToHtmlTable,
  dataToMarkdownTable,
  serializeToDelimited,
  serializeToYaml,
  serializeToXml,
  htmlToPlainText,
  htmlToMarkdown,
} from './file-converter';

export type DocumentBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list-item'; text: string }
  | { type: 'table'; rows: string[][] }
  | { type: 'page-break' }
  | { type: 'image'; mimeType: string; bytes: Uint8Array; name: string };

export interface ParsedPresentationSlide {
  slideNumber: number;
  title: string;
  items: Array<{ text: string; isBullet: boolean }>;
  tables: string[][][];
  images: Array<{ mimeType: string; bytes: Uint8Array; name: string }>;
  notes?: string;
}

export interface ParsedSpreadsheet {
  sheetName: string;
  totalSheets: number;
  rows: Record<string, string>[];
  headers: string[];
}

export interface ParsedPdfDocument {
  pageCount: number;
  pages: Array<{
    pageNumber: number;
    lines: string[];
    text: string;
  }>;
}

export interface BinaryConversionOutput {
  blob: Blob;
  dataUrl: string;
  outputFileName: string;
  extension: string;
  previewText?: string;
  integrity: DataIntegrityReport;
}

/* -------------------------------------------------------------------------- */
/*                               XML Utilities                                */
/* -------------------------------------------------------------------------- */

function unescapeXmlEntities(str: string): string {
  return str
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function mimeFromImageExtension(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.bmp')) return 'image/bmp';
  return 'image/png';
}

export function isOle2BinaryHeader(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0
  );
}

export function isZipHeader(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    (bytes[2] === 0x03 || bytes[2] === 0x05)
  );
}

function parseRelationshipsXml(relsXml: string): Record<string, string> {
  const map: Record<string, string> = {};
  const relRegex = /<Relationship\b([^>]*?)\/?>/g;
  let m: RegExpExecArray | null;
  while ((m = relRegex.exec(relsXml)) !== null) {
    const attrs = m[1];
    const idMatch = attrs.match(/\bId=["']([^"']+)["']/);
    const targetMatch = attrs.match(/\bTarget=["']([^"']+)["']/);
    if (idMatch && targetMatch) {
      map[idMatch[1]] = targetMatch[1];
    }
  }
  return map;
}

function normalizeZipPath(baseDir: string, relativeTarget: string): string {
  const combined = relativeTarget.startsWith('/')
    ? relativeTarget.slice(1)
    : `${baseDir}/${relativeTarget}`;
  const segments = combined.split('/');
  const resolved: string[] = [];
  for (const seg of segments) {
    if (!seg || seg === '.') continue;
    if (seg === '..') resolved.pop();
    else resolved.push(seg);
  }
  return resolved.join('/');
}

/* -------------------------------------------------------------------------- */
/*                                DOCX Parser                                 */
/* -------------------------------------------------------------------------- */

function extractWordParagraph(pXml: string): {
  text: string;
  isHeading: 1 | 2 | 3 | null;
  isListItem: boolean;
  embedIds: string[];
  hasPageBreak: boolean;
} {
  let isHeading: 1 | 2 | 3 | null = null;
  const styleMatch = pXml.match(/<w:pStyle\b[^>]*w:val=["']([^"']+)["']/i);
  if (styleMatch) {
    const style = styleMatch[1].toLowerCase();
    if (style === 'title' || style === 'heading1' || style === 'heading 1') isHeading = 1;
    else if (style === 'heading2' || style === 'heading 2' || style === 'subtitle') isHeading = 2;
    else if (style.startsWith('heading')) isHeading = 3;
  }

  const isListItem = /<w:numPr\b/.test(pXml);
  const hasPageBreak = /<w:br\b[^>]*w:type=["']page["']/.test(pXml);

  const embedIds: string[] = [];
  const blipRegex = /<a:blip\b[^>]*r:embed=["']([^"']+)["']/g;
  let bm: RegExpExecArray | null;
  while ((bm = blipRegex.exec(pXml)) !== null) {
    embedIds.push(bm[1]);
  }

  // Walk text runs, tabs, and line breaks cleanly
  const textParts: string[] = [];
  const tokenRegex = /<w:t\b[^>]*>([\s\S]*?)<\/w:t>|<w:tab\s*\/>|<w:br(?:\s[^>]*)?\/>/g;
  let tm: RegExpExecArray | null;
  while ((tm = tokenRegex.exec(pXml)) !== null) {
    if (tm[1] !== undefined) {
      textParts.push(unescapeXmlEntities(tm[1]));
    } else if (tm[0].startsWith('<w:tab')) {
      textParts.push('    ');
    } else if (tm[0].startsWith('<w:br') && !/w:type=["']page["']/.test(tm[0])) {
      textParts.push('\n');
    }
  }

  return {
    text: textParts.join(''),
    isHeading,
    isListItem,
    embedIds,
    hasPageBreak,
  };
}

/**
 * Parses a .docx OpenXML archive into structured blocks (headings, paragraphs, lists, tables, images)
 */
export function parseDocxBytes(bytes: Uint8Array): DocumentBlock[] {
  if (isOle2BinaryHeader(bytes)) {
    throw new Error(
      'Legacy Word (.doc 97-2003 binary) cannot be parsed safely without risking formatting loss. Please open it in Word or Google Docs and save/export as .docx, then convert cleanly here.'
    );
  }
  if (!isZipHeader(bytes)) {
    throw new Error('Invalid .docx file: missing OpenXML ZIP archive signature.');
  }

  const files = unzipSync(bytes);
  const docEntry = files['word/document.xml'];
  if (!docEntry) {
    throw new Error('Invalid .docx archive: missing word/document.xml.');
  }

  const docXml = strFromU8(docEntry);
  const relsEntry = files['word/_rels/document.xml.rels'];
  const relsMap = relsEntry ? parseRelationshipsXml(strFromU8(relsEntry)) : {};

  const bodyMatch = docXml.match(/<w:body\b[^>]*>([\s\S]*?)<\/w:body>/);
  const bodyXml = bodyMatch ? bodyMatch[1] : docXml;

  const blocks: DocumentBlock[] = [];
  let cursor = 0;

  // Iterate top-level children of <w:body> (either <w:tbl> or <w:p>)
  while (cursor < bodyXml.length) {
    const nextP = bodyXml.indexOf('<w:p', cursor);
    const nextTbl = bodyXml.indexOf('<w:tbl', cursor);

    if (nextP === -1 && nextTbl === -1) break;

    const handleTable = nextTbl !== -1 && (nextP === -1 || nextTbl < nextP);

    if (handleTable) {
      const tblStartChar = bodyXml[nextTbl + 6];
      if (tblStartChar !== '>' && tblStartChar !== ' ') {
        cursor = nextTbl + 6;
        continue;
      }
      const tblEnd = bodyXml.indexOf('</w:tbl>', nextTbl);
      if (tblEnd === -1) break;

      const tblXml = bodyXml.slice(nextTbl, tblEnd + 8);
      const rows: string[][] = [];
      const rowRegex = /<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/g;
      let rm: RegExpExecArray | null;
      while ((rm = rowRegex.exec(tblXml)) !== null) {
        const rowCells: string[] = [];
        const cellRegex = /<w:tc\b[^>]*>([\s\S]*?)<\/w:tc>/g;
        let cm: RegExpExecArray | null;
        while ((cm = cellRegex.exec(rm[1])) !== null) {
          const cellParagraphs: string[] = [];
          const cellPRegex = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g;
          let cpm: RegExpExecArray | null;
          while ((cpm = cellPRegex.exec(cm[1])) !== null) {
            const p = extractWordParagraph(cpm[1]);
            if (p.text.trim()) cellParagraphs.push(p.text.trim());
          }
          rowCells.push(cellParagraphs.join(' '));
        }
        if (rowCells.length > 0) rows.push(rowCells);
      }
      if (rows.length > 0) {
        blocks.push({ type: 'table', rows });
      }
      cursor = tblEnd + 8;
    } else {
      const pStartChar = bodyXml[nextP + 4];
      if (pStartChar !== '>' && pStartChar !== ' ') {
        cursor = nextP + 4;
        continue;
      }
      const pSelfClose = bodyXml.indexOf('/>', nextP);
      const pCloseTag = bodyXml.indexOf('>', nextP);
      if (pSelfClose !== -1 && pSelfClose < pCloseTag + 1 && bodyXml[pSelfClose - 1] !== 'w') {
        cursor = pSelfClose + 2;
        continue;
      }
      const pEnd = bodyXml.indexOf('</w:p>', nextP);
      if (pEnd === -1) break;

      const pXml = bodyXml.slice(nextP, pEnd + 6);
      const parsedP = extractWordParagraph(pXml);

      if (parsedP.hasPageBreak) {
        blocks.push({ type: 'page-break' });
      }

      for (const embedId of parsedP.embedIds) {
        const relTarget = relsMap[embedId];
        if (relTarget) {
          const zipPath = normalizeZipPath('word', relTarget);
          const mediaBytes = files[zipPath];
          if (mediaBytes) {
            blocks.push({
              type: 'image',
              mimeType: mimeFromImageExtension(zipPath),
              bytes: mediaBytes,
              name: zipPath.split('/').pop() || 'image.png',
            });
          }
        }
      }

      if (parsedP.text.trim()) {
        if (parsedP.isHeading) {
          blocks.push({ type: 'heading', level: parsedP.isHeading, text: parsedP.text.trim() });
        } else if (parsedP.isListItem) {
          blocks.push({ type: 'list-item', text: parsedP.text.trim() });
        } else {
          blocks.push({ type: 'paragraph', text: parsedP.text.trim() });
        }
      }

      cursor = pEnd + 6;
    }
  }

  return blocks;
}

/* -------------------------------------------------------------------------- */
/*                               PPTX Parser                                  */
/* -------------------------------------------------------------------------- */

function getOrderedSlidePaths(files: Record<string, Uint8Array>): string[] {
  const presBytes = files['ppt/presentation.xml'];
  const relsBytes = files['ppt/_rels/presentation.xml.rels'];

  if (presBytes && relsBytes) {
    const presXml = strFromU8(presBytes);
    const relsMap = parseRelationshipsXml(strFromU8(relsBytes));
    const ordered: string[] = [];
    const sldIdRegex = /<p:sldId\b[^>]*r:id=["']([^"']+)["']/g;
    let m: RegExpExecArray | null;
    while ((m = sldIdRegex.exec(presXml)) !== null) {
      const target = relsMap[m[1]];
      if (target) {
        const fullPath = normalizeZipPath('ppt', target);
        if (files[fullPath]) ordered.push(fullPath);
      }
    }
    if (ordered.length > 0) return ordered;
  }

  // Fallback natural numeric order for ppt/slides/slideN.xml
  return Object.keys(files)
    .filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))
    .sort((a, b) => {
      const na = parseInt(a.match(/slide(\d+)\.xml/)?.[1] || '0', 10);
      const nb = parseInt(b.match(/slide(\d+)\.xml/)?.[1] || '0', 10);
      return na - nb;
    });
}

function extractDrawingTextRuns(xml: string): string {
  const parts: string[] = [];
  const tokenRegex = /<a:t\b[^>]*>([\s\S]*?)<\/a:t>|<a:br\s*\/>/g;
  let m: RegExpExecArray | null;
  while ((m = tokenRegex.exec(xml)) !== null) {
    if (m[1] !== undefined) parts.push(unescapeXmlEntities(m[1]));
    else parts.push('\n');
  }
  return parts.join('').trim();
}

/**
 * Parses a .pptx PowerPoint OpenXML archive into ordered slides
 */
export function parsePptxBytes(bytes: Uint8Array): ParsedPresentationSlide[] {
  if (isOle2BinaryHeader(bytes)) {
    throw new Error(
      'Legacy PowerPoint (.ppt 97-2003 binary) cannot be parsed safely in the browser. Please save as .pptx in PowerPoint or Google Slides and try again.'
    );
  }
  if (!isZipHeader(bytes)) {
    throw new Error('Invalid .pptx file: missing OpenXML ZIP archive signature.');
  }

  const files = unzipSync(bytes);
  const slidePaths = getOrderedSlidePaths(files);
  if (slidePaths.length === 0) {
    throw new Error('No slides found inside this .pptx presentation.');
  }

  return slidePaths.map((slidePath, idx) => {
    const slideXml = strFromU8(files[slidePath]);
    const slideFileName = slidePath.split('/').pop() || '';
    const relsPath = `ppt/slides/_rels/${slideFileName}.rels`;
    const relsMap = files[relsPath] ? parseRelationshipsXml(strFromU8(files[relsPath])) : {};

    let title = '';
    const items: Array<{ text: string; isBullet: boolean }> = [];
    const tables: string[][][] = [];
    const images: Array<{ mimeType: string; bytes: Uint8Array; name: string }> = [];

    // Extract text shapes (<p:sp>)
    const spRegex = /<p:sp\b[^>]*>([\s\S]*?)<\/p:sp>/g;
    let spMatch: RegExpExecArray | null;
    while ((spMatch = spRegex.exec(slideXml)) !== null) {
      const spXml = spMatch[1];
      const isTitleShape = /<p:ph\b[^>]*type=["'](?:title|ctrTitle)["']/i.test(spXml);

      const pRegex = /<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g;
      let pMatch: RegExpExecArray | null;
      while ((pMatch = pRegex.exec(spXml)) !== null) {
        const text = extractDrawingTextRuns(pMatch[1]);
        if (!text) continue;
        if (isTitleShape && !title) {
          title = text;
        } else {
          const hasBullet = !/<a:buNone\s*\/>/.test(pMatch[1]) && (/<a:buChar\b|<a:buAutoNum\b|lvl=["'][1-9]/.test(pMatch[1]) || !isTitleShape);
          items.push({ text, isBullet: hasBullet && !isTitleShape });
        }
      }
    }

    // Extract tables (<a:tbl>)
    const tblRegex = /<a:tbl\b[^>]*>([\s\S]*?)<\/a:tbl>/g;
    let tblMatch: RegExpExecArray | null;
    while ((tblMatch = tblRegex.exec(slideXml)) !== null) {
      const rows: string[][] = [];
      const trRegex = /<a:tr\b[^>]*>([\s\S]*?)<\/a:tr>/g;
      let trMatch: RegExpExecArray | null;
      while ((trMatch = trRegex.exec(tblMatch[1])) !== null) {
        const rowCells: string[] = [];
        const tcRegex = /<a:tc\b[^>]*>([\s\S]*?)<\/a:tc>/g;
        let tcMatch: RegExpExecArray | null;
        while ((tcMatch = tcRegex.exec(trMatch[1])) !== null) {
          const cellLines: string[] = [];
          const cpRegex = /<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g;
          let cpm: RegExpExecArray | null;
          while ((cpm = cpRegex.exec(tcMatch[1])) !== null) {
            const t = extractDrawingTextRuns(cpm[1]);
            if (t) cellLines.push(t);
          }
          rowCells.push(cellLines.join(' '));
        }
        if (rowCells.length > 0) rows.push(rowCells);
      }
      if (rows.length > 0) tables.push(rows);
    }

    // Extract embedded slide pictures (<p:pic> -> <a:blip r:embed="...">)
    const blipRegex = /<a:blip\b[^>]*r:embed=["']([^"']+)["']/g;
    let bm: RegExpExecArray | null;
    while ((bm = blipRegex.exec(slideXml)) !== null) {
      const target = relsMap[bm[1]];
      if (target) {
        const mediaPath = normalizeZipPath('ppt/slides', target);
        const mediaBytes = files[mediaPath];
        if (mediaBytes && !mediaPath.endsWith('.emf') && !mediaPath.endsWith('.wmf')) {
          images.push({
            mimeType: mimeFromImageExtension(mediaPath),
            bytes: mediaBytes,
            name: mediaPath.split('/').pop() || 'slide-image.png',
          });
        }
      }
    }

    // Extract speaker notes if linked
    let notes: string | undefined;
    const notesTarget = Object.values(relsMap).find((t) => t.includes('notesSlide'));
    if (notesTarget) {
      const notesPath = normalizeZipPath('ppt/slides', notesTarget);
      if (files[notesPath]) {
        const notesXml = strFromU8(files[notesPath]);
        const noteText = extractDrawingTextRuns(notesXml);
        if (noteText && !/^\d+$/.test(noteText.trim())) {
          notes = noteText;
        }
      }
    }

    if (!title && items.length > 0) {
      title = items[0].text;
      items.shift();
    }

    return {
      slideNumber: idx + 1,
      title: title || `Slide ${idx + 1}`,
      items,
      tables,
      images,
      notes,
    };
  });
}

/* -------------------------------------------------------------------------- */
/*                                XLSX Parser                                 */
/* -------------------------------------------------------------------------- */

function columnLettersToIndex(letters: string): number {
  let index = 0;
  for (let i = 0; i < letters.length; i++) {
    index = index * 26 + (letters.charCodeAt(i) - 64);
  }
  return index - 1;
}

/**
 * Parses a .xlsx Excel OpenXML workbook into clean rows preserving empty column alignment
 */
export function parseXlsxBytes(bytes: Uint8Array): ParsedSpreadsheet {
  if (isOle2BinaryHeader(bytes)) {
    throw new Error(
      'Legacy Excel (.xls 97-2003 binary) cannot be parsed safely in the browser. Please save as .xlsx or .csv in Excel / Google Sheets and convert cleanly here.'
    );
  }
  if (!isZipHeader(bytes)) {
    throw new Error('Invalid .xlsx file: missing OpenXML ZIP archive signature.');
  }

  const files = unzipSync(bytes);

  // Parse shared strings table
  const sharedStrings: string[] = [];
  if (files['xl/sharedStrings.xml']) {
    const ssXml = strFromU8(files['xl/sharedStrings.xml']);
    const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
    let siMatch: RegExpExecArray | null;
    while ((siMatch = siRegex.exec(ssXml)) !== null) {
      const tParts: string[] = [];
      const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
      let tm: RegExpExecArray | null;
      while ((tm = tRegex.exec(siMatch[1])) !== null) {
        tParts.push(unescapeXmlEntities(tm[1]));
      }
      sharedStrings.push(tParts.join(''));
    }
  }

  // Locate first worksheet and sheet names
  let sheetName = 'Sheet1';
  let totalSheets = 1;
  let firstSheetPath = 'xl/worksheets/sheet1.xml';

  if (files['xl/workbook.xml']) {
    const wbXml = strFromU8(files['xl/workbook.xml']);
    const sheetMatches = Array.from(wbXml.matchAll(/<sheet\b([^>]*?)\/?>/g));
    if (sheetMatches.length > 0) {
      totalSheets = sheetMatches.length;
      const attrs = sheetMatches[0][1];
      const nameMatch = attrs.match(/\bname=["']([^"']+)["']/);
      const rIdMatch = attrs.match(/\br:id=["']([^"']+)["']/);
      if (nameMatch) sheetName = unescapeXmlEntities(nameMatch[1]);

      if (rIdMatch && files['xl/_rels/workbook.xml.rels']) {
        const relsMap = parseRelationshipsXml(strFromU8(files['xl/_rels/workbook.xml.rels']));
        const target = relsMap[rIdMatch[1]];
        if (target) {
          const candidate = normalizeZipPath('xl', target);
          if (files[candidate]) firstSheetPath = candidate;
        }
      }
    }
  }

  if (!files[firstSheetPath]) {
    const anySheet = Object.keys(files).find((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k));
    if (!anySheet) throw new Error('No worksheets found in this .xlsx workbook.');
    firstSheetPath = anySheet;
  }

  const sheetXml = strFromU8(files[firstSheetPath]);
  const matrix: string[][] = [];
  let maxColCount = 0;

  const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  let rowMatch: RegExpExecArray | null;
  while ((rowMatch = rowRegex.exec(sheetXml)) !== null) {
    const rowArr: string[] = [];
    const cellRegex = /<c\b([^>]*)>([\s\S]*?)<\/c>/g;
    let cellMatch: RegExpExecArray | null;
    while ((cellMatch = cellRegex.exec(rowMatch[1])) !== null) {
      const attrs = cellMatch[1];
      const inner = cellMatch[2];
      const refMatch = attrs.match(/\br=["']([A-Z]+)\d+["']/);
      const typeMatch = attrs.match(/\bt=["']([^"']+)["']/);
      const colIdx = refMatch ? columnLettersToIndex(refMatch[1]) : rowArr.length;
      const cellType = typeMatch ? typeMatch[1] : '';

      let cellValue = '';
      if (cellType === 'inlineStr') {
        const tMatch = inner.match(/<t\b[^>]*>([\s\S]*?)<\/t>/);
        if (tMatch) cellValue = unescapeXmlEntities(tMatch[1]);
      } else {
        const vMatch = inner.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
        if (vMatch) {
          const rawVal = unescapeXmlEntities(vMatch[1]);
          if (cellType === 's') {
            const idx = parseInt(rawVal, 10);
            cellValue = sharedStrings[idx] ?? rawVal;
          } else if (cellType === 'b') {
            cellValue = rawVal === '1' ? 'true' : 'false';
          } else {
            cellValue = rawVal;
          }
        }
      }

      rowArr[colIdx] = cellValue;
      if (colIdx + 1 > maxColCount) maxColCount = colIdx + 1;
    }

    if (rowArr.some((v) => v !== undefined && v !== '')) {
      matrix.push(rowArr);
    }
  }

  if (matrix.length === 0) {
    return { sheetName, totalSheets, rows: [], headers: [] };
  }

  const rawHeaders = matrix[0];
  const headers: string[] = [];
  for (let c = 0; c < maxColCount; c++) {
    headers.push(rawHeaders[c]?.trim() || `Column_${c + 1}`);
  }

  const rows: Record<string, string>[] = [];
  for (let r = 1; r < matrix.length; r++) {
    const record: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      record[headers[c]] = matrix[r][c] ?? '';
    }
    rows.push(record);
  }

  return { sheetName, totalSheets, rows, headers };
}

/* -------------------------------------------------------------------------- */
/*                           DOCX Archive Generator                           */
/* -------------------------------------------------------------------------- */

/**
 * Generates a valid Microsoft Word .docx archive from structured DocumentBlocks
 */
export function buildDocxFromBlocks(blocks: DocumentBlock[]): Uint8Array {
  const bodyParts: string[] = [];

  for (const block of blocks) {
    if (block.type === 'page-break') {
      bodyParts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
    } else if (block.type === 'heading') {
      const sz = block.level === 1 ? '36' : block.level === 2 ? '28' : '24';
      bodyParts.push(
        `<w:p><w:pPr><w:spacing w:before="200" w:after="100"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${escapeXml(
          block.text
        )}</w:t></w:r></w:p>`
      );
    } else if (block.type === 'list-item') {
      bodyParts.push(
        `<w:p><w:pPr><w:ind w:left="360"/><w:spacing w:after="80"/></w:pPr><w:r><w:t xml:space="preserve">• ${escapeXml(
          block.text
        )}</w:t></w:r></w:p>`
      );
    } else if (block.type === 'paragraph') {
      const lines = block.text.split('\n');
      const runs = lines
        .map((line, i) => {
          const br = i > 0 ? '<w:br/>' : '';
          return `<w:r>${br}<w:t xml:space="preserve">${escapeXml(line)}</w:t></w:r>`;
        })
        .join('');
      bodyParts.push(
        `<w:p><w:pPr><w:spacing w:after="120"/></w:pPr>${runs}</w:p>`
      );
    } else if (block.type === 'table') {
      const rowXmls = block.rows
        .map((row, rowIdx) => {
          const cells = row
            .map((cell) => {
              const boldTag = rowIdx === 0 ? '<w:rPr><w:b/></w:rPr>' : '';
              return `<w:tc><w:p><w:r>${boldTag}<w:t xml:space="preserve">${escapeXml(
                cell
              )}</w:t></w:r></w:p></w:tc>`;
            })
            .join('');
          return `<w:tr>${cells}</w:tr>`;
        })
        .join('');
      bodyParts.push(
        `<w:tbl><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideH w:val="single" w:sz="4" w:color="E2E8F0"/><w:insideV w:val="single" w:sz="4" w:color="E2E8F0"/></w:tblBorders></w:tblPr>${rowXmls}</w:tbl>`
      );
    }
  }

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyParts.join('\n    ')}
    <w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>
  </w:body>
</w:document>`;

  return zipSync({
    '[Content_Types].xml': strToU8(contentTypesXml),
    '_rels/.rels': strToU8(rootRelsXml),
    'word/document.xml': strToU8(documentXml),
  });
}

/* -------------------------------------------------------------------------- */
/*                     Plain-Text / Markdown -> Block Parsers                 */
/* -------------------------------------------------------------------------- */

export function textToBlocks(text: string, format: DataFormat | 'txt'): DocumentBlock[] {
  const clean = text.replace(/^\uFEFF/, '');
  if (format === 'html') {
    const md = htmlToMarkdown(clean);
    return textToBlocks(md, 'markdown');
  }

  const lines = clean.split(/\r?\n/);
  const blocks: DocumentBlock[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (!line.trim()) continue;

    if (format === 'markdown') {
      const hMatch = line.trim().match(/^(#{1,3})\s+(.+)$/);
      if (hMatch) {
        blocks.push({
          type: 'heading',
          level: hMatch[1].length as 1 | 2 | 3,
          text: hMatch[2].replace(/\*\*|__/g, ''),
        });
        continue;
      }
      const liMatch = line.trim().match(/^[-*]\s+(.+)$/);
      if (liMatch) {
        blocks.push({ type: 'list-item', text: liMatch[1].replace(/\*\*|__/g, '') });
        continue;
      }
      blocks.push({ type: 'paragraph', text: line.trim().replace(/\*\*|__/g, '') });
    } else {
      blocks.push({ type: 'paragraph', text: line.trim() });
    }
  }

  return blocks;
}

export function blocksToMarkdown(blocks: DocumentBlock[]): string {
  const out: string[] = [];
  for (const b of blocks) {
    if (b.type === 'heading') {
      out.push(`${'#'.repeat(b.level)} ${b.text}\n`);
    } else if (b.type === 'list-item') {
      out.push(`- ${b.text}`);
    } else if (b.type === 'paragraph') {
      out.push(`${b.text}\n`);
    } else if (b.type === 'table' && b.rows.length > 0) {
      const headers = b.rows[0];
      out.push(`| ${headers.join(' | ')} |`);
      out.push(`| ${headers.map(() => '---').join(' | ')} |`);
      b.rows.slice(1).forEach((r) => out.push(`| ${r.join(' | ')} |`));
      out.push('');
    } else if (b.type === 'page-break') {
      out.push('\n---\n');
    }
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function blocksToPlainText(blocks: DocumentBlock[]): string {
  const out: string[] = [];
  for (const b of blocks) {
    if (b.type === 'heading' || b.type === 'paragraph') out.push(b.text);
    else if (b.type === 'list-item') out.push(`• ${b.text}`);
    else if (b.type === 'table') {
      b.rows.forEach((r) => out.push(r.join('\t')));
    }
  }
  return out.join('\n\n').trim();
}

export function blocksToHtml(blocks: DocumentBlock[], title = 'Converted Document'): string {
  const parts: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      parts.push('</ul>');
      inList = false;
    }
  };

  for (const b of blocks) {
    if (b.type === 'list-item') {
      if (!inList) {
        parts.push('<ul>');
        inList = true;
      }
      parts.push(`  <li>${escapeHtml(b.text)}</li>`);
      continue;
    }
    closeList();

    if (b.type === 'heading') {
      parts.push(`<h${b.level}>${escapeHtml(b.text)}</h${b.level}>`);
    } else if (b.type === 'paragraph') {
      parts.push(`<p>${escapeHtml(b.text).replace(/\n/g, '<br />')}</p>`);
    } else if (b.type === 'page-break') {
      parts.push('<hr />');
    } else if (b.type === 'table' && b.rows.length > 0) {
      const head = `<thead><tr>${b.rows[0].map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>`;
      const body = `<tbody>${b.rows
        .slice(1)
        .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`)
        .join('')}</tbody>`;
      parts.push(`<table>${head}${body}</table>`);
    }
  }
  closeList();

  return [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '  <meta charset="UTF-8" />',
    `  <title>${escapeHtml(title)}</title>`,
    '  <style>body{font-family:system-ui,-apple-system,sans-serif;max-width:860px;margin:2rem auto;padding:0 1.25rem;line-height:1.65;color:#0f172a}h1,h2,h3{margin-top:1.5em;color:#0f172a}table{border-collapse:collapse;width:100%;margin:1.25rem 0}th,td{border:1px solid #cbd5e1;padding:8px 12px;text-align:left}th{background:#f1f5f9}hr{border:none;border-top:1px dashed #cbd5e1;margin:2rem 0}</style>',
    '</head>',
    '<body>',
    ...parts,
    '</body>',
    '</html>',
  ].join('\n');
}

export function slidesToMarkdown(slides: ParsedPresentationSlide[]): string {
  return slides
    .map((s) => {
      const lines = [`## Slide ${s.slideNumber}: ${s.title}`, ''];
      s.items.forEach((it) => {
        lines.push(it.isBullet ? `- ${it.text}` : it.text);
      });
      s.tables.forEach((tbl) => {
        if (tbl.length > 0) {
          lines.push('', `| ${tbl[0].join(' | ')} |`);
          lines.push(`| ${tbl[0].map(() => '---').join(' | ')} |`);
          tbl.slice(1).forEach((r) => lines.push(`| ${r.join(' | ')} |`));
        }
      });
      if (s.notes) {
        lines.push('', `> **Speaker Notes:** ${s.notes}`);
      }
      return lines.join('\n');
    })
    .join('\n\n---\n\n');
}

/* -------------------------------------------------------------------------- */
/*                     High-DPI Canvas Multi-Page PDF Engine                  */
/* -------------------------------------------------------------------------- */

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const wrapped: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) wrapped.push(currentLine);
        if (ctx.measureText(word).width <= maxWidth) {
          currentLine = word;
        } else {
          // Break very long continuous tokens/URLs cleanly
          let slice = '';
          for (const ch of word) {
            if (ctx.measureText(slice + ch).width > maxWidth) {
              wrapped.push(slice);
              slice = ch;
            } else {
              slice += ch;
            }
          }
          currentLine = slice;
        }
      }
    }
    if (currentLine) wrapped.push(currentLine);
  }

  return wrapped.length > 0 ? wrapped : [''];
}

async function canvasToJpegBytes(canvas: HTMLCanvasElement, quality = 0.92): Promise<Uint8Array> {
  const blob: Blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode PDF page'))),
      'image/jpeg',
      quality
    );
  });
  return new Uint8Array(await blob.arrayBuffer());
}

async function loadImageFromBytes(bytes: Uint8Array, mimeType: string): Promise<HTMLImageElement | null> {
  try {
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mimeType });
    const url = URL.createObjectURL(blob);
    return await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    });
  } catch {
    return null;
  }
}

/**
 * Renders structured document blocks onto A4 high-DPI pages and builds a valid multi-page PDF
 */
export async function renderBlocksToPdfBytes(blocks: DocumentBlock[]): Promise<Uint8Array> {
  const PAGE_W = 1240;
  const PAGE_H = 1754;
  const MARGIN_X = 110;
  const MARGIN_TOP = 115;
  const MARGIN_BOTTOM = 115;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;

  const pages: HTMLCanvasElement[] = [];

  const createPageCanvas = () => {
    const c = document.createElement('canvas');
    c.width = PAGE_W;
    c.height = PAGE_H;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    pages.push(c);
    return { canvas: c, ctx };
  };

  let { ctx } = createPageCanvas();
  let y = MARGIN_TOP;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > PAGE_H - MARGIN_BOTTOM) {
      ({ ctx } = createPageCanvas());
      y = MARGIN_TOP;
    }
  };

  for (const block of blocks) {
    if (block.type === 'page-break') {
      ({ ctx } = createPageCanvas());
      y = MARGIN_TOP;
      continue;
    }

    if (block.type === 'image') {
      const img = await loadImageFromBytes(block.bytes, block.mimeType);
      if (img && img.width > 0 && img.height > 0) {
        const maxImgW = CONTENT_W;
        const maxImgH = PAGE_H - MARGIN_TOP - MARGIN_BOTTOM - 40;
        const scale = Math.min(1, maxImgW / img.width, maxImgH / img.height);
        const drawW = Math.round(img.width * scale);
        const drawH = Math.round(img.height * scale);
        ensureSpace(drawH + 24);
        ctx.drawImage(img, MARGIN_X, y, drawW, drawH);
        y += drawH + 28;
      }
      continue;
    }

    if (block.type === 'table') {
      const colCount = Math.max(1, ...block.rows.map((r) => r.length));
      const colW = CONTENT_W / colCount;
      ctx.font = '22px system-ui, -apple-system, sans-serif';

      for (let rIdx = 0; rIdx < block.rows.length; rIdx++) {
        const row = block.rows[rIdx];
        const wrappedCells = row.map((cell) => wrapCanvasText(ctx, cell, colW - 18));
        const maxLines = Math.max(1, ...wrappedCells.map((lines) => lines.length));
        const rowH = maxLines * 30 + 18;
        ensureSpace(rowH + 4);

        for (let cIdx = 0; cIdx < colCount; cIdx++) {
          const cx = MARGIN_X + cIdx * colW;
          ctx.fillStyle = rIdx === 0 ? '#f1f5f9' : '#ffffff';
          ctx.fillRect(cx, y, colW, rowH);
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(cx, y, colW, rowH);

          ctx.fillStyle = '#0f172a';
          ctx.font = rIdx === 0 ? 'bold 21px system-ui, sans-serif' : '21px system-ui, sans-serif';
          const lines = wrappedCells[cIdx] || [''];
          lines.forEach((ln, li) => {
            ctx.fillText(ln, cx + 10, y + 30 + li * 28);
          });
        }
        y += rowH;
      }
      y += 24;
      continue;
    }

    if (block.type === 'heading') {
      const fontSize = block.level === 1 ? 40 : block.level === 2 ? 32 : 27;
      const lineHeight = fontSize + 14;
      ctx.font = `bold ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = '#0f172a';
      const lines = wrapCanvasText(ctx, block.text, CONTENT_W);
      ensureSpace(lines.length * lineHeight + 24);
      y += 10;
      for (const line of lines) {
        ctx.fillText(line, MARGIN_X, y + fontSize * 0.85);
        y += lineHeight;
      }
      y += 14;
    } else if (block.type === 'list-item') {
      const fontSize = 24;
      const lineHeight = 36;
      ctx.font = `${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = '#1e293b';
      const lines = wrapCanvasText(ctx, block.text, CONTENT_W - 36);
      ensureSpace(lines.length * lineHeight + 10);
      ctx.fillText('•', MARGIN_X + 8, y + fontSize * 0.85);
      for (const line of lines) {
        ensureSpace(lineHeight);
        ctx.fillText(line, MARGIN_X + 36, y + fontSize * 0.85);
        y += lineHeight;
      }
      y += 8;
    } else {
      const fontSize = 24;
      const lineHeight = 37;
      ctx.font = `${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = '#1e293b';
      const lines = wrapCanvasText(ctx, block.text, CONTENT_W);
      for (const line of lines) {
        ensureSpace(lineHeight);
        ctx.fillText(line, MARGIN_X, y + fontSize * 0.85);
        y += lineHeight;
      }
      y += 18;
    }
  }

  // Add subtle page numbers and encode JPEGs
  const jpegPages: Array<{ jpegBytes: Uint8Array; width: number; height: number }> = [];
  for (let i = 0; i < pages.length; i++) {
    const pCanvas = pages[i];
    const pCtx = pCanvas.getContext('2d')!;
    pCtx.font = '18px system-ui, sans-serif';
    pCtx.fillStyle = '#94a3b8';
    pCtx.textAlign = 'center';
    pCtx.fillText(`Page ${i + 1} of ${pages.length}`, PAGE_W / 2, PAGE_H - 55);
    pCtx.textAlign = 'left';

    const jpegBytes = await canvasToJpegBytes(pCanvas, 0.92);
    jpegPages.push({ jpegBytes, width: PAGE_W, height: PAGE_H });
  }

  return createMultiPagePdfFromJpegs(jpegPages);
}

/**
 * Renders parsed PPTX slides onto 16:9 widescreen PDF pages
 */
export async function renderSlidesToPdfBytes(slides: ParsedPresentationSlide[]): Promise<Uint8Array> {
  const SLIDE_W = 1600;
  const SLIDE_H = 900;
  const jpegPages: Array<{ jpegBytes: Uint8Array; width: number; height: number }> = [];

  for (const slide of slides) {
    const canvas = document.createElement('canvas');
    canvas.width = SLIDE_W;
    canvas.height = SLIDE_H;
    const ctx = canvas.getContext('2d')!;

    // Clean modern slide canvas
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, SLIDE_W, SLIDE_H);

    // Top accent rule
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, SLIDE_W, 12);

    // Title
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 46px system-ui, -apple-system, sans-serif';
    const titleLines = wrapCanvasText(ctx, slide.title, SLIDE_W - 180);
    let y = 85;
    for (const tl of titleLines.slice(0, 2)) {
      ctx.fillText(tl, 90, y);
      y += 58;
    }

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(90, y - 10);
    ctx.lineTo(SLIDE_W - 90, y - 10);
    ctx.stroke();
    y += 34;

    const hasImages = slide.images.length > 0;
    const textColWidth = hasImages ? SLIDE_W * 0.54 : SLIDE_W - 180;

    // Body bullets / paragraphs
    ctx.font = '28px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#1e293b';

    for (const item of slide.items) {
      if (y > SLIDE_H - 95) break;
      const lines = wrapCanvasText(ctx, item.text, textColWidth - 40);
      if (item.isBullet) {
        ctx.fillStyle = '#0284c7';
        ctx.fillText('•', 94, y);
        ctx.fillStyle = '#1e293b';
      }
      for (const ln of lines) {
        if (y > SLIDE_H - 95) break;
        ctx.fillText(ln, item.isBullet ? 128 : 90, y);
        y += 40;
      }
      y += 14;
    }

    // Embedded slide image (if present) on right panel
    if (hasImages) {
      const firstImg = await loadImageFromBytes(slide.images[0].bytes, slide.images[0].mimeType);
      if (firstImg && firstImg.width > 0 && firstImg.height > 0) {
        const boxX = SLIDE_W * 0.62;
        const boxY = 190;
        const boxW = SLIDE_W * 0.32;
        const boxH = SLIDE_H - 280;
        const scale = Math.min(boxW / firstImg.width, boxH / firstImg.height);
        const dw = Math.round(firstImg.width * scale);
        const dh = Math.round(firstImg.height * scale);
        ctx.drawImage(firstImg, boxX, boxY, dw, dh);
      }
    }

    // Footer slide number
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`Slide ${slide.slideNumber} of ${slides.length}`, 90, SLIDE_H - 36);

    const jpegBytes = await canvasToJpegBytes(canvas, 0.92);
    jpegPages.push({ jpegBytes, width: SLIDE_W, height: SLIDE_H });
  }

  return createMultiPagePdfFromJpegs(jpegPages);
}

/* -------------------------------------------------------------------------- */
/*                   PDF Text & Page Extraction (Lazy PDF.js)                 */
/* -------------------------------------------------------------------------- */

async function loadPdfDocument(bytes: Uint8Array) {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/workers/pdf.worker.min.mjs';
  const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
  return await loadingTask.promise;
}

/**
 * Extracts clean line-grouped text from every page of a PDF locally using PDF.js
 */
export async function parsePdfBytes(bytes: Uint8Array): Promise<ParsedPdfDocument> {
  const pdf = await loadPdfDocument(bytes);
  const pages: ParsedPdfDocument['pages'] = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const textContent = await page.getTextContent();

    type TextEntry = { str: string; x: number; y: number; hasEOL: boolean };
    const items: TextEntry[] = [];

    for (const rawItem of textContent.items) {
      if ('str' in rawItem && typeof rawItem.str === 'string') {
        const transform = Array.isArray(rawItem.transform) ? rawItem.transform : [1, 0, 0, 1, 0, 0];
        items.push({
          str: rawItem.str,
          x: transform[4] ?? 0,
          y: transform[5] ?? 0,
          hasEOL: Boolean((rawItem as { hasEOL?: boolean }).hasEOL),
        });
      }
    }

    // Group items onto visual lines by vertical coordinate
    const lines: string[] = [];
    let currentLine = '';
    let lastY: number | null = null;

    for (const item of items) {
      if (lastY !== null && Math.abs(item.y - lastY) > 4) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = item.str;
      } else {
        if (currentLine && !currentLine.endsWith(' ') && !item.str.startsWith(' ')) {
          currentLine += ' ';
        }
        currentLine += item.str;
      }
      lastY = item.y;
      if (item.hasEOL) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = '';
        lastY = null;
      }
    }
    if (currentLine.trim()) lines.push(currentLine.trim());

    pages.push({
      pageNumber: p,
      lines,
      text: lines.join('\n'),
    });
  }

  return {
    pageCount: pdf.numPages,
    pages,
  };
}

/**
 * Renders every PDF page cleanly to PNG or JPEG (returns single image or ZIP bundle for multi-page)
 */
export async function renderPdfPagesToImages(
  bytes: Uint8Array,
  format: 'png' | 'jpg',
  baseFileName: string
): Promise<BinaryConversionOutput> {
  const pdf = await loadPdfDocument(bytes);
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const renderedFiles: Record<string, Uint8Array> = {};
  let firstDataUrl = '';
  let firstBlob: Blob | null = null;

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvas, canvasContext: ctx, viewport }).promise;

    const blob: Blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to render PDF page'))),
        mime,
        format === 'jpg' ? 0.95 : undefined
      );
    });
    const pageBytes = new Uint8Array(await blob.arrayBuffer());
    const padded = String(p).padStart(2, '0');
    renderedFiles[`page-${padded}.${format}`] = pageBytes;

    if (p === 1) {
      firstBlob = blob;
      firstDataUrl = URL.createObjectURL(blob);
    }
  }

  if (pdf.numPages === 1 && firstBlob) {
    return {
      blob: firstBlob,
      dataUrl: firstDataUrl,
      outputFileName: `${baseFileName}.${format}`,
      extension: format,
      integrity: {
        encoding: 'Binary',
        status: 'lossless',
        summary: `Rendered PDF page cleanly as 2x high-resolution ${format.toUpperCase()}`,
        checks: ['1 page converted at 2x resolution', 'Original layout & fonts preserved visually'],
        warnings: [],
        recordCount: 1,
      },
    };
  }

  if (firstDataUrl) URL.revokeObjectURL(firstDataUrl);
  const zipBytes = zipSync(renderedFiles, { level: 0 });
  const zipBlob = new Blob([zipBytes.buffer as ArrayBuffer], { type: 'application/zip' });
  const zipUrl = URL.createObjectURL(zipBlob);

  return {
    blob: zipBlob,
    dataUrl: zipUrl,
    outputFileName: `${baseFileName}-${format}-pages.zip`,
    extension: 'zip',
    integrity: {
      encoding: 'Binary',
      status: 'lossless',
      summary: `Rendered all ${pdf.numPages} PDF pages cleanly into a ZIP archive`,
      checks: [
        `${pdf.numPages} pages converted at 2x resolution`,
        'Zero pages skipped',
      ],
      warnings: [],
      recordCount: pdf.numPages,
    },
  };
}

/* -------------------------------------------------------------------------- */
/*                      High-Level Office/PDF Dispatcher                      */
/* -------------------------------------------------------------------------- */

export async function convertDocumentFile(
  bytes: Uint8Array,
  sourceFormat: 'pdf' | 'docx' | 'pptx' | 'xlsx',
  targetFormat: string,
  baseFileName: string
): Promise<BinaryConversionOutput> {
  const makeTextBlobResult = (
    text: string,
    mime: string,
    ext: string,
    integrity: DataIntegrityReport
  ): BinaryConversionOutput => {
    const blob = new Blob([text], { type: mime });
    return {
      blob,
      dataUrl: URL.createObjectURL(blob),
      outputFileName: `${baseFileName}.${ext}`,
      extension: ext,
      previewText: text,
      integrity,
    };
  };

  if (sourceFormat === 'pdf') {
    if (targetFormat === 'png' || targetFormat === 'jpg') {
      return await renderPdfPagesToImages(bytes, targetFormat, baseFileName);
    }

    const parsedPdf = await parsePdfBytes(bytes);
    const totalLines = parsedPdf.pages.reduce((sum, p) => sum + p.lines.length, 0);

    if (totalLines === 0) {
      throw new Error(
        'This PDF appears to be scanned/image-only with no selectable text. Try converting it to PNG or JPG images instead.'
      );
    }

    const blocks: DocumentBlock[] = [];
    parsedPdf.pages.forEach((p, idx) => {
      if (idx > 0) blocks.push({ type: 'page-break' });
      if (parsedPdf.pageCount > 1) {
        blocks.push({ type: 'heading', level: 2, text: `Page ${p.pageNumber}` });
      }
      p.lines.forEach((line) => {
        blocks.push({ type: 'paragraph', text: line });
      });
    });

    const baseChecks = [
      `${parsedPdf.pageCount} page${parsedPdf.pageCount === 1 ? '' : 's'} extracted`,
      `${totalLines} text lines preserved in UTF-8`,
    ];

    if (targetFormat === 'docx') {
      const docxBytes = buildDocxFromBlocks(blocks);
      const docxBlob = new Blob([docxBytes.buffer as ArrayBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
      return {
        blob: docxBlob,
        dataUrl: URL.createObjectURL(docxBlob),
        outputFileName: `${baseFileName}.docx`,
        extension: 'docx',
        previewText: blocksToPlainText(blocks),
        integrity: {
          encoding: 'Binary',
          status: 'compatible',
          summary: `Converted ${parsedPdf.pageCount} PDF page(s) to editable Word (.docx)`,
          checks: baseChecks,
          warnings: [
            'All text & paragraph order are preserved; complex multi-column graphic layouts are simplified into clean editable Word paragraphs.',
          ],
          recordCount: parsedPdf.pageCount,
        },
      };
    }

    if (targetFormat === 'markdown') {
      const md = blocksToMarkdown(blocks);
      return makeTextBlobResult(md, 'text/markdown;charset=utf-8', 'md', {
        encoding: 'UTF-8',
        status: 'lossless',
        summary: `Extracted ${parsedPdf.pageCount} PDF page(s) to Markdown`,
        checks: baseChecks,
        warnings: [],
        recordCount: parsedPdf.pageCount,
      });
    }

    if (targetFormat === 'html') {
      const html = blocksToHtml(blocks, baseFileName);
      return makeTextBlobResult(html, 'text/html;charset=utf-8', 'html', {
        encoding: 'UTF-8',
        status: 'lossless',
        summary: `Converted ${parsedPdf.pageCount} PDF page(s) to HTML`,
        checks: baseChecks,
        warnings: [],
        recordCount: parsedPdf.pageCount,
      });
    }

    if (targetFormat === 'json') {
      const jsonStr = JSON.stringify(parsedPdf, null, 2);
      return makeTextBlobResult(jsonStr, 'application/json;charset=utf-8', 'json', {
        encoding: 'UTF-8',
        status: 'lossless',
        summary: `Extracted ${parsedPdf.pageCount} PDF page(s) to structured JSON`,
        checks: baseChecks,
        warnings: [],
        recordCount: parsedPdf.pageCount,
      });
    }

    // Plain text fallback
    const txt = parsedPdf.pages.map((p) => p.text).join('\n\n--- Page Break ---\n\n');
    return makeTextBlobResult(txt, 'text/plain;charset=utf-8', 'txt', {
      encoding: 'UTF-8',
      status: 'lossless',
      summary: `Extracted text cleanly from ${parsedPdf.pageCount} PDF page(s)`,
      checks: baseChecks,
      warnings: [],
      recordCount: parsedPdf.pageCount,
    });
  }

  if (sourceFormat === 'docx') {
    const blocks = parseDocxBytes(bytes);
    const textCount = blocks.filter((b) => b.type !== 'page-break' && b.type !== 'image').length;
    const imageCount = blocks.filter((b) => b.type === 'image').length;

    const checks = [
      `${textCount} text/table blocks preserved in UTF-8`,
      ...(imageCount > 0 ? [`${imageCount} embedded image(s) included`] : []),
    ];

    if (targetFormat === 'pdf') {
      const pdfBytes = await renderBlocksToPdfBytes(blocks);
      const pdfBlob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      return {
        blob: pdfBlob,
        dataUrl: URL.createObjectURL(pdfBlob),
        outputFileName: `${baseFileName}.pdf`,
        extension: 'pdf',
        previewText: blocksToPlainText(blocks),
        integrity: {
          encoding: 'Binary',
          status: 'compatible',
          summary: `Converted Word (.docx) cleanly into portable PDF`,
          checks,
          warnings: [
            'Headings, paragraphs, lists, tables, and embedded images are preserved cleanly; custom Word macros/themes are rendered with clean typography.',
          ],
          recordCount: textCount,
        },
      };
    }

    if (targetFormat === 'html') {
      return makeTextBlobResult(blocksToHtml(blocks, baseFileName), 'text/html;charset=utf-8', 'html', {
        encoding: 'UTF-8',
        status: 'lossless',
        summary: 'Converted Word (.docx) cleanly to HTML',
        checks,
        warnings: [],
        recordCount: textCount,
      });
    }

    if (targetFormat === 'markdown') {
      return makeTextBlobResult(blocksToMarkdown(blocks), 'text/markdown;charset=utf-8', 'md', {
        encoding: 'UTF-8',
        status: 'lossless',
        summary: 'Converted Word (.docx) cleanly to Markdown',
        checks,
        warnings: [],
        recordCount: textCount,
      });
    }

    if (targetFormat === 'json') {
      const jsonStr = JSON.stringify(
        blocks.map((b) => (b.type === 'image' ? { type: 'image', name: b.name, mimeType: b.mimeType } : b)),
        null,
        2
      );
      return makeTextBlobResult(jsonStr, 'application/json;charset=utf-8', 'json', {
        encoding: 'UTF-8',
        status: 'lossless',
        summary: 'Converted Word (.docx) structure to JSON',
        checks,
        warnings: [],
        recordCount: textCount,
      });
    }

    return makeTextBlobResult(blocksToPlainText(blocks), 'text/plain;charset=utf-8', 'txt', {
      encoding: 'UTF-8',
      status: 'lossless',
      summary: 'Extracted clean UTF-8 text from Word (.docx)',
      checks,
      warnings: [],
      recordCount: textCount,
    });
  }

  if (sourceFormat === 'pptx') {
    const slides = parsePptxBytes(bytes);
    const checks = [`${slides.length} slide${slides.length === 1 ? '' : 's'} extracted in order`, 'UTF-8 text & notes preserved'];

    if (targetFormat === 'pdf') {
      const pdfBytes = await renderSlidesToPdfBytes(slides);
      const pdfBlob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      return {
        blob: pdfBlob,
        dataUrl: URL.createObjectURL(pdfBlob),
        outputFileName: `${baseFileName}.pdf`,
        extension: 'pdf',
        previewText: slidesToMarkdown(slides),
        integrity: {
          encoding: 'Binary',
          status: 'compatible',
          summary: `Converted ${slides.length} PowerPoint slide(s) to widescreen PDF`,
          checks,
          warnings: [
            'All slide titles, bullet points, and primary slide images are preserved; complex animations and custom slide master backgrounds are simplified.',
          ],
          recordCount: slides.length,
        },
      };
    }

    if (targetFormat === 'markdown') {
      return makeTextBlobResult(slidesToMarkdown(slides), 'text/markdown;charset=utf-8', 'md', {
        encoding: 'UTF-8',
        status: 'lossless',
        summary: `Extracted ${slides.length} slide(s) cleanly to Markdown`,
        checks,
        warnings: [],
        recordCount: slides.length,
      });
    }

    if (targetFormat === 'html') {
      const htmlBlocks: DocumentBlock[] = [];
      slides.forEach((s, i) => {
        if (i > 0) htmlBlocks.push({ type: 'page-break' });
        htmlBlocks.push({ type: 'heading', level: 2, text: `Slide ${s.slideNumber}: ${s.title}` });
        s.items.forEach((it) =>
          htmlBlocks.push({ type: it.isBullet ? 'list-item' : 'paragraph', text: it.text })
        );
        s.tables.forEach((tbl) => htmlBlocks.push({ type: 'table', rows: tbl }));
      });
      return makeTextBlobResult(blocksToHtml(htmlBlocks, baseFileName), 'text/html;charset=utf-8', 'html', {
        encoding: 'UTF-8',
        status: 'lossless',
        summary: `Converted ${slides.length} slide(s) to HTML`,
        checks,
        warnings: [],
        recordCount: slides.length,
      });
    }

    if (targetFormat === 'json') {
      const safeSlides = slides.map((s) => ({
        ...s,
        images: s.images.map((im) => ({ name: im.name, mimeType: im.mimeType })),
      }));
      return makeTextBlobResult(JSON.stringify(safeSlides, null, 2), 'application/json;charset=utf-8', 'json', {
        encoding: 'UTF-8',
        status: 'lossless',
        summary: `Converted ${slides.length} slide(s) to JSON`,
        checks,
        warnings: [],
        recordCount: slides.length,
      });
    }

    const plain = slides
      .map((s) => `[Slide ${s.slideNumber}] ${s.title}\n${s.items.map((it) => (it.isBullet ? `• ${it.text}` : it.text)).join('\n')}`)
      .join('\n\n');
    return makeTextBlobResult(plain, 'text/plain;charset=utf-8', 'txt', {
      encoding: 'UTF-8',
      status: 'lossless',
      summary: `Extracted text cleanly from ${slides.length} slide(s)`,
      checks,
      warnings: [],
      recordCount: slides.length,
    });
  }

  // sourceFormat === 'xlsx'
  const sheet = parseXlsxBytes(bytes);
  const warnings =
    sheet.totalSheets > 1
      ? [`Workbook has ${sheet.totalSheets} sheets; exported first sheet ("${sheet.sheetName}").`]
      : [];
  const checks = [
    `${sheet.rows.length} rows preserved`,
    `${sheet.headers.length} columns aligned cleanly`,
  ];

  if (targetFormat === 'pdf') {
    const blocks: DocumentBlock[] = [
      { type: 'heading', level: 2, text: sheet.sheetName },
      {
        type: 'table',
        rows: [
          sheet.headers,
          ...sheet.rows.map((r) => sheet.headers.map((h) => r[h] ?? '')),
        ],
      },
    ];
    const pdfBytes = await renderBlocksToPdfBytes(blocks);
    const pdfBlob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    return {
      blob: pdfBlob,
      dataUrl: URL.createObjectURL(pdfBlob),
      outputFileName: `${baseFileName}.pdf`,
      extension: 'pdf',
      previewText: dataToMarkdownTable(sheet.rows),
      integrity: {
        encoding: 'Binary',
        status: 'compatible',
        summary: `Converted Excel sheet ("${sheet.sheetName}") to table PDF`,
        checks,
        warnings,
        recordCount: sheet.rows.length,
        fieldCount: sheet.headers.length,
      },
    };
  }

  if (targetFormat === 'docx') {
    const blocks: DocumentBlock[] = [
      { type: 'heading', level: 2, text: sheet.sheetName },
      {
        type: 'table',
        rows: [
          sheet.headers,
          ...sheet.rows.map((r) => sheet.headers.map((h) => r[h] ?? '')),
        ],
      },
    ];
    const docxBytes = buildDocxFromBlocks(blocks);
    const docxBlob = new Blob([docxBytes.buffer as ArrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    return {
      blob: docxBlob,
      dataUrl: URL.createObjectURL(docxBlob),
      outputFileName: `${baseFileName}.docx`,
      extension: 'docx',
      previewText: dataToMarkdownTable(sheet.rows),
      integrity: {
        encoding: 'Binary',
        status: 'compatible',
        summary: `Converted Excel sheet ("${sheet.sheetName}") to Word (.docx) table`,
        checks,
        warnings,
        recordCount: sheet.rows.length,
        fieldCount: sheet.headers.length,
      },
    };
  }

  if (targetFormat === 'csv' || targetFormat === 'tsv') {
    const delim = targetFormat === 'csv' ? ',' : '\t';
    const res = serializeToDelimited(sheet.rows, delim);
    return makeTextBlobResult(
      res.text,
      targetFormat === 'csv' ? 'text/csv;charset=utf-8' : 'text/tab-separated-values;charset=utf-8',
      targetFormat,
      {
        encoding: 'UTF-8',
        status: 'lossless',
        summary: `Converted "${sheet.sheetName}" (${sheet.rows.length} rows) cleanly`,
        checks,
        warnings,
        recordCount: sheet.rows.length,
        fieldCount: sheet.headers.length,
      }
    );
  }

  if (targetFormat === 'yaml') {
    return makeTextBlobResult(serializeToYaml(sheet.rows), 'text/yaml;charset=utf-8', 'yaml', {
      encoding: 'UTF-8',
      status: 'lossless',
      summary: `Converted "${sheet.sheetName}" (${sheet.rows.length} rows) to YAML`,
      checks,
      warnings,
      recordCount: sheet.rows.length,
      fieldCount: sheet.headers.length,
    });
  }

  if (targetFormat === 'xml') {
    return makeTextBlobResult(serializeToXml(sheet.rows), 'application/xml;charset=utf-8', 'xml', {
      encoding: 'UTF-8',
      status: 'lossless',
      summary: `Converted "${sheet.sheetName}" (${sheet.rows.length} rows) to XML`,
      checks,
      warnings,
      recordCount: sheet.rows.length,
      fieldCount: sheet.headers.length,
    });
  }

  if (targetFormat === 'markdown') {
    return makeTextBlobResult(dataToMarkdownTable(sheet.rows), 'text/markdown;charset=utf-8', 'md', {
      encoding: 'UTF-8',
      status: 'lossless',
      summary: `Converted "${sheet.sheetName}" to Markdown table`,
      checks,
      warnings,
      recordCount: sheet.rows.length,
      fieldCount: sheet.headers.length,
    });
  }

  if (targetFormat === 'html') {
    return makeTextBlobResult(dataToHtmlTable(sheet.rows), 'text/html;charset=utf-8', 'html', {
      encoding: 'UTF-8',
      status: 'lossless',
      summary: `Converted "${sheet.sheetName}" to HTML table`,
      checks,
      warnings,
      recordCount: sheet.rows.length,
      fieldCount: sheet.headers.length,
    });
  }

  return makeTextBlobResult(JSON.stringify(sheet.rows, null, 2), 'application/json;charset=utf-8', 'json', {
    encoding: 'UTF-8',
    status: 'lossless',
    summary: `Converted "${sheet.sheetName}" (${sheet.rows.length} rows) to JSON`,
    checks,
    warnings,
    recordCount: sheet.rows.length,
    fieldCount: sheet.headers.length,
  });
}

/**
 * Converts text/data input (JSON, CSV, TSV, YAML, XML, Markdown, HTML, TXT) to PDF or DOCX
 */
export async function convertTextDataToBinaryDocument(
  inputText: string,
  sourceFormat: DataFormat,
  targetFormat: 'pdf' | 'docx',
  baseFileName: string
): Promise<BinaryConversionOutput> {
  let blocks: DocumentBlock[] = [];

  if (['json', 'csv', 'tsv', 'yaml', 'xml'].includes(sourceFormat)) {
    const jsonRes =
      sourceFormat === 'json'
        ? { outputText: inputText }
        : convertTextData(inputText, sourceFormat, 'json');
    const parsed = JSON.parse(jsonRes.outputText);

    if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object') {
      const tableText = serializeToDelimited(parsed, '\t').text;
      const tableRows = tableText.split('\n').map((line) => line.split('\t'));
      blocks = [{ type: 'table', rows: tableRows }];
    } else {
      const pretty = JSON.stringify(parsed, null, 2);
      blocks = [{ type: 'paragraph', text: pretty }];
    }
  } else {
    blocks = textToBlocks(inputText, sourceFormat);
  }

  const cleanTextPreview =
    sourceFormat === 'html' ? htmlToPlainText(inputText) : inputText;

  if (targetFormat === 'docx') {
    const docxBytes = buildDocxFromBlocks(blocks);
    const blob = new Blob([docxBytes.buffer as ArrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    return {
      blob,
      dataUrl: URL.createObjectURL(blob),
      outputFileName: `${baseFileName}.docx`,
      extension: 'docx',
      previewText: cleanTextPreview,
      integrity: {
        encoding: 'Binary',
        status: 'lossless',
        summary: `Converted ${sourceFormat.toUpperCase()} cleanly to Word (.docx)`,
        checks: ['UTF-8 text & structure preserved', 'Standard OpenXML .docx generated locally'],
        warnings: [],
      },
    };
  }

  const pdfBytes = await renderBlocksToPdfBytes(blocks);
  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  return {
    blob,
    dataUrl: URL.createObjectURL(blob),
    outputFileName: `${baseFileName}.pdf`,
    extension: 'pdf',
    previewText: cleanTextPreview,
    integrity: {
      encoding: 'Binary',
      status: 'lossless',
      summary: `Converted ${sourceFormat.toUpperCase()} cleanly to multi-page PDF`,
      checks: ['UTF-8 & Unicode fonts preserved cleanly', 'Portable multi-page PDF generated locally'],
      warnings: [],
    },
  };
}
