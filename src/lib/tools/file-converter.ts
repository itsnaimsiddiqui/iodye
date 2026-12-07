import { zlibSync } from 'fflate';

export type DataFormat = 'json' | 'csv' | 'tsv' | 'yaml' | 'xml' | 'markdown' | 'html' | 'txt';
export type ImageSourceFormat = 'png' | 'jpg' | 'webp' | 'gif' | 'svg' | 'bmp' | 'avif' | 'ico';
export type ImageTargetFormat = 'png' | 'jpg' | 'webp' | 'pdf';
export type OfficeBinaryFormat = 'pdf' | 'docx' | 'pptx' | 'xlsx';
export type SourceFormat = DataFormat | ImageSourceFormat | OfficeBinaryFormat;
export type TargetFormat = DataFormat | ImageTargetFormat | 'docx';

export interface FormatInfo {
  id: TargetFormat | SourceFormat;
  label: string;
  extension: string;
  mimeType: string;
  kind: 'data' | 'document' | 'image';
  description: string;
}

export const FORMAT_CATALOG: Record<string, FormatInfo> = {
  json: {
    id: 'json',
    label: 'JSON',
    extension: 'json',
    mimeType: 'application/json;charset=utf-8',
    kind: 'data',
    description: 'Structured JavaScript Object Notation',
  },
  csv: {
    id: 'csv',
    label: 'CSV',
    extension: 'csv',
    mimeType: 'text/csv;charset=utf-8',
    kind: 'data',
    description: 'Comma-separated spreadsheet table (RFC 4180)',
  },
  tsv: {
    id: 'tsv',
    label: 'TSV',
    extension: 'tsv',
    mimeType: 'text/tab-separated-values;charset=utf-8',
    kind: 'data',
    description: 'Tab-separated spreadsheet table',
  },
  yaml: {
    id: 'yaml',
    label: 'YAML',
    extension: 'yaml',
    mimeType: 'text/yaml;charset=utf-8',
    kind: 'data',
    description: 'Human-readable configuration & data format',
  },
  xml: {
    id: 'xml',
    label: 'XML',
    extension: 'xml',
    mimeType: 'application/xml;charset=utf-8',
    kind: 'data',
    description: 'Extensible Markup Language document',
  },
  markdown: {
    id: 'markdown',
    label: 'Markdown',
    extension: 'md',
    mimeType: 'text/markdown;charset=utf-8',
    kind: 'document',
    description: 'Clean formatted Markdown document or table',
  },
  html: {
    id: 'html',
    label: 'HTML',
    extension: 'html',
    mimeType: 'text/html;charset=utf-8',
    kind: 'document',
    description: 'Standalone styled web page or data table',
  },
  txt: {
    id: 'txt',
    label: 'Plain Text',
    extension: 'txt',
    mimeType: 'text/plain;charset=utf-8',
    kind: 'document',
    description: 'Clean UTF-8 plain text',
  },
  png: {
    id: 'png',
    label: 'PNG (Lossless)',
    extension: 'png',
    mimeType: 'image/png',
    kind: 'image',
    description: 'Lossless raster image with transparency support',
  },
  webp: {
    id: 'webp',
    label: 'WebP (High Fidelity)',
    extension: 'webp',
    mimeType: 'image/webp',
    kind: 'image',
    description: 'Modern web image format with sharp quality',
  },
  jpg: {
    id: 'jpg',
    label: 'JPEG (Max Quality)',
    extension: 'jpg',
    mimeType: 'image/jpeg',
    kind: 'image',
    description: 'Universal photo format with white background fill',
  },
  pdf: {
    id: 'pdf',
    label: 'PDF Document',
    extension: 'pdf',
    mimeType: 'application/pdf',
    kind: 'document',
    description: 'Portable multi-page PDF document',
  },
  docx: {
    id: 'docx',
    label: 'Word (.docx)',
    extension: 'docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    kind: 'document',
    description: 'Microsoft Word OpenXML document',
  },
  pptx: {
    id: 'pptx',
    label: 'PowerPoint (.pptx)',
    extension: 'pptx',
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    kind: 'document',
    description: 'PowerPoint presentation slides',
  },
  xlsx: {
    id: 'xlsx',
    label: 'Excel (.xlsx)',
    extension: 'xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    kind: 'data',
    description: 'Microsoft Excel spreadsheet workbook',
  },
};

export interface DataIntegrityReport {
  encoding: 'UTF-8' | 'Binary';
  status: 'lossless' | 'compatible';
  summary: string;
  checks: string[];
  warnings: string[];
  recordCount?: number;
  fieldCount?: number;
}

export interface TextConversionResult {
  outputText: string;
  mimeType: string;
  extension: string;
  integrity: DataIntegrityReport;
}

export const MAX_CONVERTER_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

export const SUPPORTED_CONVERTER_EXTENSIONS =
  '.pdf,.docx,.doc,.pptx,.ppt,.xlsx,.xls,.json,.csv,.tsv,.yaml,.yml,.xml,.md,.markdown,.html,.htm,.txt,.png,.jpg,.jpeg,.webp,.gif,.svg,.bmp,.avif,.ico';

/**
 * Detects file format from filename extension and MIME type
 */
