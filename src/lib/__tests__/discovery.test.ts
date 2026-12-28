import { describe, it, expect } from 'vitest';
import { discoverTools, scoreTool, extractRequestedSubject } from '../discovery';
import { getAllTools, getAvailableTools, getToolById, getToolByRoute } from '../registry';

describe('Tool Registry', () => {
  it('contains available tools including cv-resume-builder', () => {
    const available = getAvailableTools();
    expect(available).toHaveLength(9);
    expect(available.map((t) => t.id)).toEqual([
      'word-counter',
      'qr-code-generator',
      'image-editor',
      'file-converter',
      'screen-recorder',
      'favicon-generator',
      'pdf-image-annotator',
      'typing-test',
      'cv-resume-builder',
    ]);
  });

  it('retrieves tools by ID', () => {
    const wordCounter = getToolById('word-counter');
    expect(wordCounter).toBeDefined();
    expect(wordCounter?.name).toBe('Word Counter');
    expect(wordCounter?.route).toBe('/tools/word-counter');

    const qrCode = getToolById('qr-code-generator');
    expect(qrCode).toBeDefined();
    expect(qrCode?.name).toBe('QR Code Generator');

    const imageEditor = getToolById('image-editor');
    expect(imageEditor).toBeDefined();
    expect(imageEditor?.name).toBe('Image Editor');

    const fileConverter = getToolById('file-converter');
    expect(fileConverter).toBeDefined();
    expect(fileConverter?.name).toBe('File Converter');

    const screenRecorder = getToolById('screen-recorder');
    expect(screenRecorder).toBeDefined();
    expect(screenRecorder?.name).toBe('Screen Recorder');

    const faviconGenerator = getToolById('favicon-generator');
    expect(faviconGenerator).toBeDefined();
    expect(faviconGenerator?.name).toBe('Favicon Generator');

    const annotator = getToolById('pdf-image-annotator');
    expect(annotator).toBeDefined();
    expect(annotator?.name).toBe('PDF Editor & Markup');

    const typingTest = getToolById('typing-test');
    expect(typingTest).toBeDefined();
    expect(typingTest?.name).toBe('Typing Speed Test');

    const cvBuilder = getToolById('cv-resume-builder');
    expect(cvBuilder).toBeDefined();
    expect(cvBuilder?.name).toBe('CV, Resume & Biodata Maker');
  });

  it('retrieves tools by route', () => {
    const tool = getToolByRoute('/tools/word-counter');
    expect(tool?.id).toBe('word-counter');

    const toolWithSlash = getToolByRoute('/tools/qr-code-generator/');
    expect(toolWithSlash?.id).toBe('qr-code-generator');

    const editorTool = getToolByRoute('/tools/image-editor');
    expect(editorTool?.id).toBe('image-editor');

    const converterTool = getToolByRoute('/tools/file-converter');
    expect(converterTool?.id).toBe('file-converter');

    const recorderTool = getToolByRoute('/tools/screen-recorder');
    expect(recorderTool?.id).toBe('screen-recorder');

    const faviconTool = getToolByRoute('/tools/favicon-generator');
    expect(faviconTool?.id).toBe('favicon-generator');

    const annotatorTool = getToolByRoute('/tools/pdf-image-annotator');
    expect(annotatorTool?.id).toBe('pdf-image-annotator');

    const typingTool = getToolByRoute('/tools/typing-test');
    expect(typingTool?.id).toBe('typing-test');

    const cvTool = getToolByRoute('/tools/cv-resume-builder');
    expect(cvTool?.id).toBe('cv-resume-builder');
  });
});

