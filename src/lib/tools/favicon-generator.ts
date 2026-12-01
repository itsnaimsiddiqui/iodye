export type FaviconSourceMode = 'image' | 'text' | 'emoji';
export type FaviconShape = 'rounded' | 'circle' | 'square';

export interface FaviconDesignConfig {
  mode: FaviconSourceMode;
  shape: FaviconShape;
  paddingPercent: number; // 0 to 25
  transparentBg: boolean;
  backgroundColor: string;
  useGradient: boolean;
  gradientColor: string;
  // Text mode
  text: string;
  textColor: string;
  // Emoji mode
  emoji: string;
}

export interface FaviconVariantSpec {
  id: string;
  fileName: string;
  size: number;
  purpose: string;
}

export interface GeneratedFaviconAsset {
  id: string;
  fileName: string;
  size: number;
  purpose: string;
  blob: Blob;
  bytes: Uint8Array;
  dataUrl: string;
}

export const FAVICON_PNG_VARIANTS: FaviconVariantSpec[] = [
  { id: 'png-16', fileName: 'favicon-16x16.png', size: 16, purpose: 'Classic browser tab' },
  { id: 'png-32', fileName: 'favicon-32x32.png', size: 32, purpose: 'Standard retina tab' },
  { id: 'png-48', fileName: 'favicon-48x48.png', size: 48, purpose: 'Desktop shortcut & search' },
  { id: 'apple-180', fileName: 'apple-touch-icon.png', size: 180, purpose: 'iOS Home Screen' },
  { id: 'android-192', fileName: 'android-chrome-192x192.png', size: 192, purpose: 'Android Chrome icon' },
  { id: 'android-512', fileName: 'android-chrome-512x512.png', size: 512, purpose: 'PWA splash screen' },
];

/**
 * Generates standard site.webmanifest JSON content
 */
export function buildWebManifest(appName = 'My Website', themeColor = '#0f172a'): string {
  return JSON.stringify(
    {
      name: appName.trim() || 'My Website',
      short_name: appName.trim() || 'Website',
      icons: [
        {
          src: '/android-chrome-192x192.png',
          sizes: '192x192',
          type: 'image/png',
        },
        {
          src: '/android-chrome-512x512.png',
          sizes: '512x512',
          type: 'image/png',
        },
      ],
      theme_color: themeColor,
      background_color: '#ffffff',
      display: 'standalone',
    },
    null,
    2
  );
}

/**
 * Generates copyable HTML <head> link tags or Next.js Metadata snippet
 */
export function buildFaviconHtmlTags(includeSvg = false): string {
  const lines = [
    '<link rel="icon" href="/favicon.ico" sizes="any" />',
    ...(includeSvg ? ['<link rel="icon" href="/favicon.svg" type="image/svg+xml" />'] : []),
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />',
    '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />',
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />',
    '<link rel="manifest" href="/site.webmanifest" />',
  ];
  return lines.join('\n');
}

/**
 * Builds an SVG string representation for Text or Emoji favicons
 */
export function buildVectorFaviconSvg(config: FaviconDesignConfig): string {
  const size = 512;
  const rx = config.shape === 'circle' ? 256 : config.shape === 'rounded' ? 112 : 0;

  let bgFill = 'none';
  let defs = '';
  if (!config.transparentBg) {
    if (config.useGradient) {
      defs = `<defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${escapeSvgAttr(config.backgroundColor)}" /><stop offset="100%" stop-color="${escapeSvgAttr(config.gradientColor)}" /></linearGradient></defs>`;
      bgFill = 'url(#g)';
    } else {
      bgFill = escapeSvgAttr(config.backgroundColor);
    }
  }

  const contentScale = (100 - config.paddingPercent * 1.5) / 100;

  let innerElement = '';
  if (config.mode === 'text') {
    const label = (config.text || 'IO').slice(0, 3);
    const fontSize = label.length === 1 ? 300 : label.length === 2 ? 230 : 175;
    innerElement = `<text x="50%" y="53%" dominant-baseline="central" text-anchor="middle" fill="${escapeSvgAttr(
      config.textColor
    )}" font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-weight="800" font-size="${Math.round(
      fontSize * contentScale
    )}">${escapeXmlText(label)}</text>`;
  } else {
    const emoji = (config.emoji || '🚀').trim() || '🚀';
    innerElement = `<text x="50%" y="54%" dominant-baseline="central" text-anchor="middle" font-size="${Math.round(
      310 * contentScale
    )}">${escapeXmlText(emoji)}</text>`;
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">`,
    defs,
    bgFill !== 'none'
      ? `  <rect width="${size}" height="${size}" rx="${rx}" fill="${bgFill}" />`
      : '',
    `  ${innerElement}`,
    '</svg>',
  ]
    .filter(Boolean)
    .join('\n');
}

