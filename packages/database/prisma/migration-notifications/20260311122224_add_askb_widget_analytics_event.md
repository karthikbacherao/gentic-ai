# Migration Notice: 20260311122224_add_askb_widget_analytics_event

## Summary
- Adds `AskbWidgetAnalyticsEvent` as a dedicated, multi-tenant event table for Askable widget analytics (AS-WIDGET-2-2).
- Enables sparse, lifecycle-based tracking of widget loads, mic clicks, session start/completion, and key error events for askable-ws and embed widgets.

## Details
- **New table:** `AskbWidgetAnalyticsEvent`
  - `id` (cuid, PK)
  - `tenantId` (string) — Askable tenant / website identifier
  - `userId` (string) — owning user
  - `askbAgentId` (string, nullable) — optional reference to Askable agent/config (e.g. `AskbAgent.id`)
  - `sessionId` (string, nullable) — widget-side session/client identifier
  - `widgetType` (string) — e.g. `askable-ws`, `askable-ws-embed`, `askable-ws-form`
  - `eventType` (string) — `widget_load`, `mic_click`, `session_start`, `session_end`, `connection_error`, `connection_timeout`, `audio_error`, etc.
  - `timestamp` (DateTime, default `now()`)
  - `properties` (Json, nullable) — flexible payload for context (pageUrl, referrer, userAgent, device info, connection timings, error details, completion metadata such as `resolutionStatus`, `dataCollected`, etc.)
  - `createdAt` / `updatedAt` (DateTime)
- **Indexes:**
  - `tenantId`
  - `userId`
  - `askbAgentId`
  - composite: `(eventType, timestamp)`
  - composite: `(widgetType, timestamp)`

This table is used exclusively for Askable widget analytics and is intentionally **event-oriented** and **append-only** to support future aggregation into higher-level metrics or dashboards.

## Data Considerations
- Existing data is **not modified**; this is an additive table.
- `tenantId` / `userId` are required on every row to preserve multi-tenancy and ownership semantics.
- `askbAgentId` is optional to allow:
  - Event collection when only tenant-level identifiers are available.
  - Future backfill/joins when more specific agent IDs are known.
- `properties` is intentionally flexible:
  - For `widget_load`: can include `pageUrl`, `referrer`, `userAgent`, and basic device info.
  - For `session_start` / `session_end`: can include `resolutionStatus`, `dataCollected` (JSON summary of collected fields), and any reason codes.
  - For error events: can include `errorCode`, `errorMessage`, `connectionElapsedMs`, `retryAttempt`, etc.
- Downstream aggregation jobs or dashboards should **not rely on a fixed properties schema**; instead, they should:
  - Use `eventType`, `tenantId`, `userId`, `widgetType`, and `timestamp` as primary dimensions.
  - Treat `properties` as semi-structured context, evolving over time.

## Risk & Rollback
- **Risk level:** low
  - New table only; no existing tables or columns are altered.
  - Write paths can be rolled out gradually from the Askable widget/backend without impacting core flows.
- **Potential issues:**
  - Unbounded growth if high-frequency events are accidentally logged (e.g. per audio chunk instead of lifecycle events).
  - Inconsistent or ad-hoc `properties` keys if not coordinated between widget and backend.
- **Mitigations:**
  - Design doc (AS-WIDGET-2-2) specifies **sparse, lifecycle-based** event collection:
    - One `widget_load` per widget lifecycle.
    - At most one `mic_click` per logical session.
    - One `session_start` and one `session_end` per session.
    - Error events only when an error/timeout actually occurs.
  - Future changes should extend the **JSON payload** (`properties`) rather than introducing high-frequency event types.
- **Rollback plan:**
  - If needed, drop or truncate `AskbWidgetAnalyticsEvent` using a follow-up migration.
  - Application code that writes analytics events can be safely disabled without affecting core voice/WS behavior.

## Diff SQL (`check_this.sql`)

Generated via:

```bash
cd packages/database
npx dotenv -e .env.development -- sh -lc '
  npx prisma migrate diff \
    --from-schema-datamodel prisma/schema.prisma \
    --to-migrations prisma/migrations \
    --shadow-database-url "$SHADOW_DATABASE_URL" \
    --script > prisma/check_this.sql
'
```

- File: `packages/database/prisma/check_this.sql`
- At the time of this notice, the diff file shows:
  - `-- This is an empty migration.`
- This is expected **after** applying `20260311122224_add_askb_widget_analytics_event`, and confirms that:
  - `schema.prisma` and `prisma/migrations` (including the new table) are in sync.
*** End Patch***}"/>
