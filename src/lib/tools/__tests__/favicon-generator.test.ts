import { describe, it, expect } from 'vitest';
import {
  buildMultiSizeIco,
  computeCrc32,
  buildZipArchive,
  buildWebManifest,
  buildFaviconHtmlTags,
  buildVectorFaviconSvg,
  FaviconDesignConfig,
} from '../favicon-generator';

describe('Favicon Generator Core Logic', () => {
  describe('buildMultiSizeIco', () => {
    it('encodes multi-resolution PNG frames into a valid ICO binary', () => {
      const png16 = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2]);
      const png32 = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 3, 4, 5, 6]);
      const ico = buildMultiSizeIco([
        { size: 16, pngBytes: png16 },
        { size: 32, pngBytes: png32 },
      ]);

      const view = new DataView(ico.buffer);
      expect(view.getUint16(0, true)).toBe(0); // reserved
      expect(view.getUint16(2, true)).toBe(1); // type = ICO
      expect(view.getUint16(4, true)).toBe(2); // 2 frames

      // Entry 0 (16x16)
      expect(view.getUint8(6)).toBe(16);
      expect(view.getUint8(7)).toBe(16);
      expect(view.getUint32(6 + 8, true)).toBe(png16.length);
      const offset0 = view.getUint32(6 + 12, true);
      expect(offset0).toBe(6 + 32);
      expect(Array.from(ico.slice(offset0, offset0 + png16.length))).toEqual(Array.from(png16));

      // Entry 1 (32x32)
      expect(view.getUint8(22)).toBe(32);
      expect(view.getUint8(23)).toBe(32);
      expect(view.getUint32(22 + 8, true)).toBe(png32.length);
      const offset1 = view.getUint32(22 + 12, true);
      expect(offset1).toBe(offset0 + png16.length);
      expect(Array.from(ico.slice(offset1, offset1 + png32.length))).toEqual(Array.from(png32));
    });

    it('throws if no frames are provided', () => {
      expect(() => buildMultiSizeIco([])).toThrow();
    });
  });

  describe('computeCrc32 & buildZipArchive', () => {
    it('matches standard IEEE CRC-32 check value for "123456789"', () => {
      const bytes = new TextEncoder().encode('123456789');
      expect(computeCrc32(bytes)).toBe(0xcbf43926);
    });

    it('builds valid ZIP archive with PK local, central directory, and EOCD headers', () => {
      const file1 = new TextEncoder().encode('hello');
      const file2 = new TextEncoder().encode('{"name":"iodye"}');

      const zip = buildZipArchive([
        { name: 'favicon.txt', data: file1 },
        { name: 'site.webmanifest', data: file2 },
      ]);

      const view = new DataView(zip.buffer);
      // Starts with PK\x03\x04 local file header
      expect(view.getUint32(0, true)).toBe(0x04034b50);

      // Ends with 22-byte EOCD signature PK\x05\x06
      const eocdOffset = zip.length - 22;
      expect(view.getUint32(eocdOffset, true)).toBe(0x06054b50);
      expect(view.getUint16(eocdOffset + 8, true)).toBe(2); // entries on disk
      expect(view.getUint16(eocdOffset + 10, true)).toBe(2); // total entries

      const centralDirOffset = view.getUint32(eocdOffset + 16, true);
      expect(view.getUint32(centralDirOffset, true)).toBe(0x02014b50);
    });
  });

  describe('buildWebManifest & buildFaviconHtmlTags', () => {
    it('generates valid JSON site.webmanifest', () => {
      const manifestStr = buildWebManifest('iodye Studio', '#0284c7');
      const parsed = JSON.parse(manifestStr);
      expect(parsed.name).toBe('iodye Studio');
      expect(parsed.theme_color).toBe('#0284c7');
      expect(parsed.icons).toHaveLength(2);
      expect(parsed.icons[0].sizes).toBe('192x192');
      expect(parsed.icons[1].sizes).toBe('512x512');
    });

    it('builds complete HTML head tags with optional SVG link', () => {
      const withoutSvg = buildFaviconHtmlTags(false);
      expect(withoutSvg).toContain('/favicon.ico');
      expect(withoutSvg).toContain('/apple-touch-icon.png');
      expect(withoutSvg).not.toContain('image/svg+xml');

      const withSvg = buildFaviconHtmlTags(true);
      expect(withSvg).toContain('/favicon.svg');
      expect(withSvg).toContain('image/svg+xml');
    });
  });

  describe('buildVectorFaviconSvg', () => {
    it('escapes special characters and renders text and gradient SVG cleanly', () => {
      const config: FaviconDesignConfig = {
        mode: 'text',
        shape: 'rounded',
        paddingPercent: 10,
        transparentBg: false,
        backgroundColor: '#0284c7',
        useGradient: true,
        gradientColor: '#7c3aed',
        text: 'A&B',
        textColor: '#ffffff',
        emoji: '🚀',
      };

      const svg = buildVectorFaviconSvg(config);
      expect(svg).toContain('<svg');
      expect(svg).toContain('linearGradient');
      expect(svg).toContain('A&amp;B');
      expect(svg).toContain('rx="112"');
    });
  });
});
