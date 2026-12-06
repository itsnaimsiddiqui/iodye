export type TypingMode = 'time' | 'words';
export type TypingTextCategory = 'common' | 'quotes' | 'code' | 'custom';

export interface TypingConfig {
  mode: TypingMode;
  timeLimitSec: 15 | 30 | 60 | 120;
  wordCountLimit: 10 | 25 | 50 | 100;
  category: TypingTextCategory;
  includePunctuation: boolean;
  includeNumbers: boolean;
  customText: string;
}

export interface KeystrokeStats {
  correctKeystrokes: number;
  totalKeystrokes: number;
  perCharHits: Record<string, number>;
  perCharErrors: Record<string, number>;
}

export interface TimelinePoint {
  second: number;
  wpm: number;
  rawWpm: number;
  errors: number;
}

export interface CharacterBreakdown {
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
  totalTypedChars: number;
}

export interface WeakKeySummary {
  key: string;
  errors: number;
  attempts: number;
  accuracy: number;
}

export interface TypingResult {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  elapsedSeconds: number;
  breakdown: CharacterBreakdown;
  weakestKeys: WeakKeySummary[];
  timeline: TimelinePoint[];
  tierLabel: string;
  timestamp: number;
  modeKey: string;
}

export const COMMON_ENGLISH_WORDS: string[] = [
  'the', 'be', 'of', 'and', 'a', 'to', 'in', 'he', 'have', 'it',
  'that', 'for', 'they', 'with', 'as', 'not', 'on', 'she', 'at', 'by',
  'this', 'we', 'you', 'do', 'but', 'from', 'or', 'which', 'one', 'would',
  'all', 'will', 'there', 'say', 'who', 'make', 'when', 'can', 'more', 'if',
  'no', 'man', 'out', 'other', 'so', 'what', 'time', 'up', 'go', 'about',
  'than', 'into', 'could', 'state', 'only', 'new', 'year', 'some', 'take', 'come',
  'these', 'know', 'see', 'use', 'get', 'like', 'then', 'first', 'any', 'work',
  'now', 'may', 'such', 'give', 'over', 'think', 'most', 'even', 'find', 'day',
  'also', 'after', 'way', 'many', 'must', 'look', 'before', 'great', 'back', 'through',
  'long', 'where', 'much', 'should', 'well', 'people', 'down', 'own', 'just', 'because',
  'good', 'each', 'those', 'feel', 'seem', 'how', 'high', 'too', 'place', 'little',
  'world', 'very', 'still', 'nation', 'hand', 'old', 'life', 'tell', 'write', 'become',
  'here', 'show', 'house', 'both', 'between', 'need', 'mean', 'call', 'develop', 'under',
  'last', 'right', 'move', 'thing', 'general', 'school', 'never', 'same', 'another', 'begin',
  'while', 'number', 'part', 'turn', 'real', 'leave', 'might', 'want', 'point', 'form',
  'off', 'child', 'few', 'small', 'since', 'against', 'ask', 'late', 'home', 'interest',
  'large', 'person', 'end', 'open', 'public', 'follow', 'during', 'present', 'without', 'again',
  'hold', 'govern', 'around', 'possible', 'head', 'consider', 'word', 'program', 'problem', 'however',
  'lead', 'system', 'set', 'order', 'eye', 'plan', 'run', 'keep', 'face', 'fact',
  'group', 'play', 'stand', 'increase', 'early', 'course', 'change', 'help', 'line', 'city',
  'build', 'focus', 'speed', 'clean', 'quick', 'light', 'clear', 'smart', 'modern', 'simple',
  'create', 'learn', 'design', 'write', 'track', 'value', 'ready', 'solid', 'power', 'guide',
];

export const CURATED_QUOTES: Array<{ text: string; author: string }> = [
  {
    text: 'Simplicity is prerequisite to reliability. Clean code reads like well-written prose and invites effortless understanding.',
    author: 'Engineering Maxim',
  },
  {
    text: 'Typing speed follows rhythm and precision first. Slow down enough to eliminate careless typos, and acceleration becomes automatic.',
    author: 'Practice Principle',
  },
  {
    text: 'Great products respect the user from the very first millisecond: fast interfaces, honest feedback, and zero unnecessary friction.',
    author: 'Product Craft',
  },
  {
    text: 'Small consistent habits compounded over months outperform occasional bursts of intensity every single time.',
    author: 'Daily Focus',
  },
  {
    text: 'Measure twice, cut once, and automate everything you have to repeat more than three times cleanly.',
    author: 'Software Craftsmanship',
  },
  {
    text: 'Privacy is not an add-on feature you bolt on later; it is an architectural choice made before writing the first line.',
    author: 'Privacy Engineering',
  },
  {
    text: 'Focus is saying no to a hundred good ideas so the one essential workflow feels remarkably effortless.',
    author: 'Design Philosophy',
  },
  {
    text: 'Every bug is an unstated assumption waiting to be turned into an automated test that stays green forever.',
    author: 'Quality Engineering',
  },
];