describe('Discovery Engine', () => {
  it('matches exact user query from prompt specification', () => {
    const result = discoverTools('I want to count words in my document.');
    expect(result.type).toBe('match');
    expect(result.topMatch?.id).toBe('word-counter');
    expect(result.replyText).toContain('Word Counter');
  });

  it('matches QR code queries', () => {
    const queries = [
      'Generate a QR code for my website',
      'create qr code',
      'I need a scannable link barcode',
      'make a qr code for wifi',
      'qrcode download',
    ];

    for (const q of queries) {
      const res = discoverTools(q);
      expect(res.type).toBe('match');
      expect(res.topMatch?.id).toBe('qr-code-generator');
    }
  });

  it('matches Word Counter queries and synonyms', () => {
    const queries = [
      'How many characters in this essay?',
      'Check reading time and sentence count',
      'calculate wordcount',
      'text statistics analyzer',
    ];

    for (const q of queries) {
      const res = discoverTools(q);
      expect(res.type).toBe('match');
      expect(res.topMatch?.id).toBe('word-counter');
    }
  });

  it('matches Image Editor queries and synonyms', () => {
    const queries = [
      'I want to crop and rotate my photo',
      'compress image under 50kb',
      'reduce image size to 1mb',
      'photo cropper and filter',
      'resize picture to webp',
    ];

    for (const q of queries) {
      const res = discoverTools(q);
      expect(res.type).toBe('match');
      expect(res.topMatch?.id).toBe('image-editor');
    }
  });

  it('matches File Converter queries and synonyms', () => {
    const queries = [
      'Convert CSV to JSON without losing data',
      'convert docx to pdf',
      'pdf to word converter',
      'pptx to pdf',
      'excel xlsx to csv',
      'turn yaml into json',
      'convert markdown to html',
      'png to pdf lossless converter',
      'I need a file format converter',
    ];

    for (const q of queries) {
      const res = discoverTools(q);
      expect(res.type).toBe('match');
      expect(res.topMatch?.id).toBe('file-converter');
    }
  });

  it('matches Screen Recorder queries and synonyms', () => {
    const queries = [
      'I want to record my screen with audio',
      'free screen recorder no watermark',
      'capture browser tab video',
      'screencast my desktop in 1080p',
    ];

    for (const q of queries) {
      const res = discoverTools(q);
      expect(res.type).toBe('match');
      expect(res.topMatch?.id).toBe('screen-recorder');
    }
  });

  it('matches Favicon Generator queries and synonyms', () => {
    const queries = [
      'I want to generate a favicon for my website',
      'create favicon.ico from png',
      'emoji favicon maker',
      'generate apple touch icon and webmanifest',
    ];

    for (const q of queries) {
      const res = discoverTools(q);
      expect(res.type).toBe('match');
      expect(res.topMatch?.id).toBe('favicon-generator');
    }
  });

  it('matches PDF Editor & Markup queries for editing, signing, merging, splitting, and overlays', () => {
    const queries = [
      'annotate pdf with arrows and text',
      'edit pdf online and add signature',
      'merge pdf or split pages',
      'whiteout sensitive text in pdf',
      'draw boxes on my screenshot for feedback',
      'overlay picture on image and mark both',
      'blur sensitive info in a pdf',
      'markup pdf with step callouts',
    ];

    for (const q of queries) {
      const res = discoverTools(q);
      expect(res.type).toBe('match');
      expect(res.topMatch?.id).toBe('pdf-image-annotator');
    }
  });

  it('matches Typing Speed Test queries and synonyms', () => {
    const queries = [
      'check my typing speed wpm',
      'online typing test practice',
      'keyboard speed test accuracy',
      'monkeytype wpm test',
    ];

    for (const q of queries) {
      const res = discoverTools(q);
      expect(res.type).toBe('match');
      expect(res.topMatch?.id).toBe('typing-test');
    }
  });

  it('matches CV, Resume & Biodata Maker queries across corporate, law firm, and wedding biodata', () => {
    const queries = [
      'make a corporate cv for a law firm',
      'wedding biodata maker with family details',
      'create marriage biodata pdf',
      'free ats resume builder',
      'bio data maker online',
      'academic curriculum vitae builder',
    ];

    for (const q of queries) {
      const res = discoverTools(q);
      expect(res.type).toBe('match');
      expect(res.topMatch?.id).toBe('cv-resume-builder');
      expect(res.matchedTools.map((t) => t.id)).toEqual(['cv-resume-builder']);
    }

    // Regression: clicking the homepage "CV, Resume & Biodata" prompt must only return CV Maker
    const homepageCvPrompt = discoverTools(
      'I want to create a corporate CV, law firm resume, or wedding biodata.'
    );
    expect(homepageCvPrompt.type).toBe('match');
    expect(homepageCvPrompt.matchedTools.map((t) => t.id)).toEqual(['cv-resume-builder']);
  });

  it('handles typos with fuzzy matching', () => {
    const res1 = discoverTools('wordcoutn my document');
    expect(res1.type).toBe('match');
    expect(res1.topMatch?.id).toBe('word-counter');

    const res2 = discoverTools('qrcod generator');
    expect(res2.type).toBe('match');
    expect(res2.topMatch?.id).toBe('qr-code-generator');
  });

  it('responds warmly to greetings and asks what tool the user needs', () => {
    const greetings = ['hi', 'hello', 'hey there', 'good morning', 'assalamu alaikum', 'hlw'];

    for (const g of greetings) {
      const res = discoverTools(g);
      expect(res.type).toBe('conversation');
      expect(res.intent).toBe('greeting');
      expect(res.replyText.toLowerCase()).toContain('what tool');
      expect(res.matchedTools).toHaveLength(9);
    }
  });

  it('handles small talk and steers user toward tools', () => {
    const smalltalk = ['how are you?', "what's up", 'kemon acho'];

    for (const q of smalltalk) {
      const res = discoverTools(q);
      expect(res.type).toBe('conversation');
      expect(res.intent).toBe('smalltalk');
      expect(res.matchedTools).toHaveLength(9);
    }
  });

  it('handles identity and help queries cleanly', () => {
    const queries = ['who are you?', 'what can you do', 'help', 'show tools'];

    for (const q of queries) {
      const res = discoverTools(q);
      expect(res.type).toBe('conversation');
      expect(res.intent).toBe('identity_help');
      expect(res.matchedTools).toHaveLength(9);
    }
  });

  it('handles gratitude and farewells without spamming tool cards', () => {
    const thanks = discoverTools('thank you!');
    expect(thanks.type).toBe('conversation');
    expect(thanks.intent).toBe('gratitude');
    expect(thanks.matchedTools).toHaveLength(0);

    const bye = discoverTools('goodbye');
    expect(bye.type).toBe('conversation');
    expect(bye.intent).toBe('farewell');
    expect(bye.matchedTools).toHaveLength(0);
  });

  it('handles off-topic chitchat by redirecting to iodye tools', () => {
    const chatter = ['tell me a joke', 'ok', 'who is the president'];

    for (const c of chatter) {
      const res = discoverTools(c);
      expect(res.type).toBe('conversation');
      expect(res.intent).toBe('chitchat');
      expect(res.matchedTools).toHaveLength(9);
    }
  });

  it('still matches a tool when the user combines a greeting with a tool request', () => {
    const res = discoverTools('Hello! Can you help me count words in my essay?');
    expect(res.type).toBe('match');
    expect(res.topMatch?.id).toBe('word-counter');
    expect(res.replyText).toContain('Hello!');
  });

  it('returns honest fallback with extracted clean subject when a real tool is not available', () => {
    const res1 = discoverTools('I need an mp3 conveter');
    expect(res1.type).toBe('no_match');
    expect(res1.requestedSubject).toBe('mp3 conveter');
    expect(res1.replyText).toContain('I don\'t currently have a tool for "mp3 conveter"');
    expect(res1.matchedTools).toHaveLength(9);

    const res2 = discoverTools('I want to convert video to mp3');
    expect(res2.type).toBe('no_match');
    expect(res2.requestedSubject).toBe('convert video to mp3');
    expect(res2.replyText).toContain('I don\'t currently have a tool for "convert video to mp3"');

    const res3 = discoverTools('I need an mp3 converter');
    expect(res3.type).toBe('no_match');
    expect(res3.requestedSubject).toBe('mp3 converter');
  });

  it('extracts clean tool subjects from natural language sentences', () => {
    expect(extractRequestedSubject('I need an mp3 conveter')).toBe('mp3 conveter');
    expect(extractRequestedSubject('Do you have a JSON formatter?')).toBe('JSON formatter');
    expect(extractRequestedSubject('Hi, I am looking for a PDF merger please.')).toBe('PDF merger');
    expect(extractRequestedSubject('Can you help me create a password generator?')).toBe(
      'create a password generator'
    );
  });

  it('handles empty query gracefully', () => {
    const res = discoverTools('   ');
    expect(res.type).toBe('conversation');
  });
});
