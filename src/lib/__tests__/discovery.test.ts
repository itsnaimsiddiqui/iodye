import { describe, it, expect } from 'vitest';
import { discoverTools, scoreTool } from '../discovery';
import { getAllTools, getAvailableTools, getToolById, getToolByRoute } from '../registry';

describe('Tool Registry', () => {
  it('contains available tools including image editor', () => {
    const available = getAvailableTools();
    expect(available).toHaveLength(3);
    expect(available.map((t) => t.id)).toEqual(['word-counter', 'qr-code-generator', 'image-editor']);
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
  });

  it('retrieves tools by route', () => {
    const tool = getToolByRoute('/tools/word-counter');
    expect(tool?.id).toBe('word-counter');

    const toolWithSlash = getToolByRoute('/tools/qr-code-generator/');
    expect(toolWithSlash?.id).toBe('qr-code-generator');

    const editorTool = getToolByRoute('/tools/image-editor');
    expect(editorTool?.id).toBe('image-editor');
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

  it('handles typos with fuzzy matching', () => {
    const res1 = discoverTools('wordcoutn my document');
    expect(res1.type).toBe('match');
    expect(res1.topMatch?.id).toBe('word-counter');

    const res2 = discoverTools('qrcod generator');
    expect(res2.type).toBe('match');
    expect(res2.topMatch?.id).toBe('qr-code-generator');
  });

  it('returns honest fallback when tool is not available', () => {
    const res = discoverTools('I want to convert video to mp3');
    expect(res.type).toBe('no_match');
    expect(res.replyText).toContain("We don't currently have a tool");
    // Suggests available tools
    expect(res.matchedTools).toHaveLength(3);
  });

  it('handles empty query gracefully', () => {
    const res = discoverTools('   ');
    expect(res.type).toBe('no_match');
  });
});
