import { describe, it, expect } from 'vitest';
import { analyzeText } from '../word-counter';

describe('Word Counter Logic', () => {
  it('returns zeroes for empty or whitespace text', () => {
    const stats = analyzeText('');
    expect(stats.words).toBe(0);
    expect(stats.charactersWithSpaces).toBe(0);
    expect(stats.charactersWithoutSpaces).toBe(0);
    expect(stats.sentences).toBe(0);
    expect(stats.paragraphs).toBe(0);
  });

  it('correctly counts words, characters, sentences and paragraphs', () => {
    const sample = `Hello world. This is a second sentence!

And here is a second paragraph.`;
    const stats = analyzeText(sample);

    expect(stats.words).toBe(13);
    expect(stats.paragraphs).toBe(2);
    expect(stats.sentences).toBe(3);
    expect(stats.charactersWithSpaces).toBe(sample.length);
    expect(stats.charactersWithoutSpaces).toBe(sample.replace(/\s/g, '').length);
    expect(stats.readingTimeMinutes).toBeGreaterThan(0);
  });

  it('handles contractions and hyphenated words properly', () => {
    const text = "Don't worry, it's state-of-the-art.";
    const stats = analyzeText(text);
    // Don't, worry, it's, state, of, the, art -> 7 words
    expect(stats.words).toBe(7);
  });

  it('extracts top words excluding stop words', () => {
    const text = 'apple banana apple orange apple banana grape';
    const stats = analyzeText(text);
    expect(stats.topWords[0].word).toBe('apple');
    expect(stats.topWords[0].count).toBe(3);
    expect(stats.topWords[1].word).toBe('banana');
    expect(stats.topWords[1].count).toBe(2);
  });
});
