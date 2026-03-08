# Docs update: Embed Voice Forms in widget-docs

**To:** DEV EMAIL group  
**Subject:** [Docs] Embed Voice Forms section added to askable-widget-docs – v0.2.0

---

## Summary

The **Embed Voice Forms** feature (AS-WIDGET-2-8) is now documented in the public widget docs. Developers can use the new section to integrate voice-powered form filling on their sites.

## What was added

- **apps/askable-widget-docs/README.md**
  - New section **Embed Voice Forms** covering:
    - How it works (form attachment, field discovery, live fill via `update_form_field`, submit via `submit_form`)
    - Form requirements (form `id` or `data-form-id`, input `name`, optional labels)
    - Script tag setup with `data-form-id` and embed mode
    - Programmatic setup with `formId`
    - Behavior summary (field discovery, live fill, submit, uncontrolled inputs)
    - Best practices (uncontrolled fields, reading values on submit, simple field names)
  - **Configuration table:** `data-form-id` attribute with description and link to the section
  - **API Reference:** `formId` added to `AskableWidgetConfig`

## Where to read

- In repo: **apps/askable-widget-docs/README.md** → section **Embed Voice Forms**
- Feature design: **rlse/v0.2.0/design-docs/as-widget-2-8-design.md**
- Feature complete notification: **rlse/v0.2.0/notifications/feature-as-widget-2-8-voice-forms-dev-notification.md**

## Follow-ups

- Share the widget-docs link (or README) with anyone integrating the voice form widget.
- When publishing docs externally, ensure the Embed Voice Forms section is included.

---

## Dev notification curl

Run from the askable app (or use the correct base URL). If `RELEASE_NOTIFICATION_API_KEY` is set, add: `-H "x-api-key: $RELEASE_NOTIFICATION_API_KEY"`.

```bash
curl -X POST "https://localhost:3000/api/release-notification/feature" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $RELEASE_NOTIFICATION_API_KEY" \
  -d '{
    "featureIdOrName": "Embed Voice Forms (docs)",
    "version": "v0.2.0",
    "featureSummary": "Embed Voice Forms is now documented in askable-widget-docs. The new README section covers data-form-id, form requirements, script and programmatic setup, live fill and submit_form behavior, and best practices so developers can integrate voice-powered form filling on their sites.",
    "deliverables": [
      "New Embed Voice Forms section in apps/askable-widget-docs/README.md",
      "data-form-id in configuration table and formId in API reference",
      "Documentation for form requirements, script/programmatic setup, and best practices"
    ],
    "followUps": [
      "Share widget-docs link with anyone integrating the voice form widget",
      "Include Embed Voice Forms section when publishing docs externally"
    ]
  }'
```

---

**Release:** v0.2.0