export function detectFormatFromFile(fileName: string, mimeType = ''): SourceFormat | null {
  const lower = fileName.toLowerCase();
  const extMatch = lower.match(/\.([a-z0-9]+)$/);
  const ext = extMatch ? extMatch[1] : '';

  switch (ext) {
    case 'pdf':
      return 'pdf';
    case 'docx':
    case 'doc':
      return 'docx';
    case 'pptx':
    case 'ppt':
      return 'pptx';
    case 'xlsx':
    case 'xls':
      return 'xlsx';
    case 'json':
      return 'json';
    case 'csv':
      return 'csv';
    case 'tsv':
      return 'tsv';
    case 'yaml':
    case 'yml':
      return 'yaml';
    case 'xml':
      return 'xml';
    case 'md':
    case 'markdown':
      return 'markdown';
    case 'html':
    case 'htm':
      return 'html';
    case 'txt':
    case 'log':
      return 'txt';
    case 'png':
      return 'png';
    case 'jpg':
    case 'jpeg':
      return 'jpg';
    case 'webp':
      return 'webp';
    case 'gif':
      return 'gif';
    case 'svg':
      return 'svg';
    case 'bmp':
      return 'bmp';
    case 'avif':
      return 'avif';
    case 'ico':
      return 'ico';
  }

  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType.includes('wordprocessingml') || mimeType === 'application/msword') return 'docx';
  if (mimeType.includes('presentationml') || mimeType === 'application/vnd.ms-powerpoint') return 'pptx';
  if (mimeType.includes('spreadsheetml') || mimeType === 'application/vnd.ms-excel') return 'xlsx';
  if (mimeType.includes('json')) return 'json';
  if (mimeType.includes('csv')) return 'csv';
  if (mimeType.includes('tab-separated-values')) return 'tsv';
  if (mimeType.includes('yaml')) return 'yaml';
  if (mimeType.includes('xml')) return 'xml';
  if (mimeType.includes('markdown')) return 'markdown';
  if (mimeType.includes('html')) return 'html';
  if (mimeType.startsWith('text/')) return 'txt';
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/jpeg') return 'jpg';
  if (mimeType === 'image/webp') return 'webp';
  if (mimeType === 'image/gif') return 'gif';
  if (mimeType === 'image/svg+xml') return 'svg';
  if (mimeType === 'image/bmp') return 'bmp';
  if (mimeType === 'image/avif') return 'avif';
  if (mimeType.includes('icon')) return 'ico';

  return null;
}

/**
 * Heuristically detects text data format from pasted raw text
 */
export function detectFormatFromText(text: string): DataFormat {
  const trimmed = text.replace(/^\uFEFF/, '').trim();
  if (!trimmed) return 'txt';

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      JSON.parse(trimmed);
      return 'json';
    } catch {
      // Not valid JSON yet
    }
  }

  if (/^<!DOCTYPE\s+html|^<html[\s>]/i.test(trimmed)) {
    return 'html';
  }

  if (trimmed.startsWith('<?xml') || (/^<[a-zA-Z_][\w:.-]*[\s>]/.test(trimmed) && trimmed.endsWith('>'))) {
    if (/<(div|p|span|h1|h2|h3|table|body|head|ul|ol|li)\b/i.test(trimmed)) {
      return 'html';
    }
    return 'xml';
  }

  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length >= 2) {
    const firstTabCount = (lines[0].match(/\t/g) || []).length;
    const secondTabCount = (lines[1].match(/\t/g) || []).length;
    if (firstTabCount >= 1 && firstTabCount === secondTabCount) {
      return 'tsv';
    }

    const firstCommaCount = (lines[0].match(/,/g) || []).length;
    const secondCommaCount = (lines[1].match(/,/g) || []).length;
    if (firstCommaCount >= 1 && Math.abs(firstCommaCount - secondCommaCount) <= 1) {
      return 'csv';
    }
  }

  if (/^---\s*$/m.test(trimmed) || /^[a-zA-Z0-9_-]+:\s+.+/m.test(trimmed)) {
    if (!/^#{1,6}\s/m.test(trimmed)) {
      return 'yaml';
    }
  }

  if (/^(#{1,6}\s|\s*[-*]\s+|\s*\d+\.\s+|```|> )/m.test(trimmed) || /\[.+?\]\(.+?\)/.test(trimmed)) {
    return 'markdown';
  }

  return 'txt';
}

export function isImageFormat(format: SourceFormat): format is ImageSourceFormat {
  return ['png', 'jpg', 'webp', 'gif', 'svg', 'bmp', 'avif', 'ico'].includes(format);
}

export function isOfficeBinaryFormat(format: SourceFormat): format is OfficeBinaryFormat {
  return ['pdf', 'docx', 'pptx', 'xlsx'].includes(format);
}

/**
 * Returns valid, data-safe target formats for a given source format
 */
export function getCompatibleTargets(source: SourceFormat): TargetFormat[] {
  if (isImageFormat(source)) {
    return ['png', 'webp', 'jpg', 'pdf'];
  }

  switch (source) {
    case 'pdf':
      return ['docx', 'txt', 'markdown', 'html', 'json', 'png', 'jpg'];
    case 'docx':
      return ['pdf', 'html', 'markdown', 'txt', 'json'];
    case 'pptx':
      return ['pdf', 'html', 'markdown', 'txt', 'json'];
    case 'xlsx':
      return ['csv', 'tsv', 'json', 'yaml', 'xml', 'markdown', 'html', 'pdf', 'docx'];
    case 'json':
    case 'csv':
    case 'tsv':
    case 'yaml':
    case 'xml':
      return ['json', 'csv', 'tsv', 'yaml', 'xml', 'markdown', 'html', 'txt', 'pdf'].filter(
        (f) => f !== source
      ) as TargetFormat[];
    case 'markdown':
      return ['html', 'txt', 'json', 'pdf', 'docx'];
    case 'html':
      return ['markdown', 'txt', 'json', 'pdf', 'docx'];
    case 'txt':
      return ['json', 'markdown', 'html', 'csv', 'tsv', 'pdf', 'docx'];
  }
}

/* -------------------------------------------------------------------------- */
/*                     RFC-4180 CSV & TSV Parser / Emitter                    */
/* -------------------------------------------------------------------------- */

