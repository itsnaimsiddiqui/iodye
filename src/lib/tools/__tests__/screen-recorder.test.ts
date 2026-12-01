import { describe, it, expect } from 'vitest';
import {
  formatRecordingDuration,
  buildDisplayMediaConstraints,
  summarizeCapturedAudio,
  getPreferredRecordingMimeType,
  isMp4RecordingSupported,
  buildRecordingFileName,
} from '../screen-recorder';

describe('Screen Recorder Core Logic', () => {
  describe('formatRecordingDuration', () => {
    it('formats seconds into MM:SS and HH:MM:SS cleanly', () => {
      expect(formatRecordingDuration(0)).toBe('00:00');
      expect(formatRecordingDuration(9)).toBe('00:09');
      expect(formatRecordingDuration(65)).toBe('01:05');
      expect(formatRecordingDuration(3599)).toBe('59:59');
      expect(formatRecordingDuration(3661)).toBe('01:01:01');
      expect(formatRecordingDuration(-5)).toBe('00:00');
    });
  });

  describe('buildDisplayMediaConstraints', () => {
    it('builds constraints for auto quality with full-fidelity systemAudio flags', () => {
      const c = buildDisplayMediaConstraints('auto', 30, true);
      expect(c.systemAudio).toBe('include');
      expect(c.audio).toEqual({
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      });
      expect(c.video).toEqual({ frameRate: { ideal: 30 } });
    });

    it('builds constraints for 1080p, 720p, and 4k presets', () => {
      expect(buildDisplayMediaConstraints('1080p', 60, false)).toEqual({
        video: {
          frameRate: { ideal: 60 },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });

      const hd = buildDisplayMediaConstraints('720p', 30, true);
      expect(hd.video).toEqual({
        frameRate: { ideal: 30 },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      });
      expect(hd.systemAudio).toBe('include');

      const uhd = buildDisplayMediaConstraints('4k', 60, true);
      expect(uhd.video).toEqual({
        frameRate: { ideal: 60 },
        width: { ideal: 3840 },
        height: { ideal: 2160 },
      });
      expect(uhd.systemAudio).toBe('include');
    });
  });

  describe('summarizeCapturedAudio', () => {
    it('reports active system and mic tracks accurately', () => {
      const both = summarizeCapturedAudio(true, true, true);
      expect(both.label).toBe('System/Tab Audio + Mic');
      expect(both.missingSystemWarning).toBeUndefined();

      const sysOnly = summarizeCapturedAudio(true, false, true);
      expect(sysOnly.label).toBe('System/Tab Audio Active');
      expect(sysOnly.missingSystemWarning).toBeUndefined();

      const missingSys = summarizeCapturedAudio(false, false, true);
      expect(missingSys.label).toBe('Video Only (Muted)');
      expect(missingSys.missingSystemWarning).toContain('No system audio track');
    });
  });

  describe('getPreferredRecordingMimeType', () => {
    it('picks VP9 WebM when supported in auto/webm mode', () => {
      const isSupported = (m: string) => m === 'video/webm;codecs=vp9,opus' || m === 'video/webm';
      const selected = getPreferredRecordingMimeType('auto', isSupported);

      expect(selected.mimeType).toBe('video/webm;codecs=vp9,opus');
      expect(selected.extension).toBe('webm');
      expect(selected.label).toBe('WebM (VP9)');
    });

    it('prefers MP4 when user selects mp4 and browser supports it', () => {
      const isSupported = (m: string) =>
        m === 'video/mp4;codecs=avc1,mp4a.40.2' || m === 'video/webm;codecs=vp9,opus';

      const selected = getPreferredRecordingMimeType('mp4', isSupported);
      expect(selected.mimeType).toBe('video/mp4;codecs=avc1,mp4a.40.2');
      expect(selected.extension).toBe('mp4');
      expect(selected.label).toBe('MP4');
      expect(isMp4RecordingSupported(isSupported)).toBe(true);
    });

    it('falls back gracefully to WebM when MP4 is unsupported', () => {
      const isSupported = (m: string) => m === 'video/webm';
      expect(isMp4RecordingSupported(isSupported)).toBe(false);

      const selected = getPreferredRecordingMimeType('mp4', isSupported);
      expect(selected.extension).toBe('webm');
      expect(selected.mimeType).toBe('video/webm');
    });
  });

  describe('buildRecordingFileName', () => {
    it('builds predictable timestamped filenames', () => {
      const sampleDate = new Date(2026, 11, 1, 16, 5); // 2026-12-01 16:05
      expect(buildRecordingFileName('webm', sampleDate)).toBe(
        'iodye-recording-2026-12-01_16-05.webm'
      );
      expect(buildRecordingFileName('mp4', sampleDate)).toBe(
        'iodye-recording-2026-12-01_16-05.mp4'
      );
    });
  });
});
