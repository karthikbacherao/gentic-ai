# Local knowledge-base store

Transcript and scrape bodies are **not** committed.

Place retrieved source files here for
`GET /api/retrieve-knowledge-base?id=<id>`:

- `<id>.md` markdown
- `<id>.json` JSON knowledge base

The apps fetch:

`https://www.gentic.in/api/retrieve-knowledge-base?id={companyId}`

Override with `ASKABLE_KNOWLEDGE_RETRIEVE_URL` and
`ASKABLE_KNOWLEDGE_BASE_ID`.
