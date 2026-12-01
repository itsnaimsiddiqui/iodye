export type RecordingQuality = 'auto' | '1080p' | '720p' | '4k';
export type RecordingFrameRate = 30 | 60;
export type PreferredRecordingFormat = 'auto' | 'webm' | 'mp4';

export interface SelectedMimeFormat {
  mimeType: string;
  extension: 'mp4' | 'webm';
  label: string;
}

export interface ScreenRecorderSupport {
  supported: boolean;
  reason?: string;
}

/**
 * Checks whether the current browser environment supports screen recording APIs
 */
export function checkScreenRecorderSupport(): ScreenRecorderSupport {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { supported: false, reason: 'Browser environment required.' };
  }

  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getDisplayMedia !== 'function') {
    return {
      supported: false,
      reason:
        'Screen recording is not supported in this browser (common on some mobile browsers). Please try Chrome, Edge, Firefox, or macOS Safari on desktop.',
    };
  }

  if (typeof MediaRecorder === 'undefined') {
    return {
      supported: false,
      reason: 'MediaRecorder API is not available in this browser.',
    };
  }

  return { supported: true };
}

/**
 * Formats seconds into HH:MM:SS or MM:SS display string
 */
export function formatRecordingDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export interface ExtendedDisplayMediaOptions extends DisplayMediaStreamOptions {
  systemAudio?: 'include' | 'exclude';
  surfaceSwitching?: 'include' | 'exclude';
}

export interface AudioCaptureSummary {
  hasSystem: boolean;
  hasMic: boolean;
  label: string;
  missingSystemWarning?: string;
}

/**
 * Builds getDisplayMedia constraints for selected quality, FPS, and system/tab audio preference.
 * Disables speech-only DSP (echoCancellation/noiseSuppression/autoGainControl) on system audio
 * and sets Chromium's systemAudio: 'include' hint for full-fidelity system audio capture.
 */
export function buildDisplayMediaConstraints(
  quality: RecordingQuality,
  fps: RecordingFrameRate,
  includeSystemAudio: boolean
): ExtendedDisplayMediaOptions {
  const videoConstraints: MediaTrackConstraints = {
    frameRate: { ideal: fps },
  };

  if (quality === '4k') {
    videoConstraints.width = { ideal: 3840 };
    videoConstraints.height = { ideal: 2160 };
  } else if (quality === '1080p') {
    videoConstraints.width = { ideal: 1920 };
    videoConstraints.height = { ideal: 1080 };
  } else if (quality === '720p') {
    videoConstraints.width = { ideal: 1280 };
    videoConstraints.height = { ideal: 720 };
  }

  const options: ExtendedDisplayMediaOptions = {
    video: videoConstraints,
    audio: includeSystemAudio
      ? {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        }
      : false,
  };

  if (includeSystemAudio) {
    options.systemAudio = 'include';
    options.surfaceSwitching = 'include';
  }

  return options;
}

/**
 * Summarizes which audio tracks were actually captured by the browser
 */
export function summarizeCapturedAudio(
  hasSystemAudioTrack: boolean,
  hasMicAudioTrack: boolean,
  systemAudioRequested: boolean
): AudioCaptureSummary {
  let label = 'Video Only (Muted)';
  if (hasSystemAudioTrack && hasMicAudioTrack) {
    label = 'System/Tab Audio + Mic';
  } else if (hasSystemAudioTrack) {
    label = 'System/Tab Audio Active';
  } else if (hasMicAudioTrack) {
    label = 'Microphone Audio Only';
  }

  let missingSystemWarning: string | undefined;
  if (systemAudioRequested && !hasSystemAudioTrack) {
    missingSystemWarning =
      'No system audio track was provided by the browser. To capture audio cleanly: select a Browser Tab and enable "Share tab audio", or on Windows enable "Also share system audio" for Entire Screen (on macOS, browsers restrict full-system audio outside Browser Tabs unless using a virtual audio input like BlackHole).';
  }

  return {
    hasSystem: hasSystemAudioTrack,
    hasMic: hasMicAudioTrack,
    label,
    missingSystemWarning,
  };
}

