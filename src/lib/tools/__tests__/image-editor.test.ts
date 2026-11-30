import { describe, it, expect } from 'vitest';
import {
  validateImageFile,
  formatFileSize,
  buildCanvasFilterString,
  parseAspectRatioPreset,
  calculateCropPixels,
  calculateAspectRatioCrop,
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
      expect(parseAspectRatioPreset('4:3')).toBeCloseTo(4 / 3);
      expect(parseAspectRatioPreset('3:2')).toBeCloseTo(3 / 2);
      expect(parseAspectRatioPreset('free')).toBeNull();
    });
  });

  describe('calculateCropPixels', () => {
    it('calculates pixel bounds from percentage crop accurately', () => {
      const crop = { x: 10, y: 20, width: 50, height: 60 };
      const pixels = calculateCropPixels(crop, 1000, 500);

      expect(pixels.x).toBe(100);
      expect(pixels.y).toBe(100);
      expect(pixels.width).toBe(500);
      expect(pixels.height).toBe(300);
    });

    it('clamps coordinates safely within image dimensions', () => {
      const crop = { x: 80, y: 90, width: 50, height: 50 };
      const pixels = calculateCropPixels(crop, 1000, 500);

      expect(pixels.x).toBe(800);
      expect(pixels.y).toBe(450);
      expect(pixels.width).toBe(200); // capped at 1000 - 800
      expect(pixels.height).toBe(50); // capped at 500 - 450
    });
  });

  describe('calculateAspectRatioCrop', () => {
    it('returns full 100% crop for freeform', () => {
      const crop = calculateAspectRatioCrop('free', 1920, 1080);
      expect(crop).toEqual({ x: 0, y: 0, width: 100, height: 100 });
    });

    it('calculates centered 1:1 square crop on landscape image', () => {
      // 1200 x 800 image
      const crop = calculateAspectRatioCrop('1:1', 1200, 800);
      // Height should be 100%, width should be (800 / 1200) * 100 = 66.666%
      expect(crop.height).toBe(100);
      expect(crop.y).toBe(0);
      expect(crop.width).toBeCloseTo(66.666, 1);
      expect(crop.x).toBeCloseTo((100 - 66.666) / 2, 1);
    });

    it('calculates centered 1:1 square crop on portrait image', () => {
      // 800 x 1200 image
      const crop = calculateAspectRatioCrop('1:1', 800, 1200);
      // Width should be 100%, height should be (800 / 1200) * 100 = 66.666%
      expect(crop.width).toBe(100);
      expect(crop.x).toBe(0);
      expect(crop.height).toBeCloseTo(66.666, 1);
      expect(crop.y).toBeCloseTo((100 - 66.666) / 2, 1);
    });

    it('calculates centered 16:9 landscape crop on square image', () => {
      // 1000 x 1000 image
      const crop = calculateAspectRatioCrop('16:9', 1000, 1000);
      // Desired ratio is 16/9 ≈ 1.777. Image ratio is 1. Image is taller than 16:9.
      expect(crop.width).toBe(100);
      expect(crop.x).toBe(0);
      expect(crop.height).toBeCloseTo((9 / 16) * 100, 1);
      expect(crop.y).toBeCloseTo((100 - (9 / 16) * 100) / 2, 1);
    });
  });
});