export const CODE_SNIPPETS: Array<{ label: string; text: string }> = [
  {
    label: 'TypeScript Utility',
    text: 'export function clamp(val: number, min: number, max: number): number { return Math.min(max, Math.max(min, val)); }',
  },
  {
    label: 'Async Fetch Pattern',
    text: 'const res = await fetch("/api/health"); if (!res.ok) throw new Error(`HTTP ${res.status}`); const data = await res.json();',
  },
  {
    label: 'Array Pipeline',
    text: 'const activeUsers = users.filter((u) => u.verified && !u.disabled).map((u) => ({ id: u.id, name: u.name.trim() }));',
  },
  {
    label: 'React State Hook',
    text: 'const [status, setStatus] = useState<"idle" | "loading" | "done">("idle"); useEffect(() => { return () => controller.abort(); }, []);',
  },
  {
    label: 'Python Comprehension',
    text: 'def clean_tokens(items: list[str]) -> list[str]: return [s.strip().lower() for s in items if len(s.strip()) > 2]',
  },
];

const PUNCTUATION_ENDINGS = [',', '.', ';', '!', '?'];

function randomInt(maxExclusive: number): number {
  return Math.floor(Math.random() * maxExclusive);
}

/**
 * Generates an ordered list of words for the requested typing test configuration.
 */
export function generateTypingWords(config: TypingConfig): string[] {
  if (config.category === 'custom') {
    const cleaned = config.customText.trim().split(/\s+/).filter(Boolean);
    if (cleaned.length > 0) return cleaned;
  }

  if (config.category === 'quotes') {
    const firstIdx = randomInt(CURATED_QUOTES.length);
    const secondIdx = (firstIdx + 1 + randomInt(CURATED_QUOTES.length - 1)) % CURATED_QUOTES.length;
    const combined =
      config.mode === 'time' && config.timeLimitSec >= 60
        ? `${CURATED_QUOTES[firstIdx].text} ${CURATED_QUOTES[secondIdx].text}`
        : CURATED_QUOTES[firstIdx].text;
    const tokens = combined.split(/\s+/).filter(Boolean);
    return config.mode === 'words' ? tokens.slice(0, config.wordCountLimit) : tokens;
  }

  if (config.category === 'code') {
    const first = CODE_SNIPPETS[randomInt(CODE_SNIPPETS.length)].text;
    const second = CODE_SNIPPETS[randomInt(CODE_SNIPPETS.length)].text;
    const combined = config.mode === 'time' && config.timeLimitSec >= 60 ? `${first} ${second}` : first;
    return combined.split(/\s+/).filter(Boolean);
  }

  // Common words generator: enough words for high-speed typists in timed mode
  const targetCount =
    config.mode === 'words'
      ? config.wordCountLimit
      : Math.max(90, Math.round(config.timeLimitSec * 2.5));

  const words: string[] = [];
  let prev = '';
  for (let i = 0; i < targetCount; i++) {
    let pick = COMMON_ENGLISH_WORDS[randomInt(COMMON_ENGLISH_WORDS.length)];
    if (pick === prev) {
      pick = COMMON_ENGLISH_WORDS[(COMMON_ENGLISH_WORDS.indexOf(pick) + 7) % COMMON_ENGLISH_WORDS.length];
    }
    prev = pick;

    let word = pick;
    if (config.includeNumbers && i > 0 && i % 9 === 0) {
      word = String(10 + randomInt(989));
    } else if (config.includePunctuation) {
      if (i === 0 || (words[i - 1] && /[.!?]$/.test(words[i - 1]))) {
        word = word.charAt(0).toUpperCase() + word.slice(1);
      }
      if (i > 1 && i % 6 === 0) {
        const mark = PUNCTUATION_ENDINGS[randomInt(PUNCTUATION_ENDINGS.length)];
        word = `${word}${mark}`;
      }
    }
    words.push(word);
  }

  return words;
}

/**
 * Evaluates typed word snapshots against target words into exact character counts.
 */
