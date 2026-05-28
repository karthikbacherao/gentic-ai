# knowledge.graph.reconstruct

Full tenant graph rebuild from Supabase corpus (G3).

1. **clear_graph** — Delete tenant Redis knowledge graph keys.
2. **rebuild_documents** — Replay graph-project + K1–K4 processors for each source document.
3. **verify_graph** — Compare Redis counts and sample edges to corpus expectations.
