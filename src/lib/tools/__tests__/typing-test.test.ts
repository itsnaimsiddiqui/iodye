import { describe, it, expect } from 'vitest';
import {
  TypingConfig,
  generateTypingWords,
  calculateCharacterBreakdown,
  calculateWpmMetrics,
  calculateAccuracy,
  calculateConsistency,
  extractWeakestKeys,
  getSpeedTierLabel,
  getModeKey,
} from '../typing-test';

describe('Typing Speed Test Engine', () => {
  it('generates requested word count in words mode and custom words accurately', () => {
    const baseCfg: TypingConfig = {
      mode: 'words',
      timeLimitSec: 30,
      wordCountLimit: 25,
      category: 'common',
      includePunctuation: false,
      includeNumbers: false,
      customText: '',
    };

    const words = generateTypingWords(baseCfg);
    expect(words).toHaveLength(25);

    const customWords = generateTypingWords({
      ...baseCfg,
      category: 'custom',
      customText: 'fast   brown fox\njumps cleanly',
    });
    expect(customWords).toEqual(['fast', 'brown', 'fox', 'jumps', 'cleanly']);
  });

  it('computes accurate character breakdown and standard 5-char WPM / Raw WPM', () => {
    // 5 words x 5 chars = 25 chars + 4 spaces = 29 correct chars in 30s (0.5 min) => ~58 WPM
    const target = ['alpha', 'bravo', 'delta', 'focus', 'clean'];
    const typed = ['alpha', 'bravo', 'dxltz', 'focus']; // active word = 'clean'
    const breakdown = calculateCharacterBreakdown(target, typed, 4, 'clean', true);

    expect(breakdown.correctChars).toBe(27); // 5+1 + 5+1 + 3+1 + 5+1 + 5 = 27
    expect(breakdown.incorrectChars).toBe(2); // x vs e, z vs a
    expect(breakdown.extraChars).toBe(0);
    expect(breakdown.totalTypedChars).toBe(29);

    const { wpm, rawWpm } = calculateWpmMetrics(breakdown, 30);
    expect(wpm).toBe(Math.round(27 / 5 / 0.5)); // 11 WPM
    expect(rawWpm).toBe(Math.round(29 / 5 / 0.5)); // 12 WPM
  });

  it('tracks keystroke accuracy and ranks weakest keys accurately', () => {
    const stats = {
      correctKeystrokes: 90,
      totalKeystrokes: 100,
      perCharHits: { e: 12, p: 4, a: 20 },
      perCharErrors: { e: 4, p: 6 },
    };

    expect(calculateAccuracy(stats)).toBe(90);
    const weakest = extractWeakestKeys(stats, 5);
    expect(weakest[0]).toEqual({ key: 'p', errors: 6, attempts: 10, accuracy: 40 });
    expect(weakest[1]).toEqual({ key: 'e', errors: 4, attempts: 16, accuracy: 75 });
  });

  it('evaluates consistency, speed tier labels, and mode keys cleanly', () => {
    const steady = [
      { second: 1, wpm: 80, rawWpm: 80, errors: 0 },
      { second: 2, wpm: 80, rawWpm: 80, errors: 0 },
      { second: 3, wpm: 80, rawWpm: 80, errors: 0 },
    ];
    expect(calculateConsistency(steady)).toBe(100);

    expect(getSpeedTierLabel(115)).toBe('Elite Speedster');
    expect(getSpeedTierLabel(70)).toBe('Fast & Fluent');
    expect(
      getModeKey({
        mode: 'time',
        timeLimitSec: 30,
        wordCountLimit: 25,
        category: 'code',
        includePunctuation: false,
        includeNumbers: false,
        customText: '',
      })
    ).toBe('time-30s-code');
  });
});
