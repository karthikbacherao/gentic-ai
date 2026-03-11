# Design: AS-WIDGET-2-2 – Basic Widget Analytics

**Version:** v0.2.0  
**Last updated:** 2026-03-11

---

## Summary

This design introduces a **widget-level analytics event table** to track Askable widget usage and errors (loads, mic clicks, sessions started/ended, connection issues) in a multi-tenant, extensible way. Rather than overloading existing aggregate analytics tables, we add a **flexible, event-oriented schema** that lives in the Askable (`Ask*`) namespace and can later be aggregated into higher-level analytics views or dashboards. The goal is to support the “basic widget analytics” feature for `askable-ws` and embed widgets with minimal performance overhead and clear future growth paths.

---

## Considerations

- **Scope of AS-WIDGET-2-2 (from askable-widget.md)**  
  - Track **core widget usage**: widget load, mic button clicks, conversation/session start and end.  
  - Track **key error events**: connection failures, timeouts, audio capture failures.  
  - Focus on **askable-ws** and embed widgets; not building a full observability/performance system (that’s AS-WIDGET-2-1 / AS-OBS-*).

- **Existing schema patterns (Ask* namespace only)**
  - `AskbWebsite`, `AskbAgent`, `AskbSettings`, etc.: multi-tenant Askable entities keyed by `tenantId`/`userId`.  
  - Askable event-style and config tables (`AskbDiscoveredUrl`, `AskbDocument`, etc.) that use `tenantId`, `userId`, and `Json` payloads for flexible metadata.

- **What we need for widget analytics**
  - **Event-level tracking** of widget interactions and errors from the frontend, with the ability to:
    - Filter by **tenant/website**, **agent**, **conversation/session**, and **event type**.
    - Capture **context** (page URL, referrer, device, browser, error details, connection timings) without schema churn.
  - A schema that supports:
    - “Basic” reporting (counts per day/tenant/agent, funnels like load → mic click → session start).
    - Future **aggregation** into dashboards or into `WAAnalytics` without data migration.

- **Multi-tenancy & ownership**
  - All new analytics must be **tenant-aware** and, where possible, **user-aware**, consistent with existing Askable (`Ask*`) patterns:
    - `tenantId` identifies the website/app/tenant (e.g. Askable website or agent tenant).
    - `userId` identifies the owning Askable user (e.g. the user who owns the website/agent).
  - For shared/global use cases (internal demo, global configs), we can use descriptive tenant IDs like `genticGlobalConfig` or `askable-demo`.

- **Performance & volume**
  - Widget events can be relatively high-volume (every load/mic click) but are still “basic analytics” for now:
    - Design must be **append-only**, simple indexed writes, no heavyweight joins during ingestion.
    - Reads can tolerate some aggregation work (e.g. GROUP BY) for initial dashboards; more advanced aggregation can be added later.

- **Privacy & compliance**
  - The table should **not store PII** directly (e.g. avoid raw emails, phone numbers, free-form text).  
  - Page URLs, referrers, and device information are stored in a `Json` column and must align with privacy policy; anonymization or truncation can be handled at the service layer.
  - Geo / device info should be optional and, when present, should come from existing geo/device detection utilities rather than bespoke fields.

- **Alternatives considered**
  1. **Reuse existing Ask* tables only (no new table)**  
     - Pros: no schema change, reuse existing infrastructure.  
     - Cons: current Ask* tables are not designed for raw clickstream-style events with rich context. Would require overloading existing schemas and make debugging specific sessions harder.
  2. **Extend an existing Ask* table to also store raw events (extra JSON columns / eventType)**  
     - Pros: centralizes more data in one table.  
     - Cons: mixes **event-level data** and other responsibilities in one place, complicating queries and lifecycle policies; risk of schema bloat and unclear semantics.
  3. **Introduce a dedicated Ask*-namespaced widget event table**  
     - Pros: clean separation, flexible schema via `Json` for event payloads, natural alignment with existing Ask* patterns.  
     - Cons: new table to manage and seed, plus an extra moving part for future dashboards.

---

## Design choice and rationale

### Chosen approach

