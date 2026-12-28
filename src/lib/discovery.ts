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
    const hasFuzzyQr = tokens.some(
      (t) => t.length >= 4 && levenshteinDistance(t, 'qrcode') <= 1
    );
    if (
      tokens.includes('qr') ||
      tokens.includes('qrcode') ||
      tokens.includes('barcode') ||
      hasFuzzyQr ||
      ((tokens.includes('generate') || tokens.includes('create') || tokens.includes('make')) &&
        (tokens.includes('scan') || tokens.includes('scannable')))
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
  } else if (tool.id === 'file-converter') {
    const unsupportedFormats = [
      'mp3',
      'mp4',
      'wav',
      'aac',
      'flac',
      'ogg',
      'mov',
      'avi',
      'mkv',
      'webm',
      'video',
      'audio',
      'music',
      'song',
      'voice',
      'epub',
      'mobi',
      'zip',
      'rar',
      '7z',
      'tar',
      'currency',
      'usd',
      'eur',
      'bdt',
    ];
    const hasUnsupportedFormat = unsupportedFormats.some((u) => tokens.includes(u));
    if (hasUnsupportedFormat) {
      return {
        tool,
        score: 0,
        matchedTerms: [],
        reason: '',
      };
    }

    const supportedDataFormats = [
      'docx',
      'doc',
      'pptx',
      'ppt',
      'powerpoint',
      'xlsx',
      'xls',
      'excel',
      'json',
      'csv',
      'tsv',
      'yaml',
      'yml',
      'xml',
      'markdown',
      'md',
      'html',
      'txt',
      'pdf',
    ];
    const hasDataFormat = supportedDataFormats.some((f) => tokens.includes(f));
    const hasConvertAction =
      tokens.includes('convert') ||
      tokens.includes('converter') ||
      tokens.includes('conversion') ||
      tokens.includes('turn') ||
      tokens.includes('export') ||
      tokens.includes('lossless');

    if (
      hasDataFormat ||
      (hasConvertAction &&
        (tokens.includes('file') ||
          tokens.includes('files') ||
          tokens.includes('data') ||
          tokens.includes('format')))
    ) {
      score += 55;
      matchedTerms.add('lossless file conversion');
    }
  } else if (tool.id === 'screen-recorder') {
    if (
      tokens.includes('screencast') ||
      tokens.includes('screencapture') ||
      ((tokens.includes('screen') || tokens.includes('tab') || tokens.includes('desktop') || tokens.includes('window')) &&
        (tokens.includes('record') || tokens.includes('recorder') || tokens.includes('recording') || tokens.includes('capture'))) ||
      (tokens.includes('record') && tokens.includes('video'))
    ) {
      score += 60;
      matchedTerms.add('record screen & audio');
    }
  } else if (tool.id === 'favicon-generator') {
    if (
      tokens.includes('favicon') ||
      tokens.includes('favicons') ||
      tokens.includes('ico') ||
      tokens.includes('webmanifest') ||
      ((tokens.includes('site') || tokens.includes('website') || tokens.includes('tab') || tokens.includes('app')) &&
        (tokens.includes('icon') || tokens.includes('icons')))
    ) {
      score += 60;
      matchedTerms.add('generate favicon & app icons');
    }
  } else if (tool.id === 'pdf-image-annotator') {
    if (
      tokens.includes('annotate') ||
      tokens.includes('annotation') ||
      tokens.includes('annotator') ||
      tokens.includes('markup') ||
      tokens.includes('callout') ||
      tokens.includes('callouts') ||
      tokens.includes('highlighter') ||
      tokens.includes('redact') ||
      tokens.includes('redaction') ||
      tokens.includes('whiteout') ||
      tokens.includes('signature') ||
      tokens.includes('esign') ||
      ((tokens.includes('edit') ||
        tokens.includes('sign') ||
        tokens.includes('merge') ||
        tokens.includes('split') ||
        tokens.includes('rotate') ||
        tokens.includes('stamp') ||
        tokens.includes('mark') ||
        tokens.includes('draw') ||
        tokens.includes('arrow') ||
        tokens.includes('arrows') ||
        tokens.includes('shape') ||
        tokens.includes('shapes') ||
        tokens.includes('feedback') ||
        tokens.includes('instruction') ||
        tokens.includes('highlight') ||
        tokens.includes('blur') ||
        tokens.includes('overlay')) &&
        (tokens.includes('pdf') ||
          tokens.includes('image') ||
          tokens.includes('picture') ||
          tokens.includes('photo') ||
          tokens.includes('screenshot')))
    ) {
      score += 70;
      matchedTerms.add('edit, sign, merge & annotate PDF/image');
    }
  } else if (tool.id === 'typing-test') {
    if (
      tokens.includes('wpm') ||
      tokens.includes('typing') ||
      tokens.includes('typewriter') ||
      tokens.includes('monkeytype') ||
      ((tokens.includes('type') || tokens.includes('keyboard')) &&
        (tokens.includes('speed') || tokens.includes('test') || tokens.includes('practice') || tokens.includes('fast')))
    ) {
      score += 65;
      matchedTerms.add('typing speed & WPM test');
    }
  } else if (tool.id === 'cv-resume-builder') {
    if (
      tokens.includes('cv') ||
      tokens.includes('resume') ||
      tokens.includes('resumes') ||
      tokens.includes('biodata') ||
      tokens.includes('curriculum') ||
      tokens.includes('matrimonial') ||
      ((tokens.includes('bio') && tokens.includes('data')) ||
        ((tokens.includes('wedding') || tokens.includes('marriage') || tokens.includes('corporate') || tokens.includes('law') || tokens.includes('job')) &&
          (tokens.includes('cv') || tokens.includes('resume') || tokens.includes('biodata') || tokens.includes('profile'))))
    ) {
      score += 70;
      matchedTerms.add('CV, resume & biodata maker');
    }
  }

  return {
    tool,
    score,
    matchedTerms: Array.from(matchedTerms),
    reason: primaryReason || (matchedTerms.size > 0 ? `Matched: ${Array.from(matchedTerms).slice(0, 3).join(', ')}` : ''),
  };
}

