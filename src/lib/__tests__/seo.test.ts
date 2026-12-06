import { describe, it, expect } from 'vitest';
import { getAvailableTools } from '../registry';
import {
  TOOL_FAQS,
  createToolMetadata,
  buildHomeJsonLd,
  buildToolsHubJsonLd,
  buildToolJsonLd,
} from '../seo';

describe('Technical SEO & Schema Helpers', () => {
  it('defines at least 2 FAQs for every available tool in TOOL_REGISTRY', () => {
    const tools = getAvailableTools();
    for (const tool of tools) {
      const faqs = TOOL_FAQS[tool.id];
      expect(faqs, `Missing FAQs for tool ${tool.id}`).toBeDefined();
      expect(faqs.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('generates canonical, OG image, and single-brand metadata cleanly', () => {
    const meta = createToolMetadata({
      pageTitle: 'Word Counter — Count Words',
      description: 'Private word counter.',
      route: '/tools/word-counter',
      keywords: ['word counter'],
    });

    expect(meta.title).toBe('Word Counter — Count Words');
    expect(String(meta.title)).not.toContain('| iodye');
    expect(meta.alternates?.canonical).toBe('https://iodye.com/tools/word-counter/');
    expect(meta.openGraph?.images).toBeDefined();
    expect(meta.twitter?.images).toEqual(['/og-image.png']);
  });

  it('builds valid SoftwareApplication, BreadcrumbList, and FAQPage JSON-LD for tools', () => {
    const tool = getAvailableTools()[0];
    const jsonLd = buildToolJsonLd(tool, TOOL_FAQS[tool.id]);
    const graph = jsonLd['@graph'] as Array<Record<string, unknown>>;

    expect(jsonLd['@context']).toBe('https://schema.org');
    expect(graph.some((node) => node['@type'] === 'SoftwareApplication')).toBe(true);
    expect(graph.some((node) => node['@type'] === 'BreadcrumbList')).toBe(true);
    expect(graph.some((node) => node['@type'] === 'FAQPage')).toBe(true);
  });

  it('builds Organization/WebSite home JSON-LD and Tools Directory ItemList JSON-LD', () => {
    const homeGraph = buildHomeJsonLd()['@graph'] as Array<Record<string, unknown>>;
    expect(homeGraph.map((n) => n['@type'])).toEqual(['Organization', 'WebSite']);

    const tools = getAvailableTools();
    const hubGraph = buildToolsHubJsonLd(tools)['@graph'] as Array<Record<string, unknown>>;
    expect(hubGraph.map((n) => n['@type'])).toEqual(['CollectionPage', 'BreadcrumbList', 'ItemList']);
  });
});
