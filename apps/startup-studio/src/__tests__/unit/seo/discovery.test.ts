import { describe, expect, it } from 'vitest';
import {
  launchOsHomepageMarkdown,
  launchOsHomepageSsrContent,
  launchOsSeoAnswerContent,
  launchOsSeoMeta,
} from '@/cms/launchos-seo';
import { launchOsLlmsFullTxt, launchOsLlmsTxt } from '@/cms/launchos-llms';
import {
  getLaunchOsFaqSchema,
  getLaunchOsOrganizationSchema,
  getLaunchOsSoftwareApplicationSchema,
  getLaunchOsStructuredDataGraph,
} from '@/lib/seo/structured-data';
import { AGENT_DISCOVERY_PATHS, absoluteUrl } from '@/lib/seo/site';

describe('LaunchOS SEO / agent discovery content', () => {
  it('llms.txt covers brand, sitemap, and waitlist positioning', () => {
    expect(launchOsLlmsTxt).toContain('LaunchOS by Gentic AI');
    expect(launchOsLlmsTxt).toContain('/sitemap.xml');
    expect(launchOsLlmsTxt).toContain('/llms.txt');
    expect(launchOsLlmsTxt).toContain('Mom Test');
    expect(launchOsLlmsTxt.length).toBeGreaterThan(400);
  });

  it('llms-full.txt provides long-form citation context', () => {
    expect(launchOsLlmsFullTxt).toContain('LLM Full Context');
    expect(launchOsLlmsFullTxt).toContain('Stage-Gate Assessment Kit');
    expect(launchOsLlmsFullTxt).toContain('guided MVP');
    expect(launchOsLlmsFullTxt).toContain('AI agent-native dashboards');
    expect(launchOsLlmsFullTxt).not.toMatch(/on autopilot/i);
    expect(launchOsLlmsFullTxt.length).toBeGreaterThan(800);
  });

  it('SEO meta and SSR copy use guided MVP + agent-native dashboard themes', () => {
    expect(launchOsSeoMeta.title).toMatch(/Guided MVP/i);
    expect(launchOsSeoMeta.description).toMatch(/AI agent-native dashboards/i);
    expect(launchOsSeoMeta.description).not.toMatch(/autopilot/i);
    expect(launchOsHomepageSsrContent.heroSupportingParagraph).toMatch(/guided MVP/i);
    expect(launchOsHomepageSsrContent.h1).toMatch(/AI Agent-Native Dashboards/i);
  });

  it('SSR homepage content exceeds 500 characters with hierarchy', () => {
    const { h1, heroSupportingParagraph, lead, sections } = launchOsHomepageSsrContent;
    const text = [
      h1,
      heroSupportingParagraph,
      lead,
      ...sections.flatMap((s) => [
        s.heading,
        s.body,
        ...s.subsections.flatMap((sub) => [sub.heading, sub.body]),
      ]),
    ].join(' ');

    expect(text.length).toBeGreaterThan(500);
    expect(h1).toContain('LaunchOS');
    expect(sections.length).toBeGreaterThan(0);
  });

  it('homepage markdown exceeds 500 characters and links discovery paths', () => {
    expect(launchOsHomepageMarkdown.length).toBeGreaterThan(500);
    expect(launchOsHomepageMarkdown).toContain(AGENT_DISCOVERY_PATHS.llmsTxt);
    expect(launchOsHomepageMarkdown).toContain('pretotyping');
  });

  it('answer snippets and glossary are non-empty for organic Q&A', () => {
    expect(launchOsSeoAnswerContent.homepage.items.length).toBeGreaterThan(0);
    expect(launchOsSeoAnswerContent.glossary.items.length).toBeGreaterThan(0);
    expect(launchOsSeoAnswerContent.faq.length).toBeGreaterThan(0);
  });

  it('structured data includes Organization, SoftwareApplication, WebSite, FAQPage', () => {
    const org = getLaunchOsOrganizationSchema();
    const software = getLaunchOsSoftwareApplicationSchema();
    const faq = getLaunchOsFaqSchema();
    const graph = getLaunchOsStructuredDataGraph();

    expect(org['@type']).toBe('Organization');
    expect(software['@type']).toBe('SoftwareApplication');
    expect(faq['@type']).toBe('FAQPage');
    expect(faq.mainEntity.length).toBe(launchOsSeoAnswerContent.faq.length);
    expect(graph).toHaveLength(4);
    expect(absoluteUrl('/')).toContain('http');
  });
});