function escapeXmlText(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeSvgAttr(str: string): string {
  return escapeXmlText(str).replace(/"/g, '&quot;');
}

/**
 * Encodes one or more PNG-encoded icon frames (e.g. 16x16, 32x32, 48x48)
 * into a standard multi-resolution .ico binary container.
 */
export function buildMultiSizeIco(
  frames: Array<{ size: number; pngBytes: Uint8Array }>
): Uint8Array {
  if (frames.length === 0) {
    throw new Error('At least one PNG frame is required to build favicon.ico');
  }

  const headerSize = 6;
  const dirEntrySize = 16;
  const directorySize = dirEntrySize * frames.length;
  const totalPngSize = frames.reduce((sum, f) => sum + f.pngBytes.length, 0);

  const output = new Uint8Array(headerSize + directorySize + totalPngSize);
  const view = new DataView(output.buffer);

  // ICONDIR header
  view.setUint16(0, 0, true); // Reserved (0)
  view.setUint16(2, 1, true); // Type (1 = ICO)
  view.setUint16(4, frames.length, true); // Image count

  let dataOffset = headerSize + directorySize;

  frames.forEach((frame, idx) => {
    const entryOffset = headerSize + idx * dirEntrySize;
    const dimByte = frame.size >= 256 ? 0 : frame.size;

    view.setUint8(entryOffset + 0, dimByte); // Width
    view.setUint8(entryOffset + 1, dimByte); // Height
    view.setUint8(entryOffset + 2, 0); // Color palette count (0 = true color)
    view.setUint8(entryOffset + 3, 0); // Reserved
    view.setUint16(entryOffset + 4, 1, true); // Color planes
    view.setUint16(entryOffset + 6, 32, true); // Bits per pixel (RGBA)
    view.setUint32(entryOffset + 8, frame.pngBytes.length, true); // Image data size
    view.setUint32(entryOffset + 12, dataOffset, true); // Offset from start of file

    output.set(frame.pngBytes, dataOffset);
    dataOffset += frame.pngBytes.length;
  });

  return output;
}

/* -------------------------------------------------------------------------- */
/*                     Pure-TS Store ZIP Archive Builder                      */
/* -------------------------------------------------------------------------- */

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export interface ZipEntryInput {
  name: string;
  data: Uint8Array;
}

/**
 * Packages files into a standard uncompressed (Store method 0) ZIP archive
 * compatible with macOS, Windows, and Linux extractors with zero dependencies.
 */
export function buildZipArchive(entries: ZipEntryInput[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const crc = computeCrc32(entry.data);
    const size = entry.data.length;

    // Local File Header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Signature PK\x03\x04
    lv.setUint16(4, 20, true); // Version needed (2.0)
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Compression method: 0 (STORE)
    lv.setUint16(10, 0, true); // Mod time
    lv.setUint16(12, 0, true); // Mod date
    lv.setUint32(14, crc, true); // CRC-32
    lv.setUint32(18, size, true); // Compressed size
    lv.setUint32(22, size, true); // Uncompressed size
    lv.setUint16(26, nameBytes.length, true); // Filename length
    lv.setUint16(28, 0, true); // Extra field length
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, entry.data);

    // Central Directory Header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // Signature PK\x01\x02
    cv.setUint16(4, 20, true); // Version made by
    cv.setUint16(6, 20, true); // Version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // Compression: STORE
    cv.setUint16(12, 0, true); // Mod time
    cv.setUint16(14, 0, true); // Mod date
    cv.setUint32(16, crc, true); // CRC-32
    cv.setUint32(20, size, true); // Compressed size
    cv.setUint32(24, size, true); // Uncompressed size
    cv.setUint16(28, nameBytes.length, true); // Filename length
    cv.setUint16(30, 0, true); // Extra field length
    cv.setUint16(32, 0, true); // Comment length
    cv.setUint16(34, 0, true); // Disk number start
    cv.setUint16(36, 0, true); // Internal attrs
    cv.setUint32(38, 0, true); // External attrs
    cv.setUint32(42, offset, true); // Relative offset of local header
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + size;
  }

  const centralDirSize = centralParts.reduce((s, p) => s + p.length, 0);

  // End of Central Directory Record (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); // Signature PK\x05\x06
  ev.setUint16(4, 0, true); // Disk number
  ev.setUint16(6, 0, true); // Start disk
  ev.setUint16(8, entries.length, true); // Entries on disk
  ev.setUint16(10, entries.length, true); // Total entries
  ev.setUint32(12, centralDirSize, true); // Size of central directory
  ev.setUint32(16, offset, true); // Offset of central directory
  ev.setUint16(20, 0, true); // Comment length

  const totalLength = offset + centralDirSize + eocd.length;
  const archive = new Uint8Array(totalLength);
  let pos = 0;

  for (const part of localParts) {
    archive.set(part, pos);
    pos += part.length;
  }
  for (const part of centralParts) {
    archive.set(part, pos);
    pos += part.length;
  }
  archive.set(eocd, pos);

  return archive;
}

/* -------------------------------------------------------------------------- */
/*                     Canvas Icon Renderer (Browser Side)                    */
/* -------------------------------------------------------------------------- */

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Renders a crisp favicon PNG of the requested pixel size using Canvas 2D
 */
export async function renderFaviconPng(
  size: number,
  config: FaviconDesignConfig,
  sourceImage: HTMLImageElement | null
): Promise<{ blob: Blob; bytes: Uint8Array; dataUrl: string }> {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const radius =
    config.shape === 'circle'
      ? size / 2
      : config.shape === 'rounded'
      ? Math.round(size * 0.22)
      : 0;

  // Clip shape
  ctx.save();
  if (radius > 0) {
    drawRoundedRectPath(ctx, 0, 0, size, size, radius);
    ctx.clip();
  }

  // Background fill
  if (!config.transparentBg) {
    if (config.useGradient) {
      const grad = ctx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, config.backgroundColor);
      grad.addColorStop(1, config.gradientColor);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = config.backgroundColor;
    }
    ctx.fillRect(0, 0, size, size);
  }

  const paddingPx = Math.round((config.paddingPercent / 100) * size);
  const innerSize = Math.max(1, size - paddingPx * 2);

  if (config.mode === 'image' && sourceImage) {
    const imgW = sourceImage.naturalWidth || sourceImage.width;
    const imgH = sourceImage.naturalHeight || sourceImage.height;
    const scale = Math.min(innerSize / imgW, innerSize / imgH);
    const drawW = imgW * scale;
    const drawH = imgH * scale;
    const drawX = (size - drawW) / 2;
    const drawY = (size - drawH) / 2;
    ctx.drawImage(sourceImage, drawX, drawY, drawW, drawH);
  } else if (config.mode === 'text') {
    const label = (config.text || 'IO').slice(0, 3);
    const ratio = label.length === 1 ? 0.62 : label.length === 2 ? 0.46 : 0.34;
    const fontSize = Math.max(8, Math.round(innerSize * ratio));
    ctx.fillStyle = config.textColor;
    ctx.font = `800 ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, size / 2, size * 0.53);
  } else {
    const emoji = (config.emoji || '🚀').trim() || '🚀';
    const fontSize = Math.max(8, Math.round(innerSize * 0.65));
    ctx.font = `${fontSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, size / 2, size * 0.54);
  }

  ctx.restore();

  const blob: Blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('PNG encoding failed'))),
      'image/png'
    );
  });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const dataUrl = URL.createObjectURL(blob);

  return { blob, bytes, dataUrl };
}