/**
 * Selects the best supported MediaRecorder MIME type & file extension
 */
export function getPreferredRecordingMimeType(
  preferredFormat: PreferredRecordingFormat = 'auto',
  isTypeSupportedFn: (type: string) => boolean = (t) =>
    typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t)
): SelectedMimeFormat {
  const mp4Candidates = [
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4;codecs=h264,aac',
    'video/mp4',
  ];

  const webmCandidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];

  const orderedCandidates =
    preferredFormat === 'mp4'
      ? [...mp4Candidates, ...webmCandidates]
      : [...webmCandidates, ...mp4Candidates];

  for (const mime of orderedCandidates) {
    if (isTypeSupportedFn(mime)) {
      const isMp4 = mime.startsWith('video/mp4');
      return {
        mimeType: mime,
        extension: isMp4 ? 'mp4' : 'webm',
        label: isMp4 ? 'MP4' : mime.includes('vp9') ? 'WebM (VP9)' : 'WebM',
      };
    }
  }

  return {
    mimeType: 'video/webm',
    extension: 'webm',
    label: 'WebM',
  };
}

/**
 * Checks whether native MP4 MediaRecorder capture is supported
 */
export function isMp4RecordingSupported(
  isTypeSupportedFn: (type: string) => boolean = (t) =>
    typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t)
): boolean {
  return (
    isTypeSupportedFn('video/mp4;codecs=avc1,mp4a.40.2') ||
    isTypeSupportedFn('video/mp4;codecs=h264,aac') ||
    isTypeSupportedFn('video/mp4')
  );
}

/**
 * Generates a clean timestamped download filename
 */
export function buildRecordingFileName(
  extension: 'mp4' | 'webm',
  now: Date = new Date()
): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const datePart = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const timePart = `${pad(now.getHours())}-${pad(now.getMinutes())}`;
  return `iodye-recording-${datePart}_${timePart}.${extension}`;
}

/**
 * Safely stops all tracks on one or more MediaStreams
 */
export function stopAllStreamTracks(streams: Array<MediaStream | null | undefined>): void {
  for (const stream of streams) {
    if (!stream) continue;
    stream.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {
        // Ignore track stop failures
      }
    });
  }
}

/**
 * Mixes system/tab audio and microphone audio into a single MediaStream using Web Audio API.
 * Returns the combined stream plus an optional AudioContext to close cleanly on stop.
 */
export async function combineCaptureStreams(
  displayStream: MediaStream,
  micStream: MediaStream | null
): Promise<{ combinedStream: MediaStream; audioContext: AudioContext | null }> {
  const videoTracks = displayStream.getVideoTracks();
  const displayAudioTracks = displayStream.getAudioTracks();
  const micAudioTracks = micStream ? micStream.getAudioTracks() : [];

  // If no audio tracks or only one audio source, combine directly without AudioContext overhead
  if (displayAudioTracks.length === 0 && micAudioTracks.length === 0) {
    return {
      combinedStream: new MediaStream([...videoTracks]),
      audioContext: null,
    };
  }

  if (displayAudioTracks.length > 0 && micAudioTracks.length === 0) {
    return {
      combinedStream: new MediaStream([...videoTracks, ...displayAudioTracks]),
      audioContext: null,
    };
  }

  if (displayAudioTracks.length === 0 && micAudioTracks.length > 0) {
    return {
      combinedStream: new MediaStream([...videoTracks, ...micAudioTracks]),
      audioContext: null,
    };
  }

  // Both system audio and microphone audio are present: mix cleanly via Web Audio API
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioContext = new AudioCtx();
  if (audioContext.state === 'suspended') {
    await audioContext.resume();
  }
  const destination = audioContext.createMediaStreamDestination();

  const sysSource = audioContext.createMediaStreamSource(new MediaStream(displayAudioTracks));
  sysSource.connect(destination);

  const micSource = audioContext.createMediaStreamSource(new MediaStream(micAudioTracks));
  micSource.connect(destination);

  return {
    combinedStream: new MediaStream([...videoTracks, ...destination.stream.getAudioTracks()]),
    audioContext,
  };
}
