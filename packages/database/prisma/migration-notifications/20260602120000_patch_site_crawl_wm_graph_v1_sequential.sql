-- Patch knowledge.ingest.site.crawl v1: fan_out_pages must be sequential (not parallelMap).
-- Graph matches packages/lib KNOWLEDGE_SITE_CRAWL_COMPILED_GRAPH (knowledge-source-pinned-site-crawl-v2).

UPDATE "askable_wm_definitions"
SET
  "compiledGraphJson" = '{
    "schemaVersion": 1,
    "compilerVersion": "knowledge-source-pinned-site-crawl-v2",
    "inputFormat": "markdown",
    "policySnapshot": {},
    "inputSchema": { "kind": "text" },
    "outputSchema": { "kind": "text" },
    "steps": [
      {
        "stepId": "discover_pages",
        "order": 0,
        "kind": "sequential",
        "title": "Discover Pages",
        "agentId": "askable.web_fetch",
        "task": {
          "details": {},
          "instructions": "Discover URLs from the target site using BASIC, SITEMAP, or FULL_SITE discovery methods and persist a checkpoint for the found pages."
        }
      },
      {
        "stepId": "fan_out_pages",
        "order": 1,
        "kind": "sequential",
        "title": "Fan Out Pages",
        "agentId": "askable.knowledge.ingest",
        "task": {
          "details": {},
          "instructions": "Create one child page ingest job per discovered URL and start a knowledge.ingest.page workflow for each (coordinator step; child workflows run in parallel)."
        }
      }
    ]
  }'::jsonb,
  "updatedAt" = NOW()
WHERE "definitionKey" = 'knowledge.ingest.site.crawl'
  AND "definitionVersion" IN ('v1', 'sha256-00e5cf3591b09076913bf7580b34198d');
