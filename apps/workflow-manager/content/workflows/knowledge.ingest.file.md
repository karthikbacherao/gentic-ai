# knowledge.ingest.file

File upload ingest pipeline (I4b): extract → transform → load → handoff.

1. **extract** — Run I5 extract for the ingest job in `inputPayloadJson`.
2. **transform** — Run I6 privacy transform for the job.
3. **load** — Run I7 chunk + embed load for the job.
4. **handoff** — Run I8 corpus handoff and enqueue post-ingest graph workflows.