export type ConversationIntent =
  | 'greeting'
  | 'smalltalk'
  | 'identity_help'
  | 'gratitude'
  | 'farewell'
  | 'chitchat';

export interface DiscoveryResponse {
  type: 'match' | 'conversation' | 'no_match';
  intent?: ConversationIntent;
  replyText: string;
  matchedTools: Tool[];
  topMatch?: Tool;
  requestedSubject?: string;
  confidence: number;
}

const GREETING_PATTERNS = [
  /^(hi+|hello+|helo+|hey+|hola|yo+|sup|howdy|hai|hye|hlw|greetings|salutations)\b/i,
  /^(good\s+(morning|afternoon|evening|day)|gm|ge)\b/i,
  /^(assalamu\s*alaikum|as-salamu\s*alaykum|salam|salaam|namaste|nomoshkar|adab)\b/i,
];

const SMALLTALK_PATTERNS = [
  /\b(how\s+are\s+you|how\s+r\s+u|how\s+do\s+you\s+do|how'?s\s+it\s+going|hows\s+it\s+going|what'?s\s+up|whats\s+up|wassup)\b/i,
  /\b(kemon\s+ach[oe]n?|ki\s+obostha|ki\s+khobor|ki\s+korch[oe]n?)\b/i,
];

const IDENTITY_HELP_PATTERNS = [
  /\b(who\s+are\s+you|what\s+are\s+you|what'?s\s+your\s+name|what\s+is\s+your\s+name|who\s+made\s+you|who\s+created\s+you|what\s+is\s+iodye|about\s+iodye)\b/i,
  /\b(what\s+can\s+you\s+do|what\s+do\s+you\s+do|how\s+does\s+this\s+work|how\s+to\s+use|are\s+you\s+(an?\s+)?(ai|bot|human|real|assistant))\b/i,
  /^(help|help\s+me|menu|options|tools|all\s+tools|list\s+tools|show\s+tools|available\s+tools|features|capabilities)\??$/i,
  /\b(what|which)\s+tools\s+(do\s+you\s+have|are\s+available|can\s+i\s+use)\b/i,
];

const GRATITUDE_PATTERNS = [
  /^(thanks?|thank\s*you|thx|ty|tysm|thank\s*u|dhonnobad|much\s+appreciated|appreciate\s+it)\b/i,
  /^(awesome|great|cool|nice|perfect|amazing|good\s+job|well\s+done|love\s+it|super|helpful)!*$/i,
];

const FAREWELL_PATTERNS = [
  /^(bye+|goodbye|good\s+bye|see\s+you|see\s+ya|cya|tata|take\s+care|good\s+night|gn)\b/i,
];

const CHITCHAT_PATTERNS = [
  /^(ok|okay|kk|alright|sure|yes|yeah|yep|no|nope|hmm+|hm+|aha|oh|wow|haha+|lol|test|testing|123)\b[!.?]*$/i,
  /\b(tell\s+me\s+a\s+joke|joke|tell\s+me\s+a\s+story|sing\s+a\s+song|weather|i\s+am\s+bored|i'?m\s+bored|can\s+we\s+(talk|chat)|just\s+chatting|meaning\s+of\s+life|love\s+you|how\s+old\s+are\s+you|where\s+are\s+you\s+from)\b/i,
];

const TOOL_REQUEST_HINT_WORDS = new Set([
  'convert',
  'converter',
  'pdf',
  'mp3',
  'mp4',
  'video',
  'audio',
  'json',
  'csv',
  'xml',
  'html',
  'css',
  'sql',
  'yaml',
  'markdown',
  'regex',
  'password',
  'hash',
  'base64',
  'uuid',
  'encrypt',
  'decrypt',
  'compress',
  'merge',
  'split',
  'extract',
  'translate',
  'translator',
  'calculator',
  'calculate',
  'timer',
  'stopwatch',
  'currency',
  'unit',
  'color',
  'picker',
  'gradient',
  'favicon',
  'watermark',
  'background',
  'remove',
  'ocr',
  'screen',
  'record',
  'minify',
  'beautify',
  'formatter',
  'format',
  'decode',
  'encode',
  'validate',
  'compare',
  'diff',
  'generator',
  'maker',
  'builder',
  'viewer',
  'reader',
  'notepad',
  'todo',
  'invoice',
  'resume',
  'cv',
  'biodata',
  'marriage',
  'wedding',
  'curriculum',
  'vitae',
  'signature',
  'tool',
  'app',
  'download',
  'resize',
  'crop',
  'edit',
  'annotate',
  'annotation',
  'markup',
  'highlight',
  'redact',
  'blur',
  'typing',
  'wpm',
  'keyboard',
]);

/**
 * Classifies conversational intents when no specific tool matched
 */
function detectConversationalIntent(
  trimmed: string
): { intent: ConversationIntent; replyText: string; showTools: boolean } | null {
  const tokens = tokenize(trimmed);
  const hasToolHint = tokens.some((t) => TOOL_REQUEST_HINT_WORDS.has(t));

  // Pure greetings ("hi", "hello", "hey there", "assalamu alaikum")
  if (!hasToolHint && GREETING_PATTERNS.some((p) => p.test(trimmed))) {
    return {
      intent: 'greeting',
      replyText:
        "Hello! 👋 I'm the **iodye** assistant. I can help you get everyday tasks done right in your browser.\n\nWhat tool are you looking for today? You can ask me to **count words**, **create a QR code**, **crop & compress an image**, or **convert files safely** — or pick a tool below:",
      showTools: true,
    };
  }

  // Small talk ("how are you", "what's up", "kemon acho")
  if (!hasToolHint && SMALLTALK_PATTERNS.some((p) => p.test(trimmed))) {
    return {
      intent: 'smalltalk',
      replyText:
        "I'm doing great and ready to help! ⚡ Tell me what kind of tool or task you'd like to do today — like converting files cleanly, editing an image, counting words, or making a QR code — and I'll open it right up for you:",
      showTools: true,
    };
  }

  // Identity, capabilities, or help ("who are you", "what can you do", "help", "show tools")
  if (IDENTITY_HELP_PATTERNS.some((p) => p.test(trimmed))) {
    return {
      intent: 'identity_help',
      replyText:
        "I'm **iodye** — your chat-first assistant for fast, private browser tools. Everything runs directly on your device with zero server uploads.\n\nDescribe what you want to accomplish, or launch one of our available tools below:",
      showTools: true,
    };
  }

  // Gratitude ("thanks", "thank you", "awesome")
  if (!hasToolHint && GRATITUDE_PATTERNS.some((p) => p.test(trimmed))) {
    return {
      intent: 'gratitude',
      replyText:
        "You're very welcome! 😊 Let me know anytime you need another tool — whether it's counting words, generating a QR code, editing an image, or converting files.",
      showTools: false,
    };
  }

  // Farewell ("bye", "goodbye", "see you")
  if (!hasToolHint && FAREWELL_PATTERNS.some((p) => p.test(trimmed))) {
    return {
      intent: 'farewell',
      replyText:
        "Goodbye! 👋 Come back whenever you need a quick, private browser tool — I'll be right here.",
      showTools: false,
    };
  }

  // Short reactions or off-topic chitchat ("ok", "test", "tell me a joke", "how is the weather")
  if (!hasToolHint && (CHITCHAT_PATTERNS.some((p) => p.test(trimmed)) || tokens.length === 0)) {
    return {
      intent: 'chitchat',
      replyText:
        'I\'m built specifically to help you find and use everyday tools on **iodye**! 🛠️\n\nTell me what you\'d like to do — for example, *"convert CSV to JSON"*, *"crop an image to 50KB"*, *"create a Wi-Fi QR code"*, or *"count words in my document"* — or choose a tool below:',
      showTools: true,
    };
  }

  // General non-tool questions (e.g. "who is...", "why is...", "what is the capital...")
  if (
    !hasToolHint &&
    /^(who|why|when|where)\s+(is|are|was|were|did|do|does|can|will)\b/i.test(trimmed)
  ) {
    return {
      intent: 'chitchat',
      replyText:
        "I focus on helping you use practical browser tools rather than general trivia! 🛠️\n\nLet me know what task you'd like to get done — like editing photos, counting text, or generating QR codes — or pick a tool below:",
      showTools: true,
    };
  }

  return null;
}

/**
 * Extracts the core tool or task subject from a natural-language request
 * e.g. "I need an mp3 conveter" -> "mp3 conveter"
 */
export function extractRequestedSubject(query: string): string {
  let subject = query.trim().replace(/[?!.]+$/g, '').trim();

  // Strip optional leading greeting ("hi,", "hello ", "hey ", "please ")
  subject = subject
    .replace(
      /^(?:hi+|hello+|helo+|hey+|hola|please|pls|actually|well|um)[\s,!:.-]+/i,
      ''
    )
    .trim();

  // Strip common conversational request preambles (longest phrases first)
  const preamblePatterns = [
    /^(?:can|could|would|will)\s+you\s+(?:please\s+)?(?:help\s+me(?:\s+to)?|give\s+me|find(?:\s+me)?|show\s+me|make(?:\s+me)?|build(?:\s+me)?|provide(?:\s+me)?)\s+/i,
    /^(?:please\s+)?(?:help\s+me(?:\s+to)?|give\s+me|find\s+me|show\s+me)\s+/i,
    /^(?:do\s+you\s+have|does\s+iodye\s+have|is\s+there|are\s+there|got)\s+/i,
    /^(?:i\s*(?:'m|am)?\s*(?:just\s+)?(?:looking\s+for|searching\s+for|trying\s+to\s+find|in\s+need\s+of))\s+/i,
    /^(?:i\s+(?:would\s+like|wanna|want|need)\s+to)\s+/i,
    /^(?:i\s+(?:would\s+like|wanna|want|need)|need|want)\s+/i,
    /^(?:how\s+(?:can|do)\s+i|how\s+to)\s+/i,
  ];

  let changed = true;
  while (changed) {
    changed = false;
    for (const pattern of preamblePatterns) {
      const next = subject.replace(pattern, '').trim();
      if (next !== subject && next.length >= 2) {
        subject = next;
        changed = true;
      }
    }
  }

  // Strip leading indefinite articles ("a ", "an ", "any ", "some ") when not part of "a to b"
  subject = subject.replace(/^(?:a|an|any|some)\s+(?!to\b)/i, '').trim();

  // Strip trailing polite fillers
  subject = subject
    .replace(/\s+(?:please|pls|right\s+now|for\s+me|here|on\s+iodye)$/i, '')
    .trim();

  return subject.length >= 2 ? subject : query.trim();
}

/**
 * Discovers matching tools for a user input text
 */
export function discoverTools(query: string): DiscoveryResponse {
  const trimmed = query.trim();
  const availableTools = getAvailableTools();

  if (!trimmed) {
    return {
      type: 'conversation',
      intent: 'greeting',
      replyText: 'Hi! Describe what tool or task you need, and I will help you find it.',
      matchedTools: availableTools,
      confidence: 0,
    };
  }

  const scored = availableTools
    .map((tool) => scoreTool(trimmed, tool))
    .sort((a, b) => b.score - a.score);

  const topMatch = scored[0];
  const MINIMUM_CONFIDENCE_SCORE = 20;

  if (topMatch && topMatch.score >= MINIMUM_CONFIDENCE_SCORE) {
    // Top match is confident — suppress weak incidental secondary matches
    const secondaryCutoff = Math.max(
      MINIMUM_CONFIDENCE_SCORE,
      Math.round(topMatch.score * 0.5)
    );
    const matchedTools = scored
      .filter((m, idx) => idx === 0 || m.score >= secondaryCutoff)
      .map((m) => m.tool);

    const startsWithGreeting = GREETING_PATTERNS.some((p) => p.test(trimmed));
    const prefix = startsWithGreeting ? 'Hello! 👋 I can help with that. ' : 'I can help with that. ';

    let replyText = `${prefix}Try our **${topMatch.tool.name}**.`;
    if (topMatch.tool.id === 'word-counter') {
      replyText = `${prefix}Try our **Word Counter** to analyze words, characters, sentences, and reading time in real time.`;
    } else if (topMatch.tool.id === 'qr-code-generator') {
      replyText = `${prefix}Try our **QR Code Generator** to create high-resolution scannable QR codes with instant download.`;
    } else if (topMatch.tool.id === 'image-editor') {
      replyText = `${prefix}Try our **Image Editor** to crop, rotate, enhance, and optimize file size to 50KB, 1MB, or custom dimensions directly on your device.`;
    } else if (topMatch.tool.id === 'file-converter') {
      replyText = `${prefix}Try our **File Converter** to safely convert Word (.docx), PDF, PowerPoint (.pptx), Excel (.xlsx), JSON, CSV, YAML, XML, Markdown, and images on your device without losing data.`;
    } else if (topMatch.tool.id === 'screen-recorder') {
      replyText = `${prefix}Try our **Screen Recorder** to capture your screen, app window, or browser tab with audio right in your browser — with zero watermarks.`;
    } else if (topMatch.tool.id === 'favicon-generator') {
      replyText = `${prefix}Try our **Favicon Generator** to create multi-size \`favicon.ico\`, Apple Touch icons, \`site.webmanifest\`, and a ready-to-use ZIP package on your device.`;
    } else if (topMatch.tool.id === 'pdf-image-annotator') {
      replyText = `${prefix}Try our **PDF Editor & Markup** studio to edit, sign, stamp, whiteout/blur, merge, split, rotate PDF pages, or overlay pictures and annotate cleanly on your device.`;
    } else if (topMatch.tool.id === 'typing-test') {
      replyText = `${prefix}Try our **Typing Speed Test** to measure your WPM, accuracy, speed consistency chart, and weakest keys with words, quotes, code snippets, or custom text.`;
    } else if (topMatch.tool.id === 'cv-resume-builder') {
      replyText = `${prefix}Try our **CV, Resume & Biodata Maker** to craft ATS-friendly corporate CVs, industry resumes (Law Firm, Tech, Finance, Medical & more), or traditional/modern Wedding Biodata — with instant vector PDF and Word (.docx) export.`;
    }

    return {
      type: 'match',
      replyText,
      matchedTools,
      topMatch: topMatch.tool,
      confidence: topMatch.score,
    };
  }

  // Check if user is greeting, chatting, or asking for help before falling back
  const conversational = detectConversationalIntent(trimmed);
  if (conversational) {
    return {
      type: 'conversation',
      intent: conversational.intent,
      replyText: conversational.replyText,
      matchedTools: conversational.showTools ? availableTools : [],
      confidence: 0,
    };
  }

  // Fallback: Genuine tool or task query with no matching tool yet
  const subject = extractRequestedSubject(trimmed);
  const availableListText = availableTools
    .map((t, idx) =>
      idx === availableTools.length - 1 ? `and **${t.name}**` : `**${t.name}**`
    )
    .join(', ');
  return {
    type: 'no_match',
    replyText: `I don't currently have a tool for "${subject}" — right now I can help with ${availableListText}.\n\nWe're constantly adding new privacy-first tools based on what you need. You can request this tool below, or try one of our current tools:`,
    matchedTools: availableTools,
    requestedSubject: subject,
    confidence: topMatch ? topMatch.score : 0,
  };
}