export function calculateCharacterBreakdown(
  targetWords: string[],
  typedWords: string[],
  activeWordIndex: number,
  activeInput: string,
  includeCompletedSpaces = true
): CharacterBreakdown {
  let correctChars = 0;
  let incorrectChars = 0;
  let extraChars = 0;
  let missedChars = 0;
  let totalTypedChars = 0;

  for (let wIdx = 0; wIdx <= activeWordIndex && wIdx < targetWords.length; wIdx++) {
    const target = targetWords[wIdx];
    const isCompletedWord = wIdx < activeWordIndex;
    const typed = isCompletedWord ? (typedWords[wIdx] ?? '') : activeInput;

    totalTypedChars += typed.length;
    if (isCompletedWord && includeCompletedSpaces) {
      totalTypedChars += 1; // space bar pressed to advance word
    }

    const sharedLen = Math.min(target.length, typed.length);
    for (let i = 0; i < sharedLen; i++) {
      if (typed[i] === target[i]) {
        correctChars += 1;
      } else {
        incorrectChars += 1;
      }
    }

    if (typed.length > target.length) {
      extraChars += typed.length - target.length;
    } else if (isCompletedWord && typed.length < target.length) {
      missedChars += target.length - typed.length;
    }

    // Count space toward correctChars if completed word had no leading omission
    if (isCompletedWord && includeCompletedSpaces && typed.length > 0) {
      correctChars += 1;
    }
  }

  return {
    correctChars,
    incorrectChars,
    extraChars,
    missedChars,
    totalTypedChars,
  };
}

/**
 * Computes standard net WPM and raw WPM cleanly using 5-characters-per-word definition.
 */
export function calculateWpmMetrics(
  breakdown: CharacterBreakdown,
  elapsedSeconds: number
): { wpm: number; rawWpm: number } {
  const safeSeconds = Math.max(0.5, elapsedSeconds);
  const minutes = safeSeconds / 60;
  const wpm = Math.max(0, Math.round(breakdown.correctChars / 5 / minutes));
  const rawWpm = Math.max(0, Math.round(breakdown.totalTypedChars / 5 / minutes));
  return { wpm, rawWpm };
}

/**
 * Calculates keystroke accuracy percentage (0–100).
 */
export function calculateAccuracy(stats: KeystrokeStats): number {
  if (stats.totalKeystrokes === 0) return 100;
  const pct = (stats.correctKeystrokes / stats.totalKeystrokes) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

/**
 * Computes speed consistency percentage from per-second WPM readings.
 */
export function calculateConsistency(timeline: TimelinePoint[]): number {
  if (timeline.length <= 1) return 100;
  const samples = timeline.map((p) => p.rawWpm).filter((v) => v > 0);
  if (samples.length <= 1) return 100;
  const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
  if (mean === 0) return 100;
  const variance =
    samples.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / samples.length;
  const cv = Math.sqrt(variance) / mean;
  return Math.max(0, Math.min(100, Math.round((1 - Math.min(1, cv)) * 100)));
}

/**
 * Extracts weakest characters ranked by error count so users can target specific keys.
 */
export function extractWeakestKeys(stats: KeystrokeStats, limit = 5): WeakKeySummary[] {
  const keys = new Set([
    ...Object.keys(stats.perCharErrors),
    ...Object.keys(stats.perCharHits),
  ]);

  const summaries: WeakKeySummary[] = [];
  for (const key of keys) {
    const errors = stats.perCharErrors[key] || 0;
    const hits = stats.perCharHits[key] || 0;
    const attempts = hits + errors;
    if (errors > 0 && attempts > 0) {
      summaries.push({
        key: key === ' ' ? 'Space' : key,
        errors,
        attempts,
        accuracy: Math.round((hits / attempts) * 100),
      });
    }
  }

  return summaries
    .sort((a, b) => b.errors - a.errors || a.accuracy - b.accuracy)
    .slice(0, limit);
}

export function getSpeedTierLabel(wpm: number): string {
  if (wpm >= 110) return 'Elite Speedster';
  if (wpm >= 85) return 'Pro Typist';
  if (wpm >= 65) return 'Fast & Fluent';
  if (wpm >= 45) return 'Solid Everyday Pace';
  if (wpm >= 25) return 'Steady Learner';
  return 'Warming Up';
}

export function getModeKey(config: TypingConfig): string {
  if (config.category === 'custom') return 'custom';
  const base =
    config.mode === 'time' ? `time-${config.timeLimitSec}s` : `words-${config.wordCountLimit}`;
  return `${base}-${config.category}`;
}