We will implement a **new event-style table** for widget analytics, `AskbWidgetAnalyticsEvent`, in the Askable (`Ask*`) namespace, following existing Ask* patterns and designed for multi-tenancy and future aggregation.

**New model (proposed Prisma schema)**

```prisma
/// AskbWidgetAnalyticsEvent: Raw widget usage and error events
/// Tracks per-event analytics for Askable widgets (askable-ws, embed, forms)
/// with multi-tenant support and flexible JSON payload for context.
model AskbWidgetAnalyticsEvent {
  id            String   @id @default(cuid())

  /// Multi-tenancy: tenant and owner
  tenantId      String   // Tenant identifier (website/app, Askable tenant)
  userId        String   // Owning user (e.g. main User.id)

  /// Widget + session context
  askbAgentId   String?  // Optional reference to an Askable agent/config (e.g. AskbAgent.id)
  sessionId     String?  // Widget-side session/client identifier
  widgetType    String   // e.g. 'askable-ws', 'askable-ws-embed', 'askable-ws-form'

  /// Event info
  eventType     String   // 'widget_load', 'mic_click', 'session_start', 'session_end', 'connection_error', 'connection_timeout', 'audio_error', etc.
  timestamp     DateTime @default(now())

  /// Flexible payload with event-specific properties:
  /// - pageUrl, referrer, userAgent, device info
  /// - language, agent/site identifiers
  /// - connection timings (e.g. connectionStartMs, connectionEstablishedMs)
  /// - errorCode, errorMessage, errorStack (sanitized)
  /// - custom dimensions for future dashboards
  properties    Json?

  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  // Relations and indexes will follow Ask* conventions (e.g. tenantId/userId/askbAgentId indexes)
  @@index([tenantId])
  @@index([userId])
  @@index([askbAgentId])
  @@index([eventType, timestamp])
  @@index([widgetType, timestamp])
}
```

> Exact field and index names can be tweaked during implementation to match evolving conventions, but the structure (multi-tenant, eventType, flexible JSON payload, Ask*-scoped relations) is the core design choice.

### How this maps to AS-WIDGET-2-2 requirements

- **Widget loads**  
  - On widget initialization / first render, frontend sends **exactly one** `widget_load` event per widget lifecycle (with `widgetType`, `pageUrl`, `referrer`, `language`, etc.).  
  - Backend maps this to `tenantId`/`userId` and writes a single `AskbWidgetAnalyticsEvent` row for the load.

- **Mic clicks**  
  - For each logical session, we record **at most one** `mic_click` event (the first mic button press) with context; this avoids high-volume clickstream noise while still enabling basic conversion funnels.

- **Sessions started/ended**  
  - When a conversation/session starts, backend generates or receives a `sessionId` and writes **one** `session_start` event for that session.  
  - On session completion/timeout, exactly **one** `session_end` event is recorded with duration and outcome in `properties`.  
  - The `session_end.properties` payload is designed to be extendable and should include structured completion status fields such as:
    - `resolutionStatus` (e.g. `"resolved"`, `"escalated"`, `"abandoned"`, `"timeout"`)  
    - `dataCollected` (JSON summary of key data captured during the session, such as lead/contact fields or form data)  
    - Additional keys as needed for future flows (e.g. `escalationReason`, `handoffTarget`).

- **Key error events (connection, audio, timeouts)**  
  - Connection failures/timeouts → `connection_error` / `connection_timeout` with detailed `properties` (error codes, `retryAttempt`, `connectionElapsedMs`).  
  - Audio capture issues → `audio_error` with device/browser details.  
  - Error events are emitted **only when an error occurs** (no periodic/error-free heartbeats) to keep volume predictable.

- **Multi-tenancy & joins**  
  - `tenantId` and `userId` allow queries **per tenant** and **per owner** across all widget instances.  
  - Optional Ask*-scoped IDs (e.g. `askbAgentId`) enable joins to Askable entities used by the widget.  
  - `widgetType` and `eventType` support dashboards like:
    - “Mic clicks per 1,000 widget loads for `askable-ws-embed` last 7 days.”  
    - “Connection timeout rate per tenant for `askable-ws`.”

