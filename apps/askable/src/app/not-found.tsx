import Link from 'next/link';
import { AGENT_DISCOVERY_PATHS } from '@/lib/agentic/constants';
import { getAgentNotFoundMarkdown } from '@/lib/agentic/not-found-body';

/**
 * Agent-friendly 404 page.
 * Next.js returns HTTP 404 for this route. Markdown Accept negotiation is handled
 * by middleware rewriting unknown paths to /api/markdown (which returns markdown 404).
 */
export default function NotFound() {
  const markdownHint = getAgentNotFoundMarkdown('/unknown');

  return (
    <main
      style={{
        maxWidth: 720,
        margin: '0 auto',
        padding: '48px 24px',
        fontFamily: 'ui-sans-serif, system-ui, sans-serif',
        color: '#0f172a',
        lineHeight: 1.6,
      }}
    >
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 12 }}>404 — Page not found | Askable by Gentic AI</h1>
      <p style={{ color: '#475569', marginBottom: 24 }}>
        This path does not exist on Askable by Gentic AI. Agents and crawlers should use the discovery links below
        instead of inventing URLs.
      </p>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Discovery links</h2>
      <ul style={{ paddingLeft: 20, marginBottom: 24 }}>
        <li>
          <Link href={AGENT_DISCOVERY_PATHS.sitemap}>Sitemap</Link>
        </li>
        <li>
          <Link href={AGENT_DISCOVERY_PATHS.llmsTxt}>llms.txt</Link>
        </li>
        <li>
          <Link href={AGENT_DISCOVERY_PATHS.llmsFullTxt}>llms-full.txt</Link>
        </li>
        <li>
          <Link href={AGENT_DISCOVERY_PATHS.developers}>Developer docs index</Link>
        </li>
        <li>
          <Link href={AGENT_DISCOVERY_PATHS.openapiJson}>OpenAPI spec</Link>
        </li>
        <li>
          <Link href="/">Homepage</Link>
        </li>
      </ul>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Markdown body for agents</h2>
      <pre
        style={{
          whiteSpace: 'pre-wrap',
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: 8,
          padding: 16,
          fontSize: 13,
          color: '#334155',
        }}
      >
        {markdownHint}
      </pre>
    </main>
  );
}