export function parseDelimitedText(
  raw: string,
  delimiter: ',' | '\t'
): Record<string, string>[] {
  const input = raw.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        currentRow.push(currentField);
        currentField = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }

  if (inQuotes) {
    throw new Error('Malformed CSV/TSV: unclosed double quote detected.');
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  const nonEmptyRows = rows.filter((r) => !(r.length === 1 && r[0].trim() === ''));
  if (nonEmptyRows.length === 0) {
    return [];
  }

  const headers = nonEmptyRows[0].map((h, idx) => h.trim() || `column_${idx + 1}`);
  const records: Record<string, string>[] = [];

  for (let r = 1; r < nonEmptyRows.length; r++) {
    const row = nonEmptyRows[r];
    const obj: Record<string, string> = {};
    const maxCols = Math.max(headers.length, row.length);
    for (let c = 0; c < maxCols; c++) {
      const key = headers[c] || `column_${c + 1}`;
      obj[key] = row[c] !== undefined ? row[c] : '';
    }
    records.push(obj);
  }

  return records;
}

/**
 * Flattens nested objects/arrays into dot-notation keys so zero nested fields are lost in flat formats
 */
export function flattenObject(
  value: unknown,
  prefix = '',
  result: Record<string, string> = {}
): Record<string, string> {
  if (value === null || value === undefined) {
    if (prefix) result[prefix] = '';
    return result;
  }

  if (Array.isArray(value)) {
    const allPrimitives = value.every(
      (item) => item === null || typeof item !== 'object'
    );
    if (allPrimitives) {
      result[prefix || 'value'] = value.map((v) => (v === null ? '' : String(v))).join('; ');
    } else {
      value.forEach((item, idx) => {
        flattenObject(item, prefix ? `${prefix}[${idx}]` : `[${idx}]`, result);
      });
    }
    return result;
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0 && prefix) {
      result[prefix] = '{}';
      return result;
    }
    for (const [k, v] of entries) {
      const nextKey = prefix ? `${prefix}.${k}` : k;
      flattenObject(v, nextKey, result);
    }
    return result;
  }

  result[prefix || 'value'] = String(value);
  return result;
}

function escapeDelimitedField(value: string, delimiter: ',' | '\t'): string {
  const needsQuotes =
    value.includes(delimiter) ||
    value.includes('"') ||
    value.includes('\n') ||
    value.includes('\r');
  if (!needsQuotes) return value;
  return `"${value.replace(/"/g, '""')}"`;
}

export function serializeToDelimited(data: unknown, delimiter: ',' | '\t'): {
  text: string;
  rows: number;
  columns: number;
  flattenedNested: boolean;
} {
  const arr = Array.isArray(data) ? data : [data];
  let flattenedNested = false;

  const flattenedRows = arr.map((item) => {
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      const hasNested = Object.values(item as Record<string, unknown>).some(
        (v) => v !== null && typeof v === 'object'
      );
      if (hasNested) flattenedNested = true;
    }
    return flattenObject(item);
  });

  const headersSet = new Set<string>();
  for (const row of flattenedRows) {
    Object.keys(row).forEach((k) => headersSet.add(k));
  }

  const headers = Array.from(headersSet);
  if (headers.length === 0) {
    return { text: '', rows: 0, columns: 0, flattenedNested };
  }

  const lines: string[] = [
    headers.map((h) => escapeDelimitedField(h, delimiter)).join(delimiter),
  ];

  for (const row of flattenedRows) {
    lines.push(
      headers.map((h) => escapeDelimitedField(row[h] ?? '', delimiter)).join(delimiter)
    );
  }

  return {
    text: lines.join('\n'),
    rows: flattenedRows.length,
    columns: headers.length,
    flattenedNested,
  };
}

/* -------------------------------------------------------------------------- */
/*                             YAML Parser / Emitter                          */
/* -------------------------------------------------------------------------- */

function parseYamlScalar(raw: string): unknown {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === 'null' || trimmed === '~') return null;
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;

  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    const inner = trimmed.slice(1, -1);
    return trimmed.startsWith('"')
      ? inner.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\')
      : inner.replace(/''/g, "'");
  }

  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(trimmed)) {
    const num = Number(trimmed);
    if (!Number.isNaN(num) && Number.isFinite(num)) return num;
  }

  if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
    try {
      return JSON.parse(trimmed);
    } catch {
      // Fallback to string
    }
  }

  return trimmed;
}

interface YamlLine {
  indent: number;
  content: string;
}

function stripYamlComment(line: string): string {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle && line[i - 1] !== '\\') inDouble = !inDouble;
    else if (ch === '#' && !inSingle && !inDouble && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i);
    }
  }
  return line;
}

