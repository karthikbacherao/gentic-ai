# Feature Notification: AS-WIDGET-2-2 – Basic Widget Analytics (v0.2.0)

## Summary

We’ve added **built-in analytics for the Askable voice widget**, giving teams clear visibility into how visitors engage with both the website widget and phone-call flows. The new analytics layer tracks key lifecycle events such as widget loads, mic clicks, sessions started and completed, and important error scenarios, so product and sales teams can understand engagement and identify friction points without additional tagging work.

This release focuses on **lightweight, high-signal metrics** rather than noisy clickstream data, making it easy to answer practical questions like “how many visitors are actually starting conversations?” and “where are we losing people in the journey?” across both web and telephony channels.

## What’s included

- **Core usage tracking**
  - Widget loads: how often the voice widget is actually visible and ready to use.
  - First mic click: how many visitors convert from seeing the widget to actively engaging.
  - Session start: when a real conversation begins, tied to tenant and agent configuration.
- **Completion & outcome tracking**
  - Session completion events from both the website voice proxy and Exotel phone flows.
  - High-level **resolution statuses** (e.g. completed, no-response, max-duration, voicemail) to distinguish healthy conversations from drop-offs or timeouts.
- **Error & reliability insights**
  - Connection errors and timeouts, captured with enough context to see patterns by tenant or deployment.
  - Clear separation between “can’t connect” issues and normal user behavior (e.g. hanging up early).
- **Multi-channel coverage**
  - A single analytics model that covers:
    - **Website widget sessions** (askable-ws and embed variants).
    - **Phone call sessions** via Exotel, mapped back to the same feature.

## Customer value and use cases

- **Sales & marketing visibility**
  - See how many visitors actually start voice conversations from the widget.
  - Understand where in the funnel drop-offs occur (no mic click, no response, connection issues).
  - Compare engagement between different sites, campaigns, or widget placements.
- **Success & operations**
  - Quickly identify tenants that are seeing unusual timeout or error patterns.
  - Distinguish genuine customer no-shows from technical problems in voice or telephony.
- **Product & CX optimization**
  - Use analytics to inform widget placement, wording, and follow-up journeys.
  - Measure the impact of new flows (e.g. lead forms, e‑commerce journeys, handoff flows) on completion rates.

## Suggested positioning (for DEV / GTM)

- “**Out-of-the-box analytics for Askable voice**” – no extra tracking scripts or manual events required.
- “**Full-funnel view** from widget load to call completion” – across web and phone channels.
- “**Actionable, high-signal events** instead of raw click noise” – focused on loads, starts, completions, and meaningful errors.

## Example release-notification payload (curl)

Use this as a starting point when calling the release-notification API from Askable:

```bash
curl -X POST "https://localhost:3000/api/release-notification/feature" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $RELEASE_NOTIFICATION_API_KEY" \
  -d '{
    "featureIdOrName": "AS-WIDGET-2-2 – Basic Widget Analytics",
    "version": "v0.2.0",
    "featureSummary": "Adds built-in analytics for the Askable voice widget and phone-call flows, tracking how often visitors see the widget, start conversations, complete sessions, or drop off due to timeouts and errors.",
    "deliverables": [
      "Tenant-scoped widget and call analytics events",
      "Lifecycle tracking for widget loads, mic clicks, sessions started and completed",
      "Resolution statuses for completed, no-response, timeout, and voicemail outcomes",
      "Lightweight event ingestion API for future dashboards and reporting"
    ],
    "codePaths": [
      "askable-widget voice analytics backend and widget integration"
    ],
    "followUps": [
      "Expose basic widget analytics in the Askable dashboard",
      "Add pre-built reports for conversion and drop-off by tenant",
      "Refine resolution statuses based on early customer usage"
    ]
  }'
```

This message is intentionally **customer-friendly and sales-oriented**: it focuses on engagement insights, funnel visibility, and reliability, without mentioning internal file names, modules, or technical implementation details.

