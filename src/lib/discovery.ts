import { Tool, MatchResult } from '@/types/tool';
import { getAvailableTools } from './registry';

const STOP_WORDS = new Set([
  'a',
  'about',
  'an',
  'and',
  'are',
  'as',
  'at',
  'be',
  'by',
  'can',
  'could',
  'do',
  'does',
  'for',
  'from',
  'get',
  'give',
  'have',
  'help',
  'how',
  'i',
  'in',
  'is',
  'it',
  'like',
  'look',
  'looking',
  'make',
  'me',
  'my',
  'need',
  'of',
  'on',
  'or',
  'our',
  'out',
  'please',
  'some',
  'the',
  'there',
  'this',
  'to',
  'tool',
  'tools',
  'try',
  'use',
  'want',
  'what',
  'where',
  'which',
  'with',
  'would',
  'you',
  'your',
]);

/**
 * Calculates Levenshtein distance between two strings
 */
function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array(n + 1).fill(0)
  );

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }

  return dp[m][n];
}

/**
 * Tokenizes raw text into clean alphanumeric words
 */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}

/**
 * Evaluates relevance score of a tool given a query
 */
export function scoreTool(query: string, tool: Tool): MatchResult {
  const normalizedQuery = query.toLowerCase().trim();
  const tokens = tokenize(normalizedQuery);
  const meaningfulTokens = tokens.filter((t) => !STOP_WORDS.has(t));

  let score = 0;
  const matchedTerms = new Set<string>();
  let primaryReason = '';

  const toolNameLower = tool.name.toLowerCase();

  // 1. Direct tool name match
  if (normalizedQuery.includes(toolNameLower)) {
    score += 80;
    matchedTerms.add(tool.name);
    primaryReason = `Exact match for tool name "${tool.name}"`;
  }

  // 2. Full synonym matching (phrase match)
  for (const synonym of tool.synonyms) {
    const synLower = synonym.toLowerCase();
    if (normalizedQuery.includes(synLower)) {
      score += 60;
      matchedTerms.add(synonym);
      if (!primaryReason) {
        primaryReason = `Matches phrase "${synonym}"`;
      }
    }
  }

  // 3. Keyword matching and Token matching
  for (const token of meaningfulTokens) {
    if (token.length < 2) continue;

    // Direct token match in tool keywords
    for (const keyword of tool.keywords) {
      const kwLower = keyword.toLowerCase();
      if (token === kwLower) {
        score += 25;
        matchedTerms.add(keyword);
      } else if (
        (token.length >= 4 && kwLower.includes(token)) ||
        (kwLower.length >= 4 && token.includes(kwLower))
      ) {
        score += 12;
        matchedTerms.add(keyword);
      } else if (token.length >= 4 && kwLower.length >= 4) {
        // Fuzzy typo matching
        const dist = levenshteinDistance(token, kwLower);
        if (dist === 1) {
          score += 15;
          matchedTerms.add(keyword);
        } else if (dist === 2 && token.length >= 6) {
          score += 8;
          matchedTerms.add(keyword);
        }
      }
    }

    // Check against tool description and tagline
    if (tool.tagline.toLowerCase().includes(token)) {
      score += 5;
    }
  }

  // 4. Intent boost for key actions
  if (tool.id === 'word-counter') {
    if (
      (tokens.includes('count') || tokens.includes('calculate') || tokens.includes('how') || tokens.includes('many')) &&
      (tokens.includes('word') || tokens.includes('words') || tokens.includes('characters') || tokens.includes('letters') || tokens.includes('sentences'))
    ) {
      score += 50;
      matchedTerms.add('count words/characters');
    }
  } else if (tool.id === 'qr-code-generator') {
    if (
      (tokens.includes('qr') || tokens.includes('qrcode') || tokens.includes('barcode')) ||
      ((tokens.includes('generate') || tokens.includes('create') || tokens.includes('make')) &&
        (tokens.includes('code') || tokens.includes('link') || tokens.includes('scan') || tokens.includes('scannable')))
    ) {
      score += 50;
      matchedTerms.add('generate qr code');
    }
  } else if (tool.id === 'image-editor') {
    if (
      tokens.includes('crop') ||
      tokens.includes('rotate') ||
      tokens.includes('resize') ||
      tokens.includes('compress') ||
      tokens.includes('photo') ||
      tokens.includes('picture') ||
      tokens.includes('50kb') ||
      tokens.includes('1mb') ||
      ((tokens.includes('image') || tokens.includes('photo') || tokens.includes('file')) &&
        (tokens.includes('size') || tokens.includes('kb') || tokens.includes('mb') || tokens.includes('edit')))
    ) {
      score += 50;
      matchedTerms.add('crop/rotate/compress image');
    }
  }

  return {
    tool,
    score,
    matchedTerms: Array.from(matchedTerms),
    reason: primaryReason || (matchedTerms.size > 0 ? `Matched: ${Array.from(matchedTerms).slice(0, 3).join(', ')}` : ''),
  };
}

export interface DiscoveryResponse {
  type: 'match' | 'no_match';
  replyText: string;
  matchedTools: Tool[];
  topMatch?: Tool;
  confidence: number;
}

/**
 * Discovers matching tools for a user input text
 */
export function discoverTools(query: string): DiscoveryResponse {
  const trimmed = query.trim();
  if (!trimmed) {
    return {
      type: 'no_match',
      replyText: 'Please describe what you would like to accomplish.',
      matchedTools: [],
      confidence: 0,
    };
  }

  const availableTools = getAvailableTools();
  const scored = availableTools
    .map((tool) => scoreTool(trimmed, tool))
    .sort((a, b) => b.score - a.score);

  const topMatch = scored[0];
  const MINIMUM_CONFIDENCE_SCORE = 20;

  if (topMatch && topMatch.score >= MINIMUM_CONFIDENCE_SCORE) {
    // Top match is confident
    const matchedTools = scored
      .filter((m) => m.score >= MINIMUM_CONFIDENCE_SCORE)
      .map((m) => m.tool);

    let replyText = `I can help with that. Try our **${topMatch.tool.name}**.`;
    if (topMatch.tool.id === 'word-counter') {
      replyText = `I can help with that. Try our **Word Counter** to analyze words, characters, sentences, and reading time in real time.`;
    } else if (topMatch.tool.id === 'qr-code-generator') {
      replyText = `I can help with that. Try our **QR Code Generator** to create high-resolution scannable QR codes with instant download.`;
    } else if (topMatch.tool.id === 'image-editor') {
      replyText = `I can help with that. Try our **Image Editor** to crop, rotate, enhance, and optimize file size to 50KB, 1MB, or custom dimensions directly on your device.`;
    }

    return {
      type: 'match',
      replyText,
      matchedTools,
      topMatch: topMatch.tool,
      confidence: topMatch.score,
    };
  }

  // Fallback: No matching tool found
  return {
    type: 'no_match',
    replyText: `We don't currently have a tool for "${trimmed}". We are constantly adding new tools based on what you need. You can request this tool below, or try one of our current tools:`,
    matchedTools: availableTools,
    confidence: topMatch ? topMatch.score : 0,
  };
}