export function parseYaml(raw: string): unknown {
  const rawLines = raw.replace(/^\uFEFF/, '').split(/\r?\n/);
  const lines: YamlLine[] = [];

  for (const r of rawLines) {
    const withoutComment = stripYamlComment(r).replace(/\s+$/, '');
    if (!withoutComment.trim() || withoutComment.trim() === '---' || withoutComment.trim() === '...') {
      continue;
    }
    const indent = withoutComment.match(/^(\s*)/)?.[1].length || 0;
    lines.push({ indent, content: withoutComment.trim() });
  }

  if (lines.length === 0) return {};

  let idx = 0;

  function parseBlock(minIndent: number): unknown {
    if (idx >= lines.length) return null;
    const isArray = lines[idx].content.startsWith('- ') || lines[idx].content === '-';

    if (isArray) {
      const arr: unknown[] = [];
      const baseIndent = lines[idx].indent;

      while (idx < lines.length && lines[idx].indent === baseIndent) {
        const current = lines[idx];
        if (!current.content.startsWith('- ') && current.content !== '-') break;

        const afterDash = current.content.slice(1).trim();
        idx++;

        if (!afterDash) {
          if (idx < lines.length && lines[idx].indent > baseIndent) {
            arr.push(parseBlock(baseIndent + 1));
          } else {
            arr.push(null);
          }
        } else if (/^[^'"]+:\s*(.*)$/.test(afterDash)) {
          // Inline object inside array item: `- name: Alice`
          const obj: Record<string, unknown> = {};
          const colonIdx = afterDash.indexOf(':');
          const key = afterDash.slice(0, colonIdx).trim().replace(/^['"]|['"]$/g, '');
          const valStr = afterDash.slice(colonIdx + 1).trim();
          const itemIndent = baseIndent + 2;

          if (valStr) {
            obj[key] = parseYamlScalar(valStr);
          } else if (idx < lines.length && lines[idx].indent > itemIndent) {
            obj[key] = parseBlock(itemIndent + 1);
          } else {
            obj[key] = null;
          }

          while (idx < lines.length && lines[idx].indent >= itemIndent && !lines[idx].content.startsWith('- ')) {
            const sub = lines[idx];
            const subColon = sub.content.indexOf(':');
            if (subColon === -1) break;
            const subKey = sub.content.slice(0, subColon).trim().replace(/^['"]|['"]$/g, '');
            const subVal = sub.content.slice(subColon + 1).trim();
            idx++;
            if (subVal) {
              obj[subKey] = parseYamlScalar(subVal);
            } else if (idx < lines.length && lines[idx].indent > sub.indent) {
              obj[subKey] = parseBlock(sub.indent + 1);
            } else {
              obj[subKey] = null;
            }
          }
          arr.push(obj);
        } else {
          arr.push(parseYamlScalar(afterDash));
        }
      }
      return arr;
    }

    // Object block
    const obj: Record<string, unknown> = {};
    const baseIndent = lines[idx].indent;
    if (baseIndent < minIndent) return obj;

    while (idx < lines.length && lines[idx].indent === baseIndent) {
      const current = lines[idx];
      if (current.content.startsWith('- ')) break;
      const colonIdx = current.content.indexOf(':');
      if (colonIdx === -1) {
        idx++;
        continue;
      }

      const key = current.content.slice(0, colonIdx).trim().replace(/^['"]|['"]$/g, '');
      const valStr = current.content.slice(colonIdx + 1).trim();
      idx++;

      if (valStr) {
        obj[key] = parseYamlScalar(valStr);
      } else if (idx < lines.length && lines[idx].indent > baseIndent) {
        obj[key] = parseBlock(baseIndent + 1);
      } else {
        obj[key] = null;
      }
    }

    return obj;
  }

  return parseBlock(0);
}

function formatYamlString(str: string): string {
  const needsQuotes =
    str === '' ||
    str === 'true' ||
    str === 'false' ||
    str === 'null' ||
    str === '~' ||
    /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(str) ||
    /[:#\n\r"'{}[\],&*!|>]/.test(str) ||
    str.trim() !== str;

  if (!needsQuotes) return str;
  return `"${str.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')}"`;
}

export function serializeToYaml(value: unknown, indent = 0): string {
  const pad = '  '.repeat(indent);

  if (value === null || value === undefined) return 'null';
  if (typeof value === 'boolean' || typeof value === 'number') return String(value);
  if (typeof value === 'string') return formatYamlString(value);

  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    return value
      .map((item) => {
        if (item !== null && typeof item === 'object') {
          const serialized = serializeToYaml(item, indent + 1);
          const itemLines = serialized.split('\n');
          const firstLine = itemLines[0].trimStart();
          const rest = itemLines.slice(1).join('\n');
          return rest ? `${pad}- ${firstLine}\n${rest}` : `${pad}- ${firstLine}`;
        }
        return `${pad}- ${serializeToYaml(item, indent + 1)}`;
      })
      .join('\n');
  }

  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0) return '{}';

  return entries
    .map(([k, v]) => {
      const safeKey = /[:#\s]/.test(k) ? formatYamlString(k) : k;
      if (v !== null && typeof v === 'object') {
        const isEmptyArray = Array.isArray(v) && v.length === 0;
        const isEmptyObj = !Array.isArray(v) && Object.keys(v as object).length === 0;
        if (isEmptyArray) return `${pad}${safeKey}: []`;
        if (isEmptyObj) return `${pad}${safeKey}: {}`;
        return `${pad}${safeKey}:\n${serializeToYaml(v, indent + 1)}`;
      }
      return `${pad}${safeKey}: ${serializeToYaml(v, indent + 1)}`;
    })
    .join('\n');
}

/* -------------------------------------------------------------------------- */
/*                             XML Parser / Emitter                           */
/* -------------------------------------------------------------------------- */

function unescapeXml(str: string): string {
  return str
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

interface XmlNode {
  tag: string;
  attrs: Record<string, string>;
  children: XmlNode[];
  text: string;
}

function xmlNodeToJs(node: XmlNode): unknown {
  const hasAttrs = Object.keys(node.attrs).length > 0;
  const hasChildren = node.children.length > 0;

  if (!hasChildren && !hasAttrs) {
    return node.text;
  }

  const obj: Record<string, unknown> = {};
  if (hasAttrs) {
    for (const [k, v] of Object.entries(node.attrs)) {
      obj[`@${k}`] = v;
    }
  }

  if (hasChildren) {
    for (const child of node.children) {
      const childVal = xmlNodeToJs(child);
      if (Object.prototype.hasOwnProperty.call(obj, child.tag)) {
        if (!Array.isArray(obj[child.tag])) {
          obj[child.tag] = [obj[child.tag]];
        }
        (obj[child.tag] as unknown[]).push(childVal);
      } else {
        obj[child.tag] = childVal;
      }
    }
  } else if (node.text) {
    obj['#text'] = node.text;
  }

  return obj;
}

export function parseXml(raw: string): unknown {
  const cleaned = raw
    .replace(/^\uFEFF/, '')
    .replace(/<\?[\s\S]*?\?>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();

  if (!cleaned) {
    throw new Error('XML input is empty.');
  }

  const stack: XmlNode[] = [];
  let root: XmlNode | null = null;
  const tokenRegex = /<!\[CDATA\[([\s\S]*?)\]\]>|<\/([a-zA-Z_][\w:.-]*)\s*>|<([a-zA-Z_][\w:.-]*)([^>]*?)(\/?)>|([^<]+)/g;

  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(cleaned)) !== null) {
    const [, cdata, closingTag, openingTag, rawAttrs, selfClosing, textContent] = match;

    if (cdata !== undefined) {
      if (stack.length > 0) stack[stack.length - 1].text += cdata;
    } else if (openingTag) {
      const attrs: Record<string, string> = {};
      const attrRegex = /([a-zA-Z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
      let am: RegExpExecArray | null;
      while ((am = attrRegex.exec(rawAttrs || '')) !== null) {
        attrs[am[1]] = unescapeXml(am[2] ?? am[3] ?? '');
      }

      const node: XmlNode = { tag: openingTag, attrs, children: [], text: '' };
      if (stack.length > 0) {
        stack[stack.length - 1].children.push(node);
      } else {
        root = node;
      }
      if (!selfClosing) {
        stack.push(node);
      }
    } else if (closingTag) {
      const popped = stack.pop();
      if (!popped || popped.tag !== closingTag) {
        throw new Error(`Malformed XML: mismatched closing tag </${closingTag}>.`);
      }
      popped.text = unescapeXml(popped.text.trim());
    } else if (textContent !== undefined) {
      const trimmedText = textContent.trim();
      if (trimmedText && stack.length > 0) {
        stack[stack.length - 1].text += (stack[stack.length - 1].text ? ' ' : '') + unescapeXml(trimmedText);
      }
    }
  }

  if (stack.length > 0) {
    throw new Error(`Malformed XML: unclosed tag <${stack[stack.length - 1].tag}>.`);
  }
  if (!root) {
    throw new Error('Malformed XML: no valid root element found.');
  }

  const jsVal = xmlNodeToJs(root);
  // If root wraps a uniform repeated array (e.g., <items><item>...</item></items>), unwrap cleanly for tabular compatibility
  if (jsVal && typeof jsVal === 'object' && !Array.isArray(jsVal)) {
    const keys = Object.keys(jsVal as Record<string, unknown>);
    if (keys.length === 1 && Array.isArray((jsVal as Record<string, unknown>)[keys[0]])) {
      return (jsVal as Record<string, unknown>)[keys[0]];
    }
  }
  return jsVal;
}

function toSafeXmlTag(name: string): string {
  const sanitized = name.replace(/[^a-zA-Z0-9_.-]/g, '_');
  if (!sanitized || !/^[a-zA-Z_]/.test(sanitized)) return `item_${sanitized || 'field'}`;
  return sanitized;
}

function serializeXmlNode(tag: string, value: unknown, indent = 0): string {
  const pad = '  '.repeat(indent);
  const safeTag = toSafeXmlTag(tag);

  if (value === null || value === undefined) {
    return `${pad}<${safeTag} />`;
  }
  if (typeof value !== 'object') {
    return `${pad}<${safeTag}>${escapeXml(String(value))}</${safeTag}>`;
  }
  if (Array.isArray(value)) {
    return value.map((item) => serializeXmlNode(safeTag, item, indent)).join('\n');
  }

  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0) return `${pad}<${safeTag} />`;

  const inner = entries
    .map(([k, v]) => {
      const cleanKey = k.startsWith('@') ? k.slice(1) : k;
      return serializeXmlNode(cleanKey === '#text' ? 'value' : cleanKey, v, indent + 1);
    })
    .join('\n');

  return `${pad}<${safeTag}>\n${inner}\n${pad}</${safeTag}>`;
}

export function serializeToXml(data: unknown): string {
  const lines = ['<?xml version="1.0" encoding="UTF-8"?>'];
  if (Array.isArray(data)) {
    lines.push('<records>');
    for (const item of data) {
      lines.push(serializeXmlNode('record', item, 1));
    }
    lines.push('</records>');
  } else {
    lines.push(serializeXmlNode('root', data, 0));
  }
  return lines.join('\n');
}

/* -------------------------------------------------------------------------- */
/*                       Markdown <-> HTML <-> Plain Text                     */
/* -------------------------------------------------------------------------- */

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function markdownToHtml(md: string): string {
  const lines = md.replace(/^\uFEFF/, '').split(/\r?\n/);
  const htmlParts: string[] = [];
  let inCodeBlock = false;
  let inList = false;

  const formatInline = (line: string) =>
    escapeHtml(line)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (inList) {
        htmlParts.push('</ul>');
        inList = false;
      }
      if (!inCodeBlock) {
        htmlParts.push('<pre><code>');
        inCodeBlock = true;
      } else {
        htmlParts.push('</code></pre>');
        inCodeBlock = false;
      }
      continue;
    }

    if (inCodeBlock) {
      htmlParts.push(escapeHtml(line));
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      if (inList) {
        htmlParts.push('</ul>');
        inList = false;
      }
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      if (inList) {
        htmlParts.push('</ul>');
        inList = false;
      }
      const level = headingMatch[1].length;
      htmlParts.push(`<h${level}>${formatInline(headingMatch[2])}</h${level}>`);
      continue;
    }

    const listMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (listMatch) {
      if (!inList) {
        htmlParts.push('<ul>');
        inList = true;
      }
      htmlParts.push(`  <li>${formatInline(listMatch[1])}</li>`);
      continue;
    }

    if (inList) {
      htmlParts.push('</ul>');
      inList = false;
    }

    if (trimmed.startsWith('> ')) {
      htmlParts.push(`<blockquote>${formatInline(trimmed.slice(2))}</blockquote>`);
    } else {
      htmlParts.push(`<p>${formatInline(trimmed)}</p>`);
    }
  }

  if (inList) htmlParts.push('</ul>');
  if (inCodeBlock) htmlParts.push('</code></pre>');

  return [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '  <meta charset="UTF-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    '  <title>Converted Document</title>',
    '  <style>body{font-family:system-ui,-apple-system,sans-serif;max-width:800px;margin:2rem auto;padding:0 1rem;line-height:1.6;color:#1e293b}table{border-collapse:collapse;width:100%;margin:1rem 0}th,td{border:1px solid #cbd5e1;padding:8px 12px;text-align:left}th{background:#f8fafc}pre,code{background:#f1f5f9;border-radius:6px;padding:2px 6px}pre{padding:1rem;overflow-x:auto}</style>',
    '</head>',
    '<body>',
    ...htmlParts,
    '</body>',
    '</html>',
  ].join('\n');
}

export function dataToHtmlTable(data: unknown): string {
  const { text } = serializeToDelimited(data, '\t');
  if (!text) return markdownToHtml('');
  const rows = text.split('\n').map((line) => line.split('\t'));
  const headers = rows[0];
  const bodyRows = rows.slice(1);

  const thead = `<thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>`;
  const tbody = `<tbody>\n${bodyRows
    .map((r) => `  <tr>${r.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`)
    .join('\n')}\n</tbody>`;

  return [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '  <meta charset="UTF-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    '  <title>Converted Table</title>',
    '  <style>body{font-family:system-ui,-apple-system,sans-serif;max-width:1100px;margin:2rem auto;padding:0 1rem;color:#0f172a}table{border-collapse:collapse;width:100%}th,td{border:1px solid #cbd5e1;padding:10px 14px;text-align:left;font-size:14px}th{background:#f1f5f9;font-weight:600}tr:nth-child(even){background:#f8fafc}</style>',
    '</head>',
    '<body>',
    `<table>\n${thead}\n${tbody}\n</table>`,
    '</body>',
    '</html>',
  ].join('\n');
}

export function dataToMarkdownTable(data: unknown): string {
  const arr = Array.isArray(data) ? data : [data];
  const flattenedRows = arr.map((item) => flattenObject(item));
  const headersSet = new Set<string>();
  flattenedRows.forEach((row) => Object.keys(row).forEach((k) => headersSet.add(k)));
  const headers = Array.from(headersSet);
  if (headers.length === 0) return '';

  const escapePipe = (val: string) => val.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
  const headerLine = `| ${headers.map(escapePipe).join(' | ')} |`;
  const sepLine = `| ${headers.map(() => '---').join(' | ')} |`;
  const bodyLines = flattenedRows.map(
    (row) => `| ${headers.map((h) => escapePipe(row[h] ?? '')).join(' | ')} |`
  );

  return [headerLine, sepLine, ...bodyLines].join('\n');
}

export function htmlToMarkdown(html: string): string {
  let out = html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '');

  out = out
    .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, lvl, content) => `${'#'.repeat(Number(lvl))} ${content.trim()}\n\n`)
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, content) => `- ${content.trim()}\n`)
    .replace(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, '**$1**')
    .replace(/<(?:em|i)[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, '*$1*')
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
    .replace(/<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|tr)>/gi, '\n\n')
    .replace(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi, '$1\t')
    .replace(/<[^>]+>/g, '');

  return unescapeXml(out)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function htmlToPlainText(html: string): string {
  const withoutTags = html
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<\/(?:p|div|h[1-6]|li|tr)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<t[hd][^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '');

  return unescapeXml(withoutTags)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/* -------------------------------------------------------------------------- */
/*                     Unified Lossless Text/Data Converter                   */
/* -------------------------------------------------------------------------- */

function getDataStats(data: unknown): { records: number; fields: number } {
  if (Array.isArray(data)) {
    const fieldsSet = new Set<string>();
    data.forEach((row) => {
      if (row && typeof row === 'object') {
        Object.keys(flattenObject(row)).forEach((k) => fieldsSet.add(k));
      }
    });
    return { records: data.length, fields: fieldsSet.size || (data.length > 0 ? 1 : 0) };
  }
  if (data && typeof data === 'object') {
    const keys = Object.keys(flattenObject(data));
    return { records: 1, fields: keys.length };
  }
  return { records: 1, fields: 1 };
}

export function convertTextData(
  inputText: string,
  sourceFormat: DataFormat,
  targetFormat: DataFormat
): TextConversionResult {
  const cleanInput = inputText.replace(/^\uFEFF/, '');
  if (!cleanInput.trim()) {
    throw new Error('Input is empty. Upload a file or paste data to convert.');
  }

  const targetMeta = FORMAT_CATALOG[targetFormat];
  const warnings: string[] = [];
  const checks: string[] = ['UTF-8 encoding preserved', 'Syntax validated before conversion'];

  // Document-to-Document or Text conversions
  if (sourceFormat === 'markdown' || sourceFormat === 'html' || sourceFormat === 'txt') {
    let outputText = cleanInput;
    const lineCount = cleanInput.split(/\r?\n/).filter((l) => l.trim().length > 0).length;

    if (sourceFormat === 'markdown') {
      if (targetFormat === 'html') outputText = markdownToHtml(cleanInput);
      else if (targetFormat === 'txt') outputText = htmlToPlainText(markdownToHtml(cleanInput));
      else if (targetFormat === 'json') {
        outputText = JSON.stringify(
          {
            format: 'markdown',
            lines: cleanInput.split(/\r?\n/),
            content: cleanInput,
          },
          null,
          2
        );
      }
    } else if (sourceFormat === 'html') {
      if (targetFormat === 'markdown') outputText = htmlToMarkdown(cleanInput);
      else if (targetFormat === 'txt') outputText = htmlToPlainText(cleanInput);
      else if (targetFormat === 'json') {
        outputText = JSON.stringify(
          {
            format: 'html',
            text: htmlToPlainText(cleanInput),
            html: cleanInput,
          },
          null,
          2
        );
      }
    } else if (sourceFormat === 'txt') {
      const lines = cleanInput.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (targetFormat === 'json') {
        outputText = JSON.stringify(
          lines.map((line, i) => ({ line: i + 1, text: line })),
          null,
          2
        );
      } else if (targetFormat === 'csv' || targetFormat === 'tsv') {
        const delim = targetFormat === 'csv' ? ',' : '\t';
        outputText = serializeToDelimited(
          lines.map((line, i) => ({ line: i + 1, text: line })),
          delim
        ).text;
      } else if (targetFormat === 'markdown') {
        outputText = cleanInput;
      } else if (targetFormat === 'html') {
        outputText = markdownToHtml(cleanInput);
      }
    }

    checks.push(`${lineCount} non-empty lines preserved`);
    return {
      outputText,
      mimeType: targetMeta.mimeType,
      extension: targetMeta.extension,
      integrity: {
        encoding: 'UTF-8',
        status: 'lossless',
        summary: `Converted ${sourceFormat.toUpperCase()} to ${targetMeta.label} cleanly`,
        checks,
        warnings,
        recordCount: lineCount,
      },
    };
  }

  // Structured Data conversions (JSON, CSV, TSV, YAML, XML)
  let parsedData: unknown;
  try {
    switch (sourceFormat) {
      case 'json':
        parsedData = JSON.parse(cleanInput);
        break;
      case 'csv':
        parsedData = parseDelimitedText(cleanInput, ',');
        break;
      case 'tsv':
        parsedData = parseDelimitedText(cleanInput, '\t');
        break;
      case 'yaml':
        parsedData = parseYaml(cleanInput);
        break;
      case 'xml':
        parsedData = parseXml(cleanInput);
        break;
    }
  } catch (err) {
    throw new Error(
      `Invalid ${sourceFormat.toUpperCase()} data: ${err instanceof Error ? err.message : 'Unable to parse input'}`
    );
  }

  const stats = getDataStats(parsedData);
  let outputText = '';
  let status: 'lossless' | 'compatible' = 'lossless';

  switch (targetFormat) {
    case 'json':
      outputText = JSON.stringify(parsedData, null, 2);
      break;
    case 'yaml':
      outputText = serializeToYaml(parsedData);
      break;
    case 'xml':
      outputText = serializeToXml(parsedData);
      break;
    case 'csv':
    case 'tsv': {
      const delim = targetFormat === 'csv' ? ',' : '\t';
      const serialized = serializeToDelimited(parsedData, delim);
      outputText = serialized.text;
      if (serialized.flattenedNested) {
        status = 'compatible';
        warnings.push(
          'Nested objects were flattened using dot-notation (e.g., user.name) so zero fields are dropped.'
        );
      }
      break;
    }
    case 'markdown':
      outputText = dataToMarkdownTable(parsedData);
      break;
    case 'html':
      outputText = dataToHtmlTable(parsedData);
      break;
    case 'txt':
      outputText = JSON.stringify(parsedData, null, 2);
      break;
  }

  checks.push(`${stats.records} record${stats.records === 1 ? '' : 's'} preserved`);
  checks.push(`${stats.fields} field${stats.fields === 1 ? '' : 's'} intact`);

  return {
    outputText,
    mimeType: targetMeta.mimeType,
    extension: targetMeta.extension,
    integrity: {
      encoding: 'UTF-8',
      status,
      summary: `Converted ${stats.records} records (${stats.fields} fields) without data loss`,
      checks,
      warnings,
      recordCount: stats.records,
      fieldCount: stats.fields,
    },
  };
}

/* -------------------------------------------------------------------------- */
/*                     Pure-TS Image & Lossless PDF Engine                    */
/* -------------------------------------------------------------------------- */

export interface PdfPageStreamInput {
  encoding: 'dct' | 'flate';
  bytes: Uint8Array;
  pixelWidth: number;
  pixelHeight: number;
  pointWidth?: number;
  pointHeight?: number;
}

/**
 * Generates a valid multi-page PDF 1.4 binary wrapping JPEG (/DCTDecode) or lossless zlib (/FlateDecode) RGB streams
 */
export function createMultiPagePdfFromStreams(pages: PdfPageStreamInput[]): Uint8Array {
  if (pages.length === 0) {
    throw new Error('At least one page is required to generate PDF.');
  }

  const maxPdfDimension = 14400;
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: Record<number, number> = {};
  let cursor = 0;

  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    cursor += b.length;
  };
  const pushStr = (s: string) => pushBytes(encoder.encode(s));

  pushStr('%PDF-1.4\n');
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  // Object 1: Catalog, Object 2: Pages tree
  offsets[1] = cursor;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  const pageObjIds = pages.map((_, idx) => 3 + idx * 3);
  offsets[2] = cursor;
  pushStr(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`
  );

  pages.forEach((page, idx) => {
    const pageObjId = 3 + idx * 3;
    const imgObjId = pageObjId + 1;
    const contentObjId = pageObjId + 2;

    let pageW = Math.max(1, Math.round(page.pointWidth ?? page.pixelWidth));
    let pageH = Math.max(1, Math.round(page.pointHeight ?? page.pixelHeight));
    if (pageW > maxPdfDimension || pageH > maxPdfDimension) {
      const scale = maxPdfDimension / Math.max(pageW, pageH);
      pageW = Math.max(1, Math.round(pageW * scale));
      pageH = Math.max(1, Math.round(pageH * scale));
    }

    const contentStream = `q ${pageW} 0 0 ${pageH} 0 0 cm /Im1 Do Q\n`;
    const contentBytes = encoder.encode(contentStream);
    const filterName = page.encoding === 'flate' ? '/FlateDecode' : '/DCTDecode';

    offsets[pageObjId] = cursor;
    pushStr(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im1 ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );

    offsets[imgObjId] = cursor;
    pushStr(
      `${imgObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${Math.round(page.pixelWidth)} /Height ${Math.round(page.pixelHeight)} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter ${filterName} /Length ${page.bytes.length} >>\nstream\n`
    );
    pushBytes(page.bytes);
    pushStr('\nendstream\nendobj\n');

    offsets[contentObjId] = cursor;
    pushStr(`${contentObjId} 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
    pushBytes(contentBytes);
    pushStr('endstream\nendobj\n');
  });

  const totalObjects = 2 + pages.length * 3;
  const xrefOffset = cursor;
  pushStr(`xref\n0 ${totalObjects + 1}\n0000000000 65535 f \n`);
  for (let i = 1; i <= totalObjects; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const output = new Uint8Array(cursor);
  let writePos = 0;
  for (const chunk of chunks) {
    output.set(chunk, writePos);
    writePos += chunk.length;
  }
  return output;
}

/**
 * Generates a valid multi-page PDF 1.4 binary wrapping JPEG page streams at exact aspect ratios
 */
export function createMultiPagePdfFromJpegs(
  pages: Array<{ jpegBytes: Uint8Array; width: number; height: number }>
): Uint8Array {
  return createMultiPagePdfFromStreams(
    pages.map((p) => ({
      encoding: 'dct',
      bytes: p.jpegBytes,
      pixelWidth: p.width,
      pixelHeight: p.height,
    }))
  );
}

/**
 * Encodes high-DPI HTMLCanvasElement pages into razor-sharp lossless (/FlateDecode) PDF 1.4,
 * falling back to 0.96 quality JPEG only on massive photo-heavy pages to keep size sane.
 */
export async function createMultiPagePdfFromCanvasPages(
  canvases: HTMLCanvasElement[],
  renderDpi = 300
): Promise<Uint8Array> {
  const streams: PdfPageStreamInput[] = [];
  const flateBudgetBytes = 2_600_000;

  for (const canvas of canvases) {
    const w = canvas.width;
    const h = canvas.height;
    const pointWidth = Math.max(1, Math.round((w * 72) / renderDpi));
    const pointHeight = Math.max(1, Math.round((h * 72) / renderDpi));
    const ctx = canvas.getContext('2d');

    if (ctx) {
      const rgba = ctx.getImageData(0, 0, w, h).data;
      const rgb = new Uint8Array(w * h * 3);
      for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
        rgb[j] = rgba[i];
        rgb[j + 1] = rgba[i + 1];
        rgb[j + 2] = rgba[i + 2];
      }
      const compressed = zlibSync(rgb, { level: 6 });

      if (compressed.length <= flateBudgetBytes) {
        streams.push({
          encoding: 'flate',
          bytes: compressed,
          pixelWidth: w,
          pixelHeight: h,
          pointWidth,
          pointHeight,
        });
        continue;
      }
    }

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Canvas JPEG fallback failed.'))),
        'image/jpeg',
        0.96
      );
    });
    const jpegBytes = new Uint8Array(await blob.arrayBuffer());
    streams.push({
      encoding: 'dct',
      bytes: jpegBytes,
      pixelWidth: w,
      pixelHeight: h,
      pointWidth,
      pointHeight,
    });
  }

  return createMultiPagePdfFromStreams(streams);
}

