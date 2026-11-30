export interface WordCountStats {
  words: number;
  charactersWithSpaces: number;
  charactersWithoutSpaces: number;
  sentences: number;
  paragraphs: number;
  readingTimeMinutes: number;
  speakingTimeMinutes: number;
  topWords: Array<{ word: string; count: number; percentage: number }>;
}

const COMMON_STOP_WORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i',
  'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at',
  'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she',
  'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their',
  'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'is', 'are', 'was', 'were'
]);

/**
 * Computes comprehensive text statistics completely client-side
 */
export function analyzeText(text: string): WordCountStats {
  if (!text || text.trim() === '') {
    return {
      words: 0,
      charactersWithSpaces: 0,
      charactersWithoutSpaces: 0,
      sentences: 0,
      paragraphs: 0,
      readingTimeMinutes: 0,
      speakingTimeMinutes: 0,
      topWords: [],
    };
  }

  const charactersWithSpaces = text.length;
  const charactersWithoutSpaces = text.replace(/\s/g, '').length;

  // Words matching: Unicode letters & numbers, preserving internal contractions (e.g., don't, it's)
  const wordMatches = text.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu);
  const wordsArray = wordMatches ? Array.from(wordMatches) : [];
  const words = wordsArray.length;

  // Paragraphs: non-empty chunks separated by one or more newlines
  const paragraphs = text
    .split(/\r?\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0).length;

  // Sentences: split on sentence terminal punctuation (. ! ?)
  // Ignore common abbreviation dots
  const cleanForSentences = text
    .replace(/(?:Dr|Mr|Mrs|Ms|Prof|Sr|Jr|vs|etc|i\.e|e\.g)\./gi, '$1')
    .replace(/\.{2,}/g, '.');

  const sentencesArray = cleanForSentences
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && /[\p{L}\p{N}]/u.test(s));
  const sentences = sentencesArray.length || (words > 0 ? 1 : 0);

  // Reading time (standard 200 words per minute)
  const readingTimeMinutes = Math.max(0.1, Math.round((words / 200) * 10) / 10);

  // Speaking time (standard 130 words per minute)
  const speakingTimeMinutes = Math.max(0.1, Math.round((words / 130) * 10) / 10);

  // Top repeated words analysis
  const frequencyMap = new Map<string, number>();
  for (const rawWord of wordsArray) {
    const cleaned = rawWord.toLowerCase();
    if (cleaned.length > 2 && !COMMON_STOP_WORDS.has(cleaned)) {
      frequencyMap.set(cleaned, (frequencyMap.get(cleaned) || 0) + 1);
    }
  }

  const topWords = Array.from(frequencyMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word, count]) => ({
      word,
      count,
      percentage: words > 0 ? Math.round((count / words) * 100) : 0,
    }));

  return {
    words,
    charactersWithSpaces,
    charactersWithoutSpaces,
    sentences,
    paragraphs,
    readingTimeMinutes: words > 0 ? readingTimeMinutes : 0,
    speakingTimeMinutes: words > 0 ? speakingTimeMinutes : 0,
    topWords,
  };
}
