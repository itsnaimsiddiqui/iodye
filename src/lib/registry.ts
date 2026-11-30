import { Tool } from '@/types/tool';

export const TOOL_REGISTRY: Tool[] = [
  {
    id: 'word-counter',
    name: 'Word Counter',
    tagline: 'Count words, characters, sentences, paragraphs and reading time.',
    description:
      'Accurate, real-time, private text analyzer. Measure word count, characters (with and without spaces), sentences, paragraphs, reading time, and speaking time completely on your device.',
    category: 'text',
    route: '/tools/word-counter',
    keywords: [
      'word',
      'words',
      'count',
      'counter',
      'counting',
      'character',
      'characters',
      'chars',
      'char',
      'letter',
      'letters',
      'length',
      'sentence',
      'sentences',
      'paragraph',
      'paragraphs',
      'line',
      'lines',
      'essay',
      'document',
      'article',
      'blog',
      'text',
      'reading',
      'time',
      'speaking',
      'speed',
      'wpm',
      'density',
      'frequency',
      'stats',
    ],
    synonyms: [
      'wordcount',
      'wordcounter',
      'character count',
      'character counter',
      'letter counter',
      'sentence counter',
      'paragraph counter',
      'how many words',
      'check word length',
      'text analyzer',
      'text statistics',
      'reading duration',
      'speaking duration',
    ],
    availability: 'available',
    icon: 'FileText',
    badge: 'Privacy-First',
    samplePrompts: [
      'I want to count words in my document.',
      'How many characters are in this text?',
      'Check the reading time and sentence count.',
    ],
    features: [
      'Real-time word and character counts',
      'Counts with and without spaces',
      'Sentence and paragraph detection',
      'Estimated reading and speaking time',
      'Top keyword density analysis',
      'Completely private — your text never leaves your device',
    ],
  },
  {
    id: 'qr-code-generator',
    name: 'QR Code Generator',
    tagline: 'Generate high-resolution custom QR codes with instant download.',
    description:
      'Fast, privacy-friendly QR code generator. Convert any URL, text, email, phone number, or Wi-Fi credentials into a clean SVG or high-resolution PNG image directly on your device.',
    category: 'utilities',
    route: '/tools/qr-code-generator',
    keywords: [
      'qr',
      'code',
      'qrcode',
      'generate',
      'generator',
      'generating',
      'create',
      'creator',
      'maker',
      'build',
      'link',
      'url',
      'barcode',
      'scan',
      'scannable',
      'quick response',
      'wifi',
      'vcard',
      'download',
      'png',
      'svg',
      'high resolution',
      'custom qr',
    ],
    synonyms: [
      'qr maker',
      'make a qr code',
      'create qr code',
      'link to qr',
      'url to qr code',
      'generate barcode',
      'scan code maker',
      'qr generator online',
      'download qr code',
    ],
    availability: 'available',
    icon: 'QrCode',
    badge: 'Instant Download',
    samplePrompts: [
      'Generate a QR code for my website.',
      'I need to make a scannable link for a flyer.',
      'Create a high-res PNG/SVG QR code.',
    ],
    features: [
      'Download in high-resolution PNG or SVG',
      'Customizable error correction levels',
      'Custom foreground and background colors',
      'Instant & private on your device',
      'No tracking, no expiration, no ads',
      'One-click download & copy',
    ],
  },
];

export function getAllTools(): Tool[] {
  return TOOL_REGISTRY;
}

export function getAvailableTools(): Tool[] {
  return TOOL_REGISTRY.filter((tool) => tool.availability === 'available');
}

export function getToolById(id: string): Tool | undefined {
  return TOOL_REGISTRY.find((tool) => tool.id === id);
}

export function getToolByRoute(route: string): Tool | undefined {
  const normalized = route.endsWith('/') && route.length > 1 ? route.slice(0, -1) : route;
  return TOOL_REGISTRY.find(
    (tool) => tool.route === normalized || tool.route === `${normalized}/`
  );
}