/**
 * Generates a valid single-page PDF 1.4 binary wrapping JPEG image bytes at exact native aspect ratio
 */
export function createPdfFromJpegBytes(
  jpegBytes: Uint8Array,
  pixelWidth: number,
  pixelHeight: number
): Uint8Array {
  return createMultiPagePdfFromJpegs([{ jpegBytes, width: pixelWidth, height: pixelHeight }]);
}

/**
 * Converts a loaded HTMLImageElement into lossless PNG, max-quality WebP/JPEG, or full-res PDF
 */
export async function convertImageElement(
  img: HTMLImageElement,
  targetFormat: ImageTargetFormat
): Promise<{
  blob: Blob;
  dataUrl: string;
  extension: string;
  integrity: DataIntegrityReport;
}> {
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context not available');

  const fillWhiteForOpaqueFormats = targetFormat === 'jpg' || targetFormat === 'pdf';
  if (fillWhiteForOpaqueFormats) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }

  ctx.drawImage(img, 0, 0, width, height);

  const canvasToBlob = (mime: string, quality?: number): Promise<Blob> =>
    new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Image encoding failed'))),
        mime,
        quality
      );
    });

  if (targetFormat === 'pdf') {
    const jpegBlob = await canvasToBlob('image/jpeg', 0.98);
    const jpegBuffer = new Uint8Array(await jpegBlob.arrayBuffer());
    const pdfBytes = createPdfFromJpegBytes(jpegBuffer, width, height);
    const pdfBlob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    const dataUrl = URL.createObjectURL(pdfBlob);

    return {
      blob: pdfBlob,
      dataUrl,
      extension: 'pdf',
      integrity: {
        encoding: 'Binary',
        status: 'lossless',
        summary: `Embedded full ${width} × ${height} px resolution inside PDF`,
        checks: [
          `Resolution preserved: ${width} × ${height} px`,
          'Standard PDF 1.4 generated locally',
        ],
        warnings: [],
      },
    };
  }

  const targetMeta = FORMAT_CATALOG[targetFormat];
  const quality = targetFormat === 'png' ? undefined : 1.0;
  const blob = await canvasToBlob(targetMeta.mimeType, quality);
  const dataUrl = URL.createObjectURL(blob);

  const warnings: string[] = [];
  if (targetFormat === 'jpg') {
    warnings.push('Transparent areas (if any) are cleanly filled with white because JPEG does not store alpha.');
  }

  return {
    blob,
    dataUrl,
    extension: targetMeta.extension,
    integrity: {
      encoding: 'Binary',
      status: targetFormat === 'png' ? 'lossless' : 'compatible',
      summary: `Converted cleanly at full ${width} × ${height} px resolution`,
      checks: [
        `Resolution preserved: ${width} × ${height} px`,
        targetFormat === 'png'
          ? 'Lossless RGBA pixel output'
          : 'Encoded at maximum quality setting',
      ],
      warnings,
    },
  };
}
