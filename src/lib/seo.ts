import type { Metadata } from 'next';
import { Tool, ToolCategory } from '@/types/tool';

export const SITE_URL = 'https://iodye.com';

export const DEFAULT_OG_IMAGE = {
  url: '/og-image.png',
  width: 1200,
  height: 630,
  alt: 'iodye — 100% Private Browser Software Tools',
};

export interface ToolFaqItem {
  question: string;
  answer: string;
}

const SCHEMA_APP_CATEGORY: Record<ToolCategory, string> = {
  media: 'MultimediaApplication',
  converters: 'UtilitiesApplication',
  text: 'UtilitiesApplication',
  utilities: 'UtilitiesApplication',
  developer: 'DeveloperApplication',
  security: 'SecurityApplication',
};

export const TOOL_FAQS: Record<string, ToolFaqItem[]> = {
  'word-counter': [
    {
      question: 'Does iodye upload or store my text when counting words?',
      answer:
        'No. All word, character, sentence, reading time, and keyword density calculations run locally inside your browser. Your text never leaves your device.',
    },
    {
      question: 'How does Word Counter calculate reading and speaking time?',
      answer:
        'Reading time is estimated from total word count at an average silent reading pace (~200–225 words per minute), while speaking time uses typical presentation pacing (~130–150 words per minute).',
    },
    {
      question: 'Does it count characters with and without spaces?',
      answer:
        'Yes. Both character count including spaces and character count excluding spaces are displayed live as you type or paste text.',
    },
  ],
  'qr-code-generator': [
    {
      question: 'Do QR codes created on iodye expire or include tracking links?',
      answer:
        'No. Every QR code encodes your direct URL, Wi-Fi details, or text statically with zero tracking redirects and never expires.',
    },
    {
      question: 'Should I download my QR code as PNG or SVG?',
      answer:
        'Choose SVG vector format for print flyers, banners, or Figma/Illustrator scaling without blur, and high-resolution PNG for websites, social posts, and quick sharing.',
    },
  ],
  'image-editor': [
    {
      question: 'How can I compress an image under 50KB or 1MB cleanly?',
      answer:
        'Upload your photo, set your target file size (such as 50KB or 1MB), and choose WebP or JPEG. iodye runs a local binary-search quality pass in your browser until the image hits your size budget.',
    },
    {
      question: 'Are my photos uploaded to any cloud server for cropping or resizing?',
      answer:
        'Never. All cropping, rotation, color adjustments, format conversion, and size optimization run locally via HTML5 Canvas on your device.',
    },
  ],
  'file-converter': [
    {
      question: 'What document and data formats can I convert on iodye?',
      answer:
        'You can convert Word (.docx), PDF, PowerPoint (.pptx), Excel (.xlsx), JSON, CSV, TSV, YAML, XML, Markdown, HTML, TXT, and images (PNG, JPG, WebP, SVG) directly in your browser.',
    },
    {
      question: 'Is it safe to convert confidential PDFs, Word contracts, or spreadsheets here?',
      answer:
        'Yes. Unlike cloud converters, iodye processes files 100% locally in browser memory using client-side parsers, Canvas, and PDF.js — nothing is ever uploaded.',
    },
  ],
  'screen-recorder': [
    {
      question: 'Can iodye Screen Recorder capture system/computer audio cleanly?',
      answer:
        'Yes. Choose Tab Audio or Entire Screen audio sharing in the browser prompt, and toggle System Audio alongside your Microphone cleanly without watermarks.',
    },
    {
      question: 'Is there any time limit or watermark on recorded videos?',
      answer:
        'No watermarks and no artificial duration lock. Videos are recorded locally via your browser MediaRecorder API and saved directly to your device.',
    },
  ],
  'favicon-generator': [
    {
      question: 'What sizes are included inside the generated favicon.ico and ZIP bundle?',
      answer:
        'The ZIP bundle contains a true multi-resolution favicon.ico (16x16, 32x32, and 48x48), Apple Touch Icon (180x180), PWA PNG icons (192x192 and 512x512), SVG icon, site.webmanifest, and copyable HTML head tags.',
    },
    {
      question: 'Can I create a favicon from text or emoji instead of an image?',
      answer:
        'Yes. Switch between Image Upload, Text Monogram, and Emoji modes with custom background gradients, shapes, and live light/dark browser tab previews.',
    },
  ],
  'pdf-image-annotator': [
    {
      question: 'Can I sign, whiteout text, merge, split, and rotate PDFs for free?',
      answer:
        'Yes. Open any PDF to add formatted text, draw/type/upload e-signatures, apply approval stamps, whiteout or blur sensitive lines, search text, and open Manage Pages to merge another PDF, rotate 90°, duplicate, reorder, or split selected pages — with zero subscription walls.',
    },
    {
      question: 'Can I place a second image on top of a PDF or photo and draw marks over both?',
      answer:
        'Yes. Click "+ Picture" (or paste with Ctrl+V / Cmd+V) to overlay another screenshot, resize or style it, and draw arrows, boxes, step callouts, sticky notes, or text directly across both layers.',
    },
    {
      question: 'Are my confidential PDFs uploaded to any server?',
      answer:
        'Never. Unlike cloud PDF editors, all rendering, searching, signing, page merging/splitting, and PDF/PNG/ZIP exporting happen 100% locally inside your browser memory.',
    },
  ],
  'typing-test': [
    {
      question: 'How is typing speed (WPM) calculated accurately?',
      answer:
        'iodye uses the standard 5-characters-per-word formula: Net WPM = (Correct Characters / 5) / Minutes. Mistyped characters reduce Net WPM while Raw WPM tracks your total typing pace.',
    },
    {
      question: 'Can I practice coding snippets or paste my own custom text?',
      answer:
        'Yes. Switch between Common Words, Quotes, Code Snippets (TypeScript, Python, JavaScript), or paste any custom text to test real-world speed and identify your weakest keys.',
    },
  ],
  'cv-resume-builder': [
    {
      question: 'Is this CV, Resume & Wedding Biodata Maker completely free and private?',
      answer:
        'Yes. Every detail you type — including your contact information, family details, and uploaded portrait photo — stays 100% locally in your browser. Nothing is uploaded to any server, with zero sign-up and zero watermarks.',
    },
    {
      question: 'Are the corporate and industry CV templates ATS-friendly?',
      answer:
        'Yes. Our Executive Classic, Minimalist ATS Clean, and Legal & Academic Serif templates export clean vector text PDFs and structured Microsoft Word (.docx) files that Applicant Tracking Systems (ATS) parse accurately, alongside a live ATS readiness score.',
    },
    {
      question: 'How does industry selection work for Law Firms and other sectors?',
      answer:
        'Choosing an industry such as Law Firm & Legal, Software & Tech, Finance & Banking, or Healthcare automatically adapts section headings (e.g., Representative Matters & Cases, Bar Admissions), provides industry action verbs, quantified bullet templates, and checks ATS keywords.',
    },
    {
      question: 'Can I create a Wedding / Marriage Biodata with family details and a decorative frame?',
      answer:
        'Yes. Switch the category to Wedding Biodata to unlock the Royal Biodata Frame template, optional cultural/religious motifs (Floral, Islamic Bismillah, Shubho Bibaho, or Minimal), portrait photo framing, and structured Personal, Education & Career, Family Background, Partner Preferences, and Guardian Contact sections.',
    },
    {
      question: 'What export formats are supported?',
      answer:
        'You can export print-ready vector PDF (in A4 or US Letter), editable Microsoft Word (.docx), standalone HTML, clean ATS plain text, and save/import private JSON backups to edit multiple versions anytime.',
    },
    {
      question: 'Can I write my CV or Marriage Biodata in Bengali (বাংলা) or other languages?',
      answer:
        'Yes. Every heading, field label, and content area supports full Unicode text — including English, Bengali (বাংলা), Arabic, Hindi, and European languages — and renders cleanly in both live preview and exported PDF/DOCX.',
    },
  ],
};

