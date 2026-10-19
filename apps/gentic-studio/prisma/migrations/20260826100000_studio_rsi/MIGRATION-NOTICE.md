# Studio Recursive Self Improvement (RSI)

## Summary

Adds Recursive Self Improvement support for published Studio apps:

- Project flags: `recursiveSelfImprovement`, `rsiTimezone`, `rsiReleaseVersion`,
  `rsiStatus`, `rsiLastError`, `rsiLastRunAt`, `rsiNextRunAt`
- `gentic_studio.features` — backlog of future product features
- `gentic_studio.rsi_releases` — daily release attempts with selected features

## Apply

```bash
cd apps/gentic-studio
npm run db:migrate
```

Safe to re-run (`IF NOT EXISTS` / duplicate_object guards). Memory mode does not need this migration.

## Ops

Schedule Cloud Scheduler (or equivalent) to `POST /api/cron/rsi` daily around 8:00
in `STUDIO_RSI_TIMEZONE`, with `Authorization: Bearer $STUDIO_CRON_SECRET`.
