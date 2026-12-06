'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  RotateCcw,
  Repeat,
  Volume2,
  VolumeX,
  Trophy,
  Clock,
  Hash,
  Code2,
  Quote,
  FileEdit,
  AlertTriangle,
  Copy,
  Check,
  Sparkles,
  Keyboard,
  Target,
  Zap,
  Activity,
} from 'lucide-react';
import {
  TypingConfig,
  TypingMode,
  TypingTextCategory,
  TypingResult,
  KeystrokeStats,
  TimelinePoint,
  generateTypingWords,
  calculateCharacterBreakdown,
  calculateWpmMetrics,
  calculateAccuracy,
  calculateConsistency,
  extractWeakestKeys,
  getSpeedTierLabel,
  getModeKey,
} from '@/lib/tools/typing-test';

const INITIAL_CONFIG: TypingConfig = {
  mode: 'time',
  timeLimitSec: 30,
  wordCountLimit: 25,
  category: 'common',
  includePunctuation: false,
  includeNumbers: false,
  customText:
    'Paste or write any custom paragraph here to test your typing speed and accuracy on real study or work material.',
};

const HISTORY_STORAGE_KEY = 'iodye-typing-history-v1';

interface StoredRecords {
  bestByMode: Record<string, number>;
  recent: TypingResult[];
}

function emptyStats(): KeystrokeStats {
  return {
    correctKeystrokes: 0,
    totalKeystrokes: 0,
    perCharHits: {},
    perCharErrors: {},
  };
}

