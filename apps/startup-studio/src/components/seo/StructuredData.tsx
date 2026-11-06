import { getLaunchOsStructuredDataGraph } from '@/lib/seo/structured-data';

/** Server Component — JSON-LD in initial HTML for crawlers and agents. */
export function StructuredData() {
  const structuredData = getLaunchOsStructuredDataGraph();

  return (
    <>
      {structuredData.map((schema, index) => (
        <script
          key={index}
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
    </>
  );
}
