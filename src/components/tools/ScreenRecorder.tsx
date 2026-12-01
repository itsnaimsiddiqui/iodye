'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Video,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Square,
  Download,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  Monitor,
  CheckCircle2,
} from 'lucide-react';
import {
  RecordingQuality,
  RecordingFrameRate,
  PreferredRecordingFormat,
  SelectedMimeFormat,
  AudioCaptureSummary,
  checkScreenRecorderSupport,
  formatRecordingDuration,
  buildDisplayMediaConstraints,
  summarizeCapturedAudio,
  getPreferredRecordingMimeType,
  isMp4RecordingSupported,
  buildRecordingFileName,
  stopAllStreamTracks,
  combineCaptureStreams,
} from '@/lib/tools/screen-recorder';
import { formatFileSize } from '@/lib/tools/image-editor';
import { useDonate } from '@/components/support/DonateContext';

type RecorderStatus = 'idle' | 'starting' | 'recording' | 'paused' | 'ready';

export function ScreenRecorder() {
  const { triggerActionDonatePrompt } = useDonate();

  // Setup preferences
  const [quality, setQuality] = useState<RecordingQuality>('auto');
  const [fps, setFps] = useState<RecordingFrameRate>(30);
  const [includeSystemAudio, setIncludeSystemAudio] = useState<boolean>(true);
  const [includeMic, setIncludeMic] = useState<boolean>(false);
  const [preferredFormat, setPreferredFormat] = useState<PreferredRecordingFormat>('auto');
  const [mp4Supported, setMp4Supported] = useState<boolean>(false);
  const [supportCheck, setSupportCheck] = useState<{ supported: boolean; reason?: string }>({
    supported: true,
  });

  // Active recording & output state
  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [recordedBytes, setRecordedBytes] = useState<number>(0);
  const [capturedResolution, setCapturedResolution] = useState<{ width: number; height: number } | null>(
    null
  );
  const [activeMime, setActiveMime] = useState<SelectedMimeFormat>({
    mimeType: 'video/webm',
    extension: 'webm',
    label: 'WebM',
  });
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [finalBlobSize, setFinalBlobSize] = useState<number>(0);
  const [audioSummary, setAudioSummary] = useState<AudioCaptureSummary | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);

  // Refs for cleanup & live media streams
  const liveVideoRef = useRef<HTMLVideoElement>(null);
  const displayStreamRef = useRef<MediaStream | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordedUrlRef = useRef<string | null>(null);

  recordedUrlRef.current = recordedUrl;

  // Check browser support on client mount
  useEffect(() => {
    setSupportCheck(checkScreenRecorderSupport());
    setMp4Supported(isMp4RecordingSupported());
  }, []);

  const clearTimer = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  }, []);

  const cleanupStreams = useCallback(() => {
    clearTimer();
    stopAllStreamTracks([displayStreamRef.current, micStreamRef.current]);
    displayStreamRef.current = null;
    micStreamRef.current = null;

    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
  }, [clearTimer]);

  // Cleanup everything on unmount
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore
        }
      }
      cleanupStreams();
      if (recordedUrlRef.current) {
        URL.revokeObjectURL(recordedUrlRef.current);
      }
    };
  }, [cleanupStreams]);

  // Attach live display stream whenever entering active recording/paused UI
  useEffect(() => {
    if ((status === 'recording' || status === 'paused') && liveVideoRef.current && displayStreamRef.current) {
      if (liveVideoRef.current.srcObject !== displayStreamRef.current) {
        liveVideoRef.current.srcObject = displayStreamRef.current;
      }
    }
  }, [status]);

  const stopRecording = useCallback(() => {
    clearTimer();
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      cleanupStreams();
    }
  }, [clearTimer, cleanupStreams]);

  const handleStartRecording = async () => {
    setErrorMsg(null);
    setWarningMsg(null);

    const check = checkScreenRecorderSupport();
    if (!check.supported) {
      setErrorMsg(check.reason || 'Screen recording is unavailable in this browser.');
      return;
    }

    setStatus('starting');

    try {
      // 1. Prompt user to pick Screen, Window, or Browser Tab
      const displayConstraints = buildDisplayMediaConstraints(quality, fps, includeSystemAudio);
      let displayStream: MediaStream;
      try {
        displayStream = await navigator.mediaDevices.getDisplayMedia(displayConstraints);
      } catch (constraintErr) {
        // Fallback for browsers that reject Chromium systemAudio / audio constraint objects
        if (
          constraintErr instanceof DOMException &&
          (constraintErr.name === 'NotAllowedError' || constraintErr.name === 'AbortError')
        ) {
          throw constraintErr;
        }
        displayStream = await navigator.mediaDevices.getDisplayMedia({
          video: displayConstraints.video,
          audio: includeSystemAudio,
        });
      }
      displayStreamRef.current = displayStream;

      // Capture actual video resolution for HUD display
      const videoTrack = displayStream.getVideoTracks()[0];
      if (videoTrack) {
        const settings = videoTrack.getSettings();
        if (settings.width && settings.height) {
          setCapturedResolution({ width: settings.width, height: settings.height });
        }
      }

      // 2. Optionally capture Microphone audio
      let micStream: MediaStream | null = null;
      let micWarning: string | undefined;
      if (includeMic) {
        try {
          micStream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
            video: false,
          });
          micStreamRef.current = micStream;
        } catch {
          micWarning =
            'Microphone permission was denied or unavailable. Continuing screen capture without mic audio.';
        }
      }

      // Inspect captured audio tracks so the user gets immediate honest feedback
      const hasSystemTrack = displayStream.getAudioTracks().length > 0;
      const hasMicTrack = Boolean(micStream && micStream.getAudioTracks().length > 0);
      const summary = summarizeCapturedAudio(hasSystemTrack, hasMicTrack, includeSystemAudio);
      setAudioSummary(summary);

      if (micWarning) {
        setWarningMsg(micWarning);
      } else if (summary.missingSystemWarning) {
        setWarningMsg(summary.missingSystemWarning);
      }

      // 3. Combine video + mixed audio streams
      const { combinedStream, audioContext } = await combineCaptureStreams(displayStream, micStream);
      audioContextRef.current = audioContext;

      // 4. Negotiate best supported codec & container
      const selectedMime = getPreferredRecordingMimeType(preferredFormat);
      setActiveMime(selectedMime);

      chunksRef.current = [];
      setRecordedBytes(0);
      setElapsedSeconds(0);

      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(combinedStream, {
          mimeType: selectedMime.mimeType,
          videoBitsPerSecond: quality === '4k' ? 8_000_000 : quality === '1080p' ? 5_000_000 : 3_000_000,
        });
      } catch {
        // Fallback if options object isn't accepted by browser
        recorder = new MediaRecorder(combinedStream);
      }

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
          setRecordedBytes((prev) => prev + event.data.size);
        }
      };

      recorder.onstop = () => {
        const finalBlob = new Blob(chunksRef.current, {
          type: recorder.mimeType || selectedMime.mimeType,
        });
        const objectUrl = URL.createObjectURL(finalBlob);

        setRecordedUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return objectUrl;
        });
        setFinalBlobSize(finalBlob.size);
        cleanupStreams();
        setStatus('ready');
      };

      recorder.onerror = () => {
        setErrorMsg('An error occurred during recording. Your captured chunks have been cleared.');
        cleanupStreams();
        setStatus('idle');
      };

      // Handle browser's native "Stop sharing" button cleanly
      if (videoTrack) {
        videoTrack.onended = () => {
          if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
          }
        };
      }

      // Request data chunks every 1 second so live size updates and long recordings stay smooth
      recorder.start(1000);
      setStatus('recording');

      timerIntervalRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      cleanupStreams();
      setStatus('idle');

      if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'AbortError')) {
        setErrorMsg('Screen sharing was cancelled. Click Start Recording whenever you are ready.');
      } else {
        setErrorMsg(
          err instanceof Error
            ? `Unable to start recording: ${err.message}`
            : 'Unable to start screen recording.'
        );
      }
    }
  };

  const handlePauseResume = () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;

    if (recorder.state === 'recording') {
      recorder.pause();
      clearTimer();
      setStatus('paused');
    } else if (recorder.state === 'paused') {
      recorder.resume();
      timerIntervalRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
      setStatus('recording');
    }
  };

  const handleDownload = () => {
    if (!recordedUrl) return;
    const fileName = buildRecordingFileName(activeMime.extension);
    const a = document.createElement('a');
    a.href = recordedUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    triggerActionDonatePrompt('Screen Recorder');
  };

  const handleReset = () => {
    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
    }
    chunksRef.current = [];
    setFinalBlobSize(0);
    setRecordedBytes(0);
    setElapsedSeconds(0);
    setCapturedResolution(null);
    setAudioSummary(null);
    setErrorMsg(null);
    setWarningMsg(null);
    setStatus('idle');
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {!supportCheck.supported && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs sm:text-sm text-amber-800 dark:text-amber-300 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-500 mt-0.5" />
          <div>
            <p className="font-semibold">Browser Compatibility Notice</p>
            <p className="mt-1 opacity-90">{supportCheck.reason}</p>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs sm:text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {warningMsg && (
        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
          <span>{warningMsg}</span>
        </div>
      )}

      {/* 1. Idle Setup View */}
      {(status === 'idle' || status === 'starting') && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
                <Monitor className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                  Capture Screen, Window, or Tab
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Configure audio and video quality below, then click Start Recording.
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 rounded-full border border-emerald-200/60 dark:border-emerald-900/50 self-start sm:self-center">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Private • Zero Uploads</span>
            </div>
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Audio Capture Toggles */}
            <div className="space-y-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Audio Sources
              </label>

              <button
                type="button"
                onClick={() => setIncludeSystemAudio((prev) => !prev)}
                className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-left transition ${
                  includeSystemAudio
                    ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/30'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      includeSystemAudio
                        ? 'bg-brand-500 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {includeSystemAudio ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      System / Tab Audio
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Capture browser tab or computer audio
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                    includeSystemAudio
                      ? 'bg-brand-100 dark:bg-brand-900/60 text-brand-700 dark:text-brand-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {includeSystemAudio ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIncludeMic((prev) => !prev)}
                className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-left transition ${
                  includeMic
                    ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/30'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      includeMic
                        ? 'bg-brand-500 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {includeMic ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Microphone Narration
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Record your voice alongside screen video
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                    includeMic
                      ? 'bg-brand-100 dark:bg-brand-900/60 text-brand-700 dark:text-brand-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {includeMic ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>

            {/* Video Quality, FPS & Format */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                  Target Resolution
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'auto', label: 'Native' },
                      { id: '720p', label: '720p' },
                      { id: '1080p', label: '1080p' },
                      { id: '4k', label: '4K' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setQuality(opt.id)}
                      className={`py-2 px-2 rounded-xl text-xs font-medium border transition ${
                        quality === opt.id
                          ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                    Frame Rate
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {([30, 60] as RecordingFrameRate[]).map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setFps(rate)}
                        className={`py-2 px-2 rounded-xl text-xs font-medium border transition ${
                          fps === rate
                            ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {rate} fps
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                    Output Format
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'auto', label: 'Auto' },
                        { id: 'webm', label: 'WebM' },
                        { id: 'mp4', label: 'MP4' },
                      ] as const
                    ).map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setPreferredFormat(fmt.id)}
                        className={`py-2 px-1.5 rounded-xl text-xs font-medium border transition ${
                          preferredFormat === fmt.id
                            ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                  {preferredFormat === 'mp4' && !mp4Supported && (
                    <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-1">
                      This browser records in WebM as fallback.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Primary Start Action */}
          <div className="pt-2 flex flex-col items-center gap-3">
            <button
              type="button"
              disabled={!supportCheck.supported || status === 'starting'}
              onClick={handleStartRecording}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold shadow-md shadow-rose-500/20 transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Video className="w-4 h-4" />
              <span>{status === 'starting' ? 'Waiting for screen selection...' : 'Start Screen Recording'}</span>
            </button>

            <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center max-w-md">
              To capture system sound: enable <strong>&ldquo;Share tab audio&rdquo;</strong> when picking a Chrome/Edge Tab, or <strong>&ldquo;Also share system audio&rdquo;</strong> on Windows. (On macOS, browsers only expose Tab audio directly unless routing via a virtual audio device like BlackHole.)
            </p>
          </div>
        </div>
      )}

      {/* 2. Live Recording / Paused HUD */}
      {(status === 'recording' || status === 'paused') && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3 flex-wrap">
              {status === 'recording' ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-xs font-bold border border-rose-200 dark:border-rose-900">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                  <span>REC</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 text-xs font-bold border border-amber-200 dark:border-amber-900">
                  <Pause className="w-3 h-3" />
                  <span>PAUSED</span>
                </span>
              )}

              <span className="font-mono text-base font-bold text-slate-900 dark:text-slate-100">
                {formatRecordingDuration(elapsedSeconds)}
              </span>

              {audioSummary && (
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full ${
                    audioSummary.hasSystem || audioSummary.hasMic
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-900/50'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {audioSummary.hasSystem || audioSummary.hasMic ? (
                    <Volume2 className="w-3 h-3" />
                  ) : (
                    <VolumeX className="w-3 h-3" />
                  )}
                  <span>{audioSummary.label}</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
              {capturedResolution && (
                <span>
                  {capturedResolution.width}×{capturedResolution.height}
                </span>
              )}
              <span>•</span>
              <span>{activeMime.label}</span>
              <span>•</span>
              <span>~{formatFileSize(recordedBytes)}</span>
            </div>
          </div>

          {/* Live Video Preview (Muted to prevent echo) */}
          <div className="relative bg-slate-950 rounded-2xl overflow-hidden aspect-video flex items-center justify-center border border-slate-800">
            <video
              ref={liveVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-contain"
            />
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handlePauseResume}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold transition"
            >
              {status === 'recording' ? (
                <>
                  <Pause className="w-4 h-4 text-amber-500" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 text-emerald-500" />
                  <span>Resume</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs sm:text-sm font-semibold shadow-sm transition"
            >
              <Square className="w-4 h-4 fill-current text-rose-500" />
              <span>Stop & Finish</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. Post-Recording Playback & Download */}
      {status === 'ready' && recordedUrl && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span>Recording Ready to Download</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
              <span>{formatRecordingDuration(elapsedSeconds)}</span>
              <span>•</span>
              <span>{formatFileSize(finalBlobSize)}</span>
              <span>•</span>
              <span className="uppercase">{activeMime.extension}</span>
              {capturedResolution && (
                <>
                  <span>•</span>
                  <span>
                    {capturedResolution.width}×{capturedResolution.height}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="bg-slate-950 rounded-2xl overflow-hidden aspect-video border border-slate-800">
            <video
              src={recordedUrl}
              controls
              playsInline
              className="w-full h-full object-contain"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs sm:text-sm font-medium transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Record New Video</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs sm:text-sm font-semibold shadow-sm transition"
            >
              <Download className="w-4 h-4" />
              <span>Download .{activeMime.extension.toUpperCase()}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
