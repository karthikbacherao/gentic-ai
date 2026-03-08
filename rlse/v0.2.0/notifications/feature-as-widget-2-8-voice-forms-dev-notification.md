# Feature complete: AS-WIDGET-2-8 — Embeddable Voice Forms for Data Collection

**To:** DEV EMAIL group  
**Subject:** [Feature complete] AS-WIDGET-2-8 Embeddable Voice Forms – v0.2.0

---

## Feature summary

Voice-powered form filling is now available in the embeddable widget. Site owners can attach the widget to any form using `data-form-id`; the widget discovers the form’s fields, and the agent collects each value by voice and fills the form live, field by field, as the user speaks.

## What was implemented

- **Form attachment:** The widget accepts `data-form-id` (or a CSS selector) to bind to a host form. On load, it discovers input/select/textarea fields (name, type, label, required) from the form and sends this schema to the backend.
- **Single tool:** The agent has one tool, `update_form_field(fieldName, value)`, which it is instructed to call as soon as it has a value for each field—no batching. This keeps the form updating in real time.
- **Intent channel:** When the agent calls the tool, the server sends a `form_field_update` intent to the widget; the widget updates the corresponding form field in the host page so the form fills live.
- **Design:** Documented in `rlse/v0.2.0/design-docs/as-widget-2-8-design.md`.

## Release

This feature is part of the v0.2.0 release.

## Follow-ups

- Deploy to staging and test with a page that includes a form and the widget script with `data-form-id`.
- Ensure the agent’s system prompt works well for the form’s fields (the backend injects voice-form instructions when form fields are present).

---

## Feature notification curl (customer-oriented)

Run from the askable app (or use the correct base URL). If `RELEASE_NOTIFICATION_API_KEY` is set, add: `-H "x-api-key: $RELEASE_NOTIFICATION_API_KEY"`.

```bash
curl -X POST "https://localhost:3000/api/release-notification/feature" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $RELEASE_NOTIFICATION_API_KEY" \
  -d '{
    "featureIdOrName": "Embeddable Voice Forms",
    "version": "v0.2.0",
    "featureSummary": "You can now let visitors fill forms by voice. Add the Askable widget to any page with a form, link it using data-form-id, and the voice agent will collect each field from the conversation and update the form in real time—so users see their answers appear as they speak.",
    "deliverables": [
      "Widget attaches to a host form via data-form-id",
      "Form fields are discovered and sent to the agent so it knows what to collect",
      "One tool call per field so the form fills live as the user speaks",
      "Form field updates sent to the widget via form_field_update intent"
    ],
    "followUps": [
      "Deploy to staging and test voice form on a page with a contact or lead form",
      "Tune agent prompts for your form fields if needed"
    ]
  }'
```