export function TypingTest() {
  const [config, setConfig] = useState<TypingConfig>(INITIAL_CONFIG);
  const [targetWords, setTargetWords] = useState<string[]>(() => generateTypingWords(INITIAL_CONFIG));
  const [typedWords, setTypedWords] = useState<string[]>([]);
  const [activeWordIndex, setActiveWordIndex] = useState(0);
  const [activeInput, setActiveInput] = useState('');

  const [status, setStatus] = useState<'idle' | 'running' | 'finished'>('idle');
  const [liveSeconds, setLiveSeconds] = useState(0);
  const [liveWpm, setLiveWpm] = useState(0);
  const [liveAccuracy, setLiveAccuracy] = useState(100);
  const [result, setResult] = useState<TypingResult | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  // Ergonomic UI toggles
  const [isFocused, setIsFocused] = useState(true);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customDraft, setCustomDraft] = useState(INITIAL_CONFIG.customText);
  const [copiedResult, setCopiedResult] = useState(false);
  const [records, setRecords] = useState<StoredRecords>({ bestByMode: {}, recent: [] });

  // Mutable live refs for accurate 100ms ticker without stale closures
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wordsBoxRef = useRef<HTMLDivElement | null>(null);
  const wordSpanRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const [scrollOffsetPx, setScrollOffsetPx] = useState(0);

  const startTimeRef = useRef<number | null>(null);
  const hasFinishedRef = useRef(false);
  const statsRef = useRef<KeystrokeStats>(emptyStats());
  const timelineRef = useRef<TimelinePoint[]>([]);
  const lastSampledSecRef = useRef(0);
  const secondErrorCountRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Sync refs to latest typing state for timer tick
  const stateRef = useRef({
    config,
    targetWords,
    typedWords,
    activeWordIndex,
    activeInput,
    status,
  });
  stateRef.current = {
    config,
    targetWords,
    typedWords,
    activeWordIndex,
    activeInput,
    status,
  };

  // Load saved records safely post-mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredRecords;
        if (parsed && typeof parsed.bestByMode === 'object' && Array.isArray(parsed.recent)) {
          setRecords(parsed);
        }
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, []);

  /* -------------------------------------------------------------------------- */
  /*                         Optional Mechanical Key Audio                      */
  /* -------------------------------------------------------------------------- */

  const playKeySound = useCallback(
    (isError: boolean) => {
      if (!soundEnabled) return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = isError ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(isError ? 170 : 520 + Math.random() * 70, ctx.currentTime);
        gain.gain.setValueAtTime(isError ? 0.05 : 0.035, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (isError ? 0.06 : 0.028));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + (isError ? 0.065 : 0.03));
      } catch {
        // Safe fallback if browser blocks WebAudio
      }
    },
    [soundEnabled]
  );

  /* -------------------------------------------------------------------------- */
  /*                          Reset & Finish Transitions                        */
  /* -------------------------------------------------------------------------- */

  const resetSession = useCallback(
    (nextConfig: TypingConfig = stateRef.current.config, reuseWords = false) => {
      const words = reuseWords ? stateRef.current.targetWords : generateTypingWords(nextConfig);
      setTargetWords(words);
      setTypedWords([]);
      setActiveWordIndex(0);
      setActiveInput('');
      setStatus('idle');
      setLiveSeconds(0);
      setLiveWpm(0);
      setLiveAccuracy(100);
      setResult(null);
      setIsNewBest(false);
      setScrollOffsetPx(0);

      startTimeRef.current = null;
      hasFinishedRef.current = false;
      statsRef.current = emptyStats();
      timelineRef.current = [];
      lastSampledSecRef.current = 0;
      secondErrorCountRef.current = 0;

      setTimeout(() => {
        inputRef.current?.focus();
        setIsFocused(true);
      }, 20);
    },
    []
  );

  const finishSession = useCallback(
    (finalTypedWords?: string[], finalWordIndex?: number, finalInput?: string) => {
      if (hasFinishedRef.current) return;
      hasFinishedRef.current = true;

      const cur = stateRef.current;
      const now = performance.now();
      const rawElapsed = startTimeRef.current ? (now - startTimeRef.current) / 1000 : 1;
      const elapsedSeconds =
        cur.config.mode === 'time'
          ? Math.min(cur.config.timeLimitSec, Math.max(1, Math.round(rawElapsed)))
          : Math.max(1, Math.round(rawElapsed * 10) / 10);

      const usedTyped = finalTypedWords ?? cur.typedWords;
      const usedIdx = finalWordIndex ?? cur.activeWordIndex;
      const usedInput = finalInput ?? cur.activeInput;

      const breakdown = calculateCharacterBreakdown(
        cur.targetWords,
        usedTyped,
        usedIdx,
        usedInput,
        true
      );
      const { wpm, rawWpm } = calculateWpmMetrics(breakdown, elapsedSeconds);
      const accuracy = calculateAccuracy(statsRef.current);

      const finalTimeline = [...timelineRef.current];
      const lastSec = Math.max(1, Math.round(elapsedSeconds));
      if (
        finalTimeline.length === 0 ||
        finalTimeline[finalTimeline.length - 1].second < lastSec
      ) {
        finalTimeline.push({
          second: lastSec,
          wpm,
          rawWpm,
          errors: secondErrorCountRef.current,
        });
      }

      const consistency = calculateConsistency(finalTimeline);
      const weakestKeys = extractWeakestKeys(statsRef.current, 6);
      const modeKey = getModeKey(cur.config);

      const finalResult: TypingResult = {
        wpm,
        rawWpm,
        accuracy,
        consistency,
        elapsedSeconds,
        breakdown,
        weakestKeys,
        timeline: finalTimeline,
        tierLabel: getSpeedTierLabel(wpm),
        timestamp: Date.now(),
        modeKey,
      };

      setStatus('finished');
      setResult(finalResult);

      // Persist local personal best + history
      setRecords((prev) => {
        const prevBest = prev.bestByMode[modeKey] ?? 0;
        const beatBest = wpm > 0 && wpm > prevBest;
        setIsNewBest(beatBest);

        const nextRecords: StoredRecords = {
          bestByMode: {
            ...prev.bestByMode,
            [modeKey]: beatBest ? wpm : prevBest,
          },
          recent: [finalResult, ...prev.recent].slice(0, 10),
        };
        try {
          localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(nextRecords));
        } catch {
          // Ignore storage quota issues
        }
        return nextRecords;
      });
    },
    []
  );

  /* -------------------------------------------------------------------------- */
  /*                        100ms Precision Timer & Sampler                     */
  /* -------------------------------------------------------------------------- */

  useEffect(() => {
    if (status !== 'running') return;

    const timer = setInterval(() => {
      if (!startTimeRef.current || hasFinishedRef.current) return;
      const cur = stateRef.current;
      const elapsedSec = (performance.now() - startTimeRef.current) / 1000;
      const intSec = Math.floor(elapsedSec);
      setLiveSeconds(intSec);

      const breakdown = calculateCharacterBreakdown(
        cur.targetWords,
        cur.typedWords,
        cur.activeWordIndex,
        cur.activeInput,
        true
      );
      const { wpm, rawWpm } = calculateWpmMetrics(breakdown, Math.max(0.5, elapsedSec));
      setLiveWpm(wpm);
      setLiveAccuracy(calculateAccuracy(statsRef.current));

      if (intSec > lastSampledSecRef.current && intSec >= 1) {
        lastSampledSecRef.current = intSec;
        timelineRef.current.push({
          second: intSec,
          wpm,
          rawWpm,
          errors: secondErrorCountRef.current,
        });
        secondErrorCountRef.current = 0;
      }

      if (cur.config.mode === 'time' && elapsedSec >= cur.config.timeLimitSec) {
        finishSession();
      }
    }, 100);

    return () => clearInterval(timer);
  }, [finishSession, status]);

  /* -------------------------------------------------------------------------- */
  /*                        Smooth Line-Window Auto-Scroll                      */
  /* -------------------------------------------------------------------------- */

  useEffect(() => {
    const activeEl = wordSpanRefs.current[activeWordIndex];
    if (!activeEl) return;
    // Keep current word on line 1 or line 2 comfortably
    const top = activeEl.offsetTop;
    if (top > 56) {
      setScrollOffsetPx(top - 48);
    } else {
      setScrollOffsetPx(0);
    }
  }, [activeWordIndex, targetWords]);

  /* -------------------------------------------------------------------------- */
  /*                           Input & Keystroke Handler                        */
  /* -------------------------------------------------------------------------- */

  const startTimerIfNeeded = useCallback(() => {
    if (status === 'idle') {
      startTimeRef.current = performance.now();
      setStatus('running');
    }
  }, [status]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (status === 'finished') return;
    const rawVal = e.target.value;

    // Handle Space / Word Submission cleanly
    if (rawVal.endsWith(' ')) {
      const submitted = rawVal.slice(0, -1);
      if (submitted.length === 0) return; // ignore leading double spaces

      startTimerIfNeeded();
      const targetWord = targetWords[activeWordIndex] ?? '';
      const spaceOk = submitted === targetWord;
      statsRef.current.totalKeystrokes += 1;
      if (spaceOk) {
        statsRef.current.correctKeystrokes += 1;
        statsRef.current.perCharHits[' '] = (statsRef.current.perCharHits[' '] || 0) + 1;
      } else {
        statsRef.current.perCharErrors[' '] = (statsRef.current.perCharErrors[' '] || 0) + 1;
        secondErrorCountRef.current += 1;
      }
      playKeySound(!spaceOk);

      const nextTyped = [...typedWords];
      nextTyped[activeWordIndex] = submitted;
      const nextIdx = activeWordIndex + 1;

      setTypedWords(nextTyped);
      setActiveWordIndex(nextIdx);
      setActiveInput('');

      // Extend timed word buffer seamlessly if typist approaches end
      if (config.mode === 'time' && nextIdx >= targetWords.length - 18 && config.category === 'common') {
        setTargetWords((prev) => [...prev, ...generateTypingWords(config).slice(0, 50)]);
      }

      if (nextIdx >= targetWords.length) {
        finishSession(nextTyped, nextIdx - 1, submitted);
      }
      return;
    }

    // Track single newly typed character for accuracy & weak-key heatmaps
    if (rawVal.length > activeInput.length) {
      startTimerIfNeeded();
      const addedPart = rawVal.slice(activeInput.length);
      const targetWord = targetWords[activeWordIndex] ?? '';

      for (let k = 0; k < addedPart.length; k++) {
        const charIdx = activeInput.length + k;
        const expected = targetWord[charIdx];
        const typedChar = addedPart[k];
        statsRef.current.totalKeystrokes += 1;

        if (expected !== undefined && typedChar === expected) {
          statsRef.current.correctKeystrokes += 1;
          statsRef.current.perCharHits[expected] =
            (statsRef.current.perCharHits[expected] || 0) + 1;
          playKeySound(false);
        } else {
          const trackKey = expected ?? typedChar;
          statsRef.current.perCharErrors[trackKey] =
            (statsRef.current.perCharErrors[trackKey] || 0) + 1;
          secondErrorCountRef.current += 1;
          playKeySound(true);
        }
      }
    }

    // Cap absurd extra character spam per word to keep UI crisp
    const targetLen = (targetWords[activeWordIndex] ?? '').length;
    const boundedVal = rawVal.slice(0, targetLen + 10);
    setActiveInput(boundedVal);

    // Auto-finish immediately when the final character of the final word matches cleanly!
    if (
      activeWordIndex === targetWords.length - 1 &&
      boundedVal === targetWords[activeWordIndex]
    ) {
      const nextTyped = [...typedWords];
      nextTyped[activeWordIndex] = boundedVal;
      finishSession(nextTyped, activeWordIndex, boundedVal);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    setCapsLockOn(e.getModifierState('CapsLock'));

    if (e.key === 'Escape') {
      e.preventDefault();
      resetSession(config, false);
      return;
    }

    // Allow Backspace into previous word if current input is empty and previous word had an error
    if (
      e.key === 'Backspace' &&
      activeInput.length === 0 &&
      activeWordIndex > 0 &&
      status !== 'finished'
    ) {
      const prevIdx = activeWordIndex - 1;
      const prevTyped = typedWords[prevIdx] ?? '';
      const prevTarget = targetWords[prevIdx] ?? '';
      if (prevTyped !== prevTarget) {
        e.preventDefault();
        setActiveWordIndex(prevIdx);
        setActiveInput(prevTyped);
      }
    }
  };

  /* -------------------------------------------------------------------------- */
  /*                             Config Switch Helpers                          */
  /* -------------------------------------------------------------------------- */

  const updateConfig = (patch: Partial<TypingConfig>) => {
    const next = { ...config, ...patch };
    setConfig(next);
    resetSession(next, false);
  };

  const applyCustomText = () => {
    const cleaned = customDraft.trim();
    if (!cleaned) return;
    const next: TypingConfig = {
      ...config,
      category: 'custom',
      mode: 'words',
      wordCountLimit: Math.max(10, Math.min(100, cleaned.split(/\s+/).length)) as 10 | 25 | 50 | 100,
      customText: cleaned,
    };
    setConfig(next);
    setShowCustomModal(false);
    resetSession(next, false);
  };

  const handleCopySummary = async () => {
    if (!result) return;
    const summary = `iodye Typing Speed Test — ${result.wpm} WPM | ${result.accuracy}% Accuracy | ${result.consistency}% Consistency (${result.tierLabel}) — https://iodye.com/tools/typing-test/`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedResult(true);
      setTimeout(() => setCopiedResult(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const remainingTime = Math.max(0, config.timeLimitSec - liveSeconds);
  const currentBest = records.bestByMode[getModeKey(config)] ?? 0;

  return (
    <div className="w-full space-y-6">
      {/* Top Mode & Content Config Pill Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3 sm:px-5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        {/* Category Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(
            [
              { id: 'common', label: 'Words', icon: Keyboard },
              { id: 'quotes', label: 'Quotes', icon: Quote },
              { id: 'code', label: 'Code', icon: Code2 },
              { id: 'custom', label: 'Custom', icon: FileEdit },
            ] as Array<{ id: TypingTextCategory; label: string; icon: React.ComponentType<{ className?: string }> }>
          ).map((cat) => {
            const Icon = cat.icon;
            const active = config.category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  if (cat.id === 'custom') {
                    setCustomDraft(config.customText);
                    setShowCustomModal(true);
                  } else {
                    updateConfig({ category: cat.id });
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-medium transition cursor-pointer ${
                  active
                    ? 'bg-brand-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Punctuation & Numbers toggles when in Common Words mode */}
        {config.category === 'common' && (
          <div className="flex items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => updateConfig({ includePunctuation: !config.includePunctuation })}
              className={`px-2.5 py-1.5 rounded-lg border font-medium transition cursor-pointer ${
                config.includePunctuation
                  ? 'bg-brand-50 dark:bg-brand-950/60 border-brand-300 dark:border-brand-700 text-brand-700 dark:text-brand-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              @ Punctuation
            </button>
            <button
              type="button"
              onClick={() => updateConfig({ includeNumbers: !config.includeNumbers })}
              className={`px-2.5 py-1.5 rounded-lg border font-medium transition cursor-pointer ${
                config.includeNumbers
                  ? 'bg-brand-50 dark:bg-brand-950/60 border-brand-300 dark:border-brand-700 text-brand-700 dark:text-brand-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              # Numbers
            </button>
          </div>
        )}

        {/* Time vs Word Count Selector + Sound Toggle */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center rounded-xl bg-slate-100 dark:bg-slate-800/80 p-0.5">
            {(
              [
                { id: 'time', label: 'Time', icon: Clock },
                { id: 'words', label: 'Words', icon: Hash },
              ] as Array<{ id: TypingMode; label: string; icon: React.ComponentType<{ className?: string }> }>
            ).map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateConfig({ mode: m.id })}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
                    config.mode === m.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1">
            {config.mode === 'time'
              ? ([15, 30, 60, 120] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => updateConfig({ timeLimitSec: sec })}
                    className={`px-2 py-1 rounded-lg font-mono text-[11px] font-semibold transition cursor-pointer ${
                      config.timeLimitSec === sec
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                        : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {sec}s
                  </button>
                ))
              : ([10, 25, 50, 100] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => updateConfig({ wordCountLimit: cnt })}
                    className={`px-2 py-1 rounded-lg font-mono text-[11px] font-semibold transition cursor-pointer ${
                      config.wordCountLimit === cnt
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                        : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className={`p-1.5 rounded-lg border transition cursor-pointer ${
              soundEnabled
                ? 'bg-brand-50 dark:bg-brand-950/60 border-brand-300 dark:border-brand-700 text-brand-600 dark:text-brand-400'
                : 'border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
            title={soundEnabled ? 'Mute keystroke sound' : 'Enable subtle keystroke clicks'}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Active Typing Arena OR Results View */}
      {status !== 'finished' ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-5 sm:p-8 shadow-sm space-y-6">
          {/* Live Telemetry HUD */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-6">
              <div>
                <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                  {config.mode === 'time' ? 'Time Left' : 'Progress'}
                </div>
                <div className="text-2xl sm:text-3xl font-mono font-bold text-brand-600 dark:text-brand-400 tabular-nums">
                  {config.mode === 'time'
                    ? `${remainingTime}s`
                    : `${activeWordIndex}/${targetWords.length}`}
                </div>
              </div>

              <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />

              <div>
                <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                  Live WPM
                </div>
                <div className="text-2xl sm:text-3xl font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {status === 'idle' ? '—' : liveWpm}
                </div>
              </div>

              <div>
                <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                  Accuracy
                </div>
                <div className="text-2xl sm:text-3xl font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {status === 'idle' ? '100%' : `${liveAccuracy}%`}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {capsLockOn && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Caps Lock ON</span>
                </span>
              )}

              {currentBest > 0 && (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <Trophy className="w-3.5 h-3.5 text-amber-500" />
                  <span>Best: {currentBest} WPM</span>
                </span>
              )}

              <button
                type="button"
                onClick={() => resetSession(config, false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition cursor-pointer"
                title="New test (Esc)"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restart</span>
              </button>
            </div>
          </div>

          {/* Interactive Focusable Words Canvas */}
          <div
            onClick={() => inputRef.current?.focus()}
            className={`relative rounded-xl p-4 sm:p-5 bg-slate-50/70 dark:bg-[#0B0F17] border transition cursor-text select-none ${
              isFocused
                ? 'border-brand-400/70 dark:border-brand-700/70 ring-2 ring-brand-500/10'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <input
              ref={inputRef}
              type="text"
              value={activeInput}
              onChange={handleInputChange}
              onKeyDown={handleInputKeyDown}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              autoFocus
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              aria-label="Typing speed test input"
              className="opacity-0 absolute inset-0 w-full h-full cursor-text z-10"
            />

            {/* Smooth 3-line Window */}
            <div
              ref={wordsBoxRef}
              className={`relative h-[144px] sm:h-[168px] overflow-hidden font-mono text-xl sm:text-2xl leading-[48px] sm:leading-[56px] transition-opacity ${
                !isFocused && status === 'running' ? 'opacity-40 blur-[1.5px]' : 'opacity-100'
              }`}
            >
              <div
                className="flex flex-wrap gap-x-3.5 transition-transform duration-150 ease-out"
                style={{ transform: `translateY(-${scrollOffsetPx}px)` }}
              >
                {targetWords.map((word, wIdx) => {
                  const isCurrent = wIdx === activeWordIndex;
                  const isPast = wIdx < activeWordIndex;
                  const typed = isCurrent ? activeInput : isPast ? typedWords[wIdx] ?? '' : '';
                  const extraChars = typed.length > word.length ? typed.slice(word.length) : '';
                  const wordHasMistake = isPast && typed !== word;

                  return (
                    <span
                      key={`${wIdx}-${word}`}
                      ref={(el) => {
                        wordSpanRefs.current[wIdx] = el;
                      }}
                      className={`inline-flex items-center relative ${
                        wordHasMistake ? 'underline decoration-rose-500/60 decoration-2 underline-offset-4' : ''
                      }`}
                    >
                      {word.split('').map((expectedChar, cIdx) => {
                        const typedChar = typed[cIdx];
                        let charClass = 'text-slate-400 dark:text-slate-500';
                        if (typedChar !== undefined) {
                          charClass =
                            typedChar === expectedChar
                              ? 'text-slate-900 dark:text-slate-100'
                              : 'text-rose-600 dark:text-rose-400 bg-rose-500/10 rounded-[2px]';
                        }

                        const showCaretBefore = isCurrent && cIdx === typed.length;

                        return (
                          <span key={cIdx} className={`relative ${charClass}`}>
                            {showCaretBefore && isFocused && (
                              <span className="absolute -left-[1.5px] top-2 bottom-2 w-[2.5px] rounded-full bg-brand-500 animate-pulse" />
                            )}
                            {expectedChar}
                          </span>
                        );
                      })}

                      {/* Extra overtyped letters */}
                      {extraChars.split('').map((extra, exIdx) => (
                        <span
                          key={`ex-${exIdx}`}
                          className="text-rose-700 dark:text-rose-300 bg-rose-500/20 rounded-[2px]"
                        >
                          {extra}
                        </span>
                      ))}

                      {/* Trailing caret after end of current word */}
                      {isCurrent && typed.length >= word.length && isFocused && (
                        <span className="inline-block w-[2.5px] h-7 ml-0.5 rounded-full bg-brand-500 animate-pulse" />
                      )}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Blur Unfocused Reminder Overlay */}
            {!isFocused && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                <span className="px-4 py-2 rounded-xl bg-slate-900/90 dark:bg-slate-800/95 text-white text-xs font-semibold shadow-lg">
                  Click here or tap to resume typing
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 dark:text-slate-500">
            <span>
              {status === 'idle'
                ? 'Timer begins automatically on your very first keystroke.'
                : 'Press Space after each word • Backspace fixes typos'}
            </span>
            <span>
              Press <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">Esc</kbd> to restart
            </span>
          </div>
        </div>
      ) : (
        /* Detailed Post-Test Analytics Results View */
        result && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-brand-500/10 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                      Test Complete — {result.tierLabel}
                    </h2>
                    {isNewBest && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-300/70 dark:border-amber-700/70">
                        <Trophy className="w-3 h-3" />
                        <span>New Personal Best!</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Mode: {result.modeKey} • Completed in {result.elapsedSeconds}s
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-brand-500 transition cursor-pointer"
                >
                  {copiedResult ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedResult ? 'Copied Score!' : 'Share Score'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => resetSession(config, true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span>Retry Same Text</span>
                </button>

                <button
                  type="button"
                  onClick={() => resetSession(config, false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Next Test</span>
                </button>
              </div>
            </div>

            {/* Hero Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="rounded-xl p-4 bg-brand-50/70 dark:bg-brand-950/40 border border-brand-200/70 dark:border-brand-800/60">
                <div className="flex items-center gap-1.5 text-xs font-medium text-brand-700 dark:text-brand-300">
                  <Zap className="w-3.5 h-3.5" />
                  <span>Net Speed</span>
                </div>
                <div className="text-3xl sm:text-4xl font-mono font-extrabold text-brand-600 dark:text-brand-400 mt-1">
                  {result.wpm} <span className="text-sm font-semibold">WPM</span>
                </div>
              </div>

              <div className="rounded-xl p-4 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60">
                <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  <Target className="w-3.5 h-3.5" />
                  <span>Accuracy</span>
                </div>
                <div className="text-3xl sm:text-4xl font-mono font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                  {result.accuracy}%
                </div>
              </div>

              <div className="rounded-xl p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Raw Speed
                </div>
                <div className="text-2xl sm:text-3xl font-mono font-bold text-slate-900 dark:text-slate-100 mt-1">
                  {result.rawWpm} <span className="text-xs font-normal">WPM</span>
                </div>
              </div>

              <div className="rounded-xl p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Activity className="w-3.5 h-3.5" />
                  <span>Consistency</span>
                </div>
                <div className="text-2xl sm:text-3xl font-mono font-bold text-slate-900 dark:text-slate-100 mt-1">
                  {result.consistency}%
                </div>
              </div>
            </div>

            {/* SVG Performance Timeline Chart */}
            {result.timeline.length >= 2 && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/60 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Speed Over Time (Net WPM vs Raw WPM)
                  </span>
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-brand-500" />
                      Net WPM
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                      Raw WPM
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-rose-500" />
                      Errors
                    </span>
                  </div>
                </div>
                <WpmTimelineChart timeline={result.timeline} />
              </div>
            )}

            {/* Character Breakdown & Weakest Keys */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <div className="font-semibold text-slate-700 dark:text-slate-200">
                  Character Breakdown
                </div>
                <div className="flex flex-wrap gap-3 font-mono">
                  <span className="text-emerald-600 dark:text-emerald-400">
                    Correct: {result.breakdown.correctChars}
                  </span>
                  <span className="text-rose-600 dark:text-rose-400">
                    Incorrect: {result.breakdown.incorrectChars}
                  </span>
                  <span className="text-amber-600 dark:text-amber-400">
                    Extra: {result.breakdown.extraChars}
                  </span>
                  <span className="text-slate-500">
                    Missed: {result.breakdown.missedChars}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <div className="font-semibold text-slate-700 dark:text-slate-200">
                  Keys Needing Practice
                </div>
                {result.weakestKeys.length === 0 ? (
                  <p className="text-emerald-600 dark:text-emerald-400">
                    Zero key errors this run — pinpoint accuracy!
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {result.weakestKeys.map((wk) => (
                      <span
                        key={wk.key}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 font-mono"
                      >
                        <strong>{wk.key}</strong>
                        <span className="opacity-75">
                          ({wk.errors} err • {wk.accuracy}%)
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      )}

      {/* Local Recent Run History */}
      {records.recent.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Recent Local Runs (Stored Only On Your Device)
            </h3>
            <button
              type="button"
              onClick={() => {
                const cleared = { bestByMode: {}, recent: [] };
                setRecords(cleared);
                try {
                  localStorage.removeItem(HISTORY_STORAGE_KEY);
                } catch {
                  // Ignore
                }
              }}
              className="text-[11px] text-slate-400 hover:text-rose-500 cursor-pointer"
            >
              Clear History
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {records.recent.slice(0, 6).map((run, idx) => (
              <div
                key={`${run.timestamp}-${idx}`}
                className="px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs flex items-center gap-3"
              >
                <span className="font-mono font-bold text-brand-600 dark:text-brand-400">
                  {run.wpm} WPM
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  {run.accuracy}% acc
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {run.modeKey}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Custom Text Modal */}
      {showCustomModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowCustomModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Practice With Custom Text
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Paste any paragraph, essay, or notes below to test your speed on real content.
            </p>
            <textarea
              rows={5}
              value={customDraft}
              onChange={(e) => setCustomDraft(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              placeholder="Paste your text here..."
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyCustomText}
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold cursor-pointer"
              >
                Start Custom Test
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function WpmTimelineChart({ timeline }: { timeline: TimelinePoint[] }) {
  const width = 680;
  const height = 170;
  const padX = 36;
  const padY = 18;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const maxVal = Math.max(
    40,
    ...timeline.map((p) => Math.max(p.wpm, p.rawWpm))
  );
  const yCeiling = Math.ceil(maxVal / 20) * 20;

  const xFor = (i: number) =>
    padX + (timeline.length === 1 ? plotW / 2 : (i / (timeline.length - 1)) * plotW);
  const yFor = (val: number) => padY + plotH - (val / yCeiling) * plotH;

  const rawPoints = timeline.map((p, i) => `${xFor(i).toFixed(1)},${yFor(p.rawWpm).toFixed(1)}`).join(' ');
  const netPoints = timeline.map((p, i) => `${xFor(i).toFixed(1)},${yFor(p.wpm).toFixed(1)}`).join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-36 sm:h-44 overflow-visible"
      role="img"
      aria-label="Typing speed timeline chart"
    >
      {[0, 0.5, 1].map((ratio) => {
        const val = Math.round(yCeiling * ratio);
        const y = yFor(val);
        return (
          <g key={ratio}>
            <line
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="currentColor"
              className="text-slate-200 dark:text-slate-800"
              strokeDasharray="4 4"
            />
            <text
              x={padX - 8}
              y={y + 4}
              textAnchor="end"
              className="fill-slate-400 text-[10px] font-mono"
            >
              {val}
            </text>
          </g>
        );
      })}

      {/* Raw WPM Dashed Line */}
      <polyline
        fill="none"
        stroke="#94A3B8"
        strokeWidth="2"
        strokeDasharray="4 3"
        points={rawPoints}
      />

      {/* Net WPM Solid Line */}
      <polyline
        fill="none"
        stroke="#0EA5E9"
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={netPoints}
      />

      {/* Error dots */}
      {timeline.map((p, i) =>
        p.errors > 0 ? (
          <circle
            key={`err-${p.second}`}
            cx={xFor(i)}
            cy={yFor(p.wpm)}
            r="4"
            className="fill-rose-500 stroke-white dark:stroke-slate-950"
            strokeWidth="1.5"
          />
        ) : null
      )}
    </svg>
  );
}
