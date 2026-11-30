import { describe, it, expect } from 'vitest';
import {
  validateImageFile,
  formatFileSize,
  buildCanvasFilterString,
  parseAspectRatioPreset,
  ImageAdjustments,
} from '../image-editor';

describe('Image Editor Core Logic', () => {
  describe('validateImageFile', () => {
    it('accepts valid common image files', () => {
      const validFiles = [
        new File(['mock'], 'photo.jpg', { type: 'image/jpeg' }),
        new File(['mock'], 'graphic.png', { type: 'image/png' }),
        new File(['mock'], 'banner.webp', { type: 'image/webp' }),
        new File(['mock'], 'animation.gif', { type: 'image/gif' }),
        new File(['mock'], 'vector.svg', { type: 'image/svg+xml' }),
      ];

      for (const file of validFiles) {
        const res = validateImageFile(file);
        expect(res.valid).toBe(true);
        expect(res.error).toBeUndefined();
      }
    });

    it('rejects unsupported non-image files', () => {
      const invalidFiles = [
        new File(['mock'], 'doc.pdf', { type: 'application/pdf' }),
        new File(['mock'], 'notes.txt', { type: 'text/plain' }),
        new File(['mock'], 'video.mp4', { type: 'video/mp4' }),
      ];

      for (const file of invalidFiles) {
        const res = validateImageFile(file);
        expect(res.valid).toBe(false);
        expect(res.error).toContain('Unsupported file format');
      }
    });

    it('warns when file is larger than 50MB', () => {
      // 60 MB file
      const largeFile = new File([new ArrayBuffer(1024)], 'large.jpg', {
        type: 'image/jpeg',
      });
      Object.defineProperty(largeFile, 'size', { value: 60 * 1024 * 1024 });

      const res = validateImageFile(largeFile);
      expect(res.valid).toBe(true);
      expect(res.warning).toContain('This image is large');
    });

    it('rejects files larger than 100MB for browser memory safety', () => {
      const hugeFile = new File([new ArrayBuffer(1024)], 'huge.png', {
        type: 'image/png',
      });
      Object.defineProperty(hugeFile, 'size', { value: 120 * 1024 * 1024 });

      const res = validateImageFile(hugeFile);
      expect(res.valid).toBe(false);
      expect(res.error).toContain('File is too large');
    });
  });

  describe('formatFileSize', () => {
    it('formats byte numbers correctly', () => {
      expect(formatFileSize(0)).toBe('0 B');
      expect(formatFileSize(512)).toBe('512 B');
      expect(formatFileSize(1024)).toBe('1 KB');
      expect(formatFileSize(50 * 1024)).toBe('50 KB');
      expect(formatFileSize(1024 * 1024)).toBe('1 MB');
      expect(formatFileSize(2.5 * 1024 * 1024)).toBe('2.5 MB');
    });
  });

  describe('buildCanvasFilterString', () => {
    it('returns "none" for default 0 adjustments', () => {
      const defaultAdjustments: ImageAdjustments = {
        brightness: 0,
        contrast: 0,
        saturation: 0,
        grayscale: 0,
        sepia: 0,
        blur: 0,
      };
      expect(buildCanvasFilterString(defaultAdjustments)).toBe('none');
    });

    it('builds combined CSS filter string for active adjustments', () => {
      const adjustments: ImageAdjustments = {
        brightness: 20,
        contrast: -10,
        saturation: 15,
        grayscale: 50,
        sepia: 25,
        blur: 3,
      };
      const filter = buildCanvasFilterString(adjustments);
      expect(filter).toContain('brightness(1.20)');
      expect(filter).toContain('contrast(0.90)');
      expect(filter).toContain('saturate(1.15)');
      expect(filter).toContain('grayscale(0.50)');
      expect(filter).toContain('sepia(0.25)');
      expect(filter).toContain('blur(3px)');
    });
  });

  describe('parseAspectRatioPreset', () => {
    it('returns numeric ratio or null', () => {
      expect(parseAspectRatioPreset('1:1')).toBe(1);
      expect(parseAspectRatioPreset('16:9')).toBeCloseTo(16 / 9);
      expect(parseAspectRatioPreset('9:16')).toBeCloseTo(9 / 16);
      expect(parseAspectRatioPreset('free')).toBeNull();
    });
  });
});