/**
 * Generates consistent, non-duplicated Next.js Metadata for any tool page.
 * Remember: layout.tsx applies template `%s | iodye`, so pass pageTitle WITHOUT `| iodye`.
 */
export function createToolMetadata(options: {
  pageTitle: string;
  description: string;
  ogTitle?: string;
  ogDescription?: string;
  route: string;
  keywords: string[];
}): Metadata {
  const canonicalUrl = `${SITE_URL}${options.route.endsWith('/') ? options.route : `${options.route}/`}`;
  const socialTitle = options.ogTitle || `${options.pageTitle} | iodye`;
  const socialDescription = options.ogDescription || options.description;

  return {
    title: options.pageTitle,
    description: options.description,
    keywords: options.keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: socialTitle,
      description: socialDescription,
      url: canonicalUrl,
      siteName: 'iodye',
      locale: 'en_US',
      type: 'website',
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description: socialDescription,
      images: ['/og-image.png'],
    },
  };
}

export function buildHomeJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: 'iodye',
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/brand/iodye-icon-512.png`,
        description:
          'Privacy-first browser software tools platform. Zero server uploads — every utility runs directly on your device.',
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: 'iodye',
        url: `${SITE_URL}/`,
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
    ],
  };
}

export function buildToolsHubJsonLd(tools: Tool[]) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'All Online Tools — Private Browser Software Directory',
        url: `${SITE_URL}/tools/`,
        description:
          'Explore all free, private, zero-upload browser software tools on iodye: CV, resume & wedding biodata maker, PDF & image annotation, document conversion, image compression, screen recording, favicons, QR codes, typing speed test, and word counting.',
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Tools', item: `${SITE_URL}/tools/` },
        ],
      },
      {
        '@type': 'ItemList',
        itemListElement: tools.map((tool, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: tool.name,
          url: `${SITE_URL}${tool.route}/`,
        })),
      },
    ],
  };
}

export function buildToolJsonLd(tool: Tool, faqs: ToolFaqItem[]) {
  const toolUrl = `${SITE_URL}${tool.route}/`;
  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'SoftwareApplication',
      name: `${tool.name} — iodye`,
      url: toolUrl,
      applicationCategory: SCHEMA_APP_CATEGORY[tool.category] || 'UtilitiesApplication',
      operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript. Modern HTML5 browser.',
      isAccessibleForFree: true,
      description: tool.description,
      featureList: tool.features,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      publisher: {
        '@type': 'Organization',
        name: 'iodye',
        url: `${SITE_URL}/`,
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Tools', item: `${SITE_URL}/tools/` },
        { '@type': 'ListItem', position: 3, name: tool.name, item: toolUrl },
      ],
    },
  ];

  if (faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