> Event collection is intentionally **sparse and lifecycle-based**: one event on widget load, one on session start, one on session completion, and additional events only when specific error conditions occur. Future extensions should preserve this pattern by enriching the `properties` JSON (for example, adding more detailed `resolutionStatus` variants or additional completion metadata like `dataCollected`) rather than emitting high-frequency events.

### Relationship to existing Ask* tables

- `WidgetAnalyticsEvent` is **separate and focused on widget UX and connection events** within the Askable (`Ask*`) schema.
- Existing Ask* tables (e.g. `AskbWebsite`, `AskbAgent`, `AskbSettings`) remain the source of truth for configuration and content, while `WidgetAnalyticsEvent` provides the raw event stream that can be:
  - Queried directly for basic analytics and funnels.
  - Aggregated into derived Ask*-scoped metrics or dashboard views in follow-up work if needed.

---

## Example questions this enables

With `AskbWidgetAnalyticsEvent` in place, Askable teams can answer questions such as:

1. **Per-tenant usage**  
   - How many **widget loads**, **mic clicks**, and **sessions started** did a given tenant (website) see over the last day/week/month?

2. **Conversion from load → mic → session**  
   - For a specific tenant or agent, what percentage of **widget loads** lead to at least one **mic_click**, and what percentage of those become a **session_start**?

3. **Error and timeout rates by tenant/agent**  
   - For a given Askable agent/config or tenant, what is the rate of **connection_error** and **connection_timeout** events per 1,000 sessions, and how is that trending over time?

4. **Performance by widget type and environment**  
   - For `askable-ws` vs `askable-ws-embed`, what is the **distribution of connection establishment times** (from properties like `connectionElapsedMs`) across different browsers/devices?

5. **Session quality and drop-off**  
   - How many sessions end quickly (e.g. under N seconds) vs complete normally for a given agent or tenant, based on `session_start` and `session_end` events and their properties?

6. **Impact of deployments or config changes**  
   - Before and after a deployment or configuration change, how did key metrics (load counts, mic-click conversion, error/timeout rates) change for a specific tenant or group of tenants?

7. **Page-level engagement**  
   - On which pages or URL patterns (from `properties.pageUrl`) are widgets most frequently used, and how does engagement differ between those pages?

8. **Device and browser breakdown**  
   - What share of widget interactions comes from mobile vs desktop, and from which browsers, using device/user-agent info in `properties`?

9. **Form/embed-specific behavior**  
   - For embed/form widgets, how often do users complete a full voice session vs abandoning after one or two mic clicks?

10. **Global health monitoring (basic)**  
    - Across all tenants, what is the baseline rate of connection errors/timeouts, and are there any outlier tenants or agents with significantly higher failure rates?

These questions can be implemented initially via direct SQL/Prisma queries over `AskbWidgetAnalyticsEvent`, and later surfaced in dashboards or aggregated into Ask*-scoped metrics/views as needed.

---

## Rationale vs alternatives

- **Why not just re-use `WAAnalytics`?**
  - AS-WIDGET-2-2 explicitly needs **event-level** visibility (e.g. track specific error events, understand sequences like load → mic click → connection error).  
  - `WAAnalytics` is optimized for numeric metrics, not rich event payloads, and mixing both would complicate schema and queries.

- **Why a single event table instead of many specialized tables?**
  - A unified `WidgetAnalyticsEvent` table:
    - Keeps writes simple and uniform (one ingestion path).
    - Avoids schema churn for each new event type; `eventType` + `properties` is enough for most early needs.
    - Follows established patterns (e.g. logging or event-sourcing style) and can be rotated/archived if needed.

- **Future extensibility**
  - AS-WIDGET-2-1 (Performance Monitoring) and AS-WIDGET-3-* (dashboards, SDK) can:
    - Reuse `WidgetAnalyticsEvent` as a source of truth.
    - Add additional indexes (e.g. on specific `properties` keys via computed materializations if necessary).
    - Feed higher-level metrics into `WAAnalytics` and dashboard tables/pages without changing this core event schema.

