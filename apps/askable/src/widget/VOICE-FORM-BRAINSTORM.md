# Voice-Driven Form: Brainstorm

## Goal

Use the embed widget so that:

1. **Auto-fill a form** – As the user speaks, the agent collects details (e.g. name, email, company) and those values are written into form fields on the page.
2. **Live updates** – The form reflects what the agent has captured in real time (user sees fields populate as they talk).
3. **Submit on confirmation** – When the user confirms completion (e.g. “yes, submit” or “I’m done”), the agent triggers form submission on the page.

So: **agent ↔ conversation**, **page ↔ form**. The widget (and/or backend) is the bridge between “what was said” and “what’s in the form / when to submit.”

---

## Options for Implementation

### Option 1: Widget-emitted custom events

**Idea:** The widget (or a thin layer around the voice pipeline) decides when a “form field” or “submit” happened and dispatches DOM events. The page listens and updates the form / submits.

**Flow:**

- Agent (or backend) returns something that can be interpreted as “field X = value Y” (e.g. structured JSON in the stream, or the widget parses transcript).
- Widget dispatches `askable-embed-form-update` with `{ field: 'email', value: 'x@y.com' }`.
- Page listener updates form state (e.g. `setEmail(value)`).
- When user confirms completion, backend or widget sends a “form complete” signal; widget dispatches `askable-embed-form-submit`; page handler calls the form’s submit (e.g. `formRef.current.requestSubmit()` or your existing submit handler).

**Pros:** Loose coupling, standard DOM events, any stack can listen.  
**Cons:** You still need a clear source of “field/value” and “ready to submit” (backend or client-side parsing).

---

### Option 2: Callback API on the widget

**Idea:** The page registers a form handler with the widget (e.g. `AskableEmbed.setFormHandler({ onFieldUpdate, onSubmit })`). The widget calls these when it receives structured updates or a submit signal.

**Flow:**

- Page: `AskableEmbed.setFormHandler({ onFieldUpdate: (field, value) => setFormState(...), onSubmit: () => formRef.current.requestSubmit() })`.
- Widget (or backend) produces structured updates; widget calls `onFieldUpdate(field, value)`.
- On “user confirmed submit”, widget calls `onSubmit()`.

**Pros:** Explicit contract, easy to type in TS, single place to wire form behavior.  
**Cons:** Widget must support this API; need to define lifecycle (when to register, when to clear).

---

### Option 3: Backend-driven structured stream

**Idea:** The **backend** (voice pipeline / agent) is the single source of truth. It extracts form fields from the conversation and sends “form update” and “form submit” messages over the existing channel (e.g. WebSocket) alongside audio/text.

**Flow:**

- User says “my email is john@example.com”. Backend (or a small middleware) emits e.g. `{ type: 'form_update', field: 'email', value: 'john@example.com' }` in the stream.
- Widget receives these messages and either dispatches events (Option 1) or calls the callback (Option 2).
- When user says “yes, submit” (or similar), backend emits `{ type: 'form_submit' }`; widget relays to page; page submits the form.

**Pros:** One place for NLU and extraction; works the same for any client (web, future clients).  
**Cons:** Backend and protocol must support these message types.

---

### Option 4: Shared state / context (React-only)

**Idea:** Form and “widget wrapper” live in the same React tree and share state (context or store). Widget wrapper gets updates (from WebSocket or events) and writes into that state; form reads it. Submit is an action in that same state or a callback.

**Flow:**

- Shared context: `{ formData, setFormField, submitForm }`.
- Widget wrapper (React component that talks to the embed widget or WebSocket) receives “field/value” and “submit” from backend/widget, calls `setFormField(field, value)` and `submitForm()`.
- Form is a normal controlled form using `formData`.

**Pros:** Simple mentally if everything is React and in one tree.  
**Cons:** Embed widget today is vanilla/Shadow DOM; you still need a bridge (events or callbacks) from widget → React. So this is “how the page handles updates” rather than “how the widget talks to the page.”

---

## Recommended approach

**Use a combination of Option 3 + Option 1 or 2:**

1. **Backend as source of truth (Option 3)**  
   - Backend (or middleware in the voice pipeline) is responsible for:
     - Extracting “form field” updates from the conversation (e.g. name, email, company).
     - Detecting “user confirmed completion” and deciding when it’s safe to submit.
   - Backend sends structured messages over the **existing** channel (e.g. WebSocket used by the embed widget), e.g.:
     - `{ type: 'form_update', field: string, value: string }`
     - `{ type: 'form_submit' }` (and optionally a payload if you want backend to validate before submit).

2. **Widget as relay**  
   - The embed widget already has a connection to the backend. When it receives `form_update` / `form_submit`, it:
     - **Either** dispatches custom events (Option 1): `askable-embed-form-update`, `askable-embed-form-submit`,  
     - **Or** calls a registered callback (Option 2): `onFieldUpdate(field, value)`, `onSubmit()`.  
   - Recommendation: support **both** (events + optional callback) so the page can choose: “demo-landing” can use a callback for type safety and direct ref to the form; other integrators can use events.

3. **Page / form**  
   - **Updates:** Listener or callback updates React state (or DOM) for the form fields so the form auto-fills and shows updates as the user speaks.  
   - **Submit:** On `form_submit` (event or callback), the page programmatically submits the form (e.g. `formRef.current.requestSubmit()` or call the same handler you use for the “Request a Demo” button). No need for the agent to “see” the form; it only triggers the submit.

4. **Optional: form schema in config**  
   - So the backend and widget know which fields exist, you can add optional config (e.g. `data-form-fields="name,email,company"` or a JSON schema). Backend can then limit extraction to those fields and the widget can validate/forward only those. Not required for an MVP.

---

## Summary

| Layer        | Responsibility |
|-------------|----------------|
| **Backend** | Extract form fields from conversation; send `form_update` and `form_submit` on the existing stream. |
| **Widget**  | Receive those messages; relay to page via custom events and/or registered callback. |
| **Page**    | Listen for updates → set form state; on submit event/callback → submit the form. |

**Recommended:** Backend-driven structured updates (Option 3) + widget relay via events and/or callback (Option 1 + 2). Form stays a normal form; the agent only provides data and the “submit” trigger.
