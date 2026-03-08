# Design: AS-WIDGET-2-8 – Embeddable Voice Forms for Data Collection

**Version:** v0.2.0  
**Status:** ✅ Feature complete (v0.2.0)  
**Last updated:** 2026-03-08

---

## Summary

AS-WIDGET-2-8 adds **voice-powered form filling** to the Askable embeddable widget. The widget attaches to a host form via `data-form-id`, discovers its fields, and sends that schema to the backend. The agent has two tools: **update_form_field(fieldName, value)** (called as soon as it has each value, so the form fills live) and **submit_form()** (called when all required fields are collected). The backend sends **form_field_update** and **form_submit** intents to the client; the widget updates fields in real time and submits the form when requested.

---

## Considerations

- **Form discovery:** The widget runs in the host page and can read the form DOM (e.g. by `data-form-id` or form id). Field names are taken from `name` attributes; type/label can be inferred from `input type`, `label` association, or `data-*` attributes.
- **Single tool vs batch:** One tool `update_form_field(fieldName, value)` is required so the agent updates the form as soon as each piece of data is collected, giving real-time feedback. A batch "submit all fields" would only update at the end.
- **Intent channel:** The existing intent channel (e.g. `display-url`) is reused: server sends `{ type: 'intent', intent: 'form_field_update', payload: { fieldName, value } }` and the widget updates the corresponding input in the host form.
- **Session vs first message:** Form fields are passed at session creation (POST /api/voice/proxy) so the WebSocket session is created with the correct tool and system prompt; no need for a separate "init" message after connect.
- **Multi-tenancy:** Form fields are per-session (widget sends them with the proxy request); no schema stored in DB for this feature. Agent config (e.g. collectDataEnabled) is unchanged; form mode is orthogonal and triggered by presence of formFields.

---

## Design choice and rationale

**Chosen approach:**

1. **Widget:** `data-form-id` (or selector) identifies the form. On init, the widget finds the form in the host document, extracts a list of fields (name, type, label) and sends `formFields` in the POST body to `/api/voice/proxy`. No separate WebSocket message for schema.
2. **Backend:** Proxy stores `formFields` in session; when the website WebSocket handler loads the session, if `formFields` is present, the Gemini connection is set up with one tool: `update_form_field(fieldName: string, value: string)`, and a system prompt fragment instructing the agent to collect each listed field and call this tool as soon as it has a value for that field.
3. **Tool execution:** When the agent calls `update_form_field`, the website handler sends an intent message to the client: `form_field_update` with `{ fieldName, value }`, then returns success to Gemini.
4. **Widget handling:** On `form_field_update`, the widget sets the matching input’s value. On **form_submit**, the widget calls `form.requestSubmit()` so the form’s normal submit handler (and validation) runs. The agent is instructed to call `submit_form` once after it has collected all required fields and updated them via `update_form_field`.

This reuses the intent pipeline and avoids storing form schema in the database while making the form context available at session start.
