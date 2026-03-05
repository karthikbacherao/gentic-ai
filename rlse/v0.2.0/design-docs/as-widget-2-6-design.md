# Design: AS-WIDGET-2-6 – Embeddable Voice Widget

**Version:** v0.2.0  
**Last updated:** 2026-03-05

---

## Summary

AS-WIDGET-2-6 introduces an **embed mode** for the Askable WebSocket widget so marketing and product pages can host a one-click voice CTA **inline** in the layout (e.g. demo landing sections) instead of relying only on a floating corner widget. The design reuses the existing `askable-ws` bundle, voice pipeline, and mic/panel UI, adding configuration options (`data-embed`, `data-embed-container`, size/label, etc.) to control inline mounting and behavior. This avoids duplicating the voice stack while giving us a clear path to an optional smaller embed-only bundle in the future.

---

## Considerations

- **Single bundle vs separate embed bundle**
  - Single bundle (`askable-ws.js`) with an `embed` mode flag is simpler to ship and avoids loading two different widget bundles on the same site.
  - A separate `askable-embed.js` bundle can be smaller by omitting floating/scroll logic, but adds build complexity and increases the risk of double-loading if both variants appear on a page.
- **Scroll behavior**
  - Floating mode relies on scroll-based show/hide and a 10s timer when the user has already scrolled, to keep the corner CTA subtle.
  - In embed mode, scroll-based hide/show is undesirable; the CTA should remain visible inside its host layout.
- **Accessibility and configuration**
  - The embed CTA must expose clear ARIA labeling and support size presets so it fits visually with different host sections (cards, sidebars, hero CTAs).
  - Configuration should be script-tag–driven (data attributes) to keep integration simple for non-React sites.
- **Performance**
  - Reusing `askable-ws` means embed mode carries some floating-specific code (scroll detection, position handling) even when unused.
  - An optional second entry point can be introduced later if bundle size pressure grows, but is not strictly required for v0.2.0.

---

## Design choice and rationale

**Chosen approach:** Extend the existing `askable-ws` widget with an **embed mode** driven by script-tag data attributes, keeping the same voice pipeline and UI while varying only mount target and scroll behavior.

- This keeps **one primary code path** and leverages the existing tested WebSocket/audio stack.
- Integration for marketing pages remains **simple**: add `data-embed="true"` and `data-embed-container="#selector"` on the script tag, plus standard siteId/api/language attributes.
- The design leaves room for a future `askable-embed.js` build that tree-shakes floating/scroll-specific code if we need a smaller bundle, without changing the public config surface.

---

## Detailed plan (from original embed widget plan)

This section is adapted from the original `apps/askable/src/widget/EMBED-WIDGET-PLAN.md` and kept here as the canonical design for AS-WIDGET-2-6.

### 1. Purpose

Implement **embed mode** for in-page placement (e.g. demo landing CTA, product pages, help sections). In embed mode, the widget:

- Renders **inside a host-provided container** (no fixed floating button).
- Is **configuration-first**: all behavior and appearance driven by config / data attributes.
- Can **optionally auto-open or auto-start** a session (e.g. when user clicks an in-page “Try voice” button).
- Stays **small and focused** for embedding (single mic button + minimal UI by default).

### 2. Implementation Approach: Reuse askable-ws with Embed Config

**Recommended:** Reuse the existing **askable-ws** widget and add an **embed mode** via config instead of building a separate widget. The same voice pipeline and mic/panel UI are used; only hosting and behavior differ.

| Aspect | Floating mode (current) | Embed mode (config) |
|--------|--------------------------|----------------------|
| **Mount target** | Creates fixed div on `document.body` | Mounts inside host-provided container (selector or sibling of script tag) |
| **Layout** | `position: fixed`, corner (e.g. bottom-right) | Normal block inside container; inline in page layout |
| **Scroll behavior** | Scroll-based show/hide; 10s hide timer if user already scrolled | Skip scroll logic; widget always visible in place |
| **Voice pipeline** | WebSocket, proxy, resampling, playback | **Same** – no change |
| **UI** | Mic button + panel (React, Shadow DOM) | **Same** component; panel can open inline below mic |
| **Auto-open / auto-start** | Not supported | Optional: `data-auto-open`, `data-auto-start` trigger existing “mic click” flow |

**What to add in askable-ws:**

- **Config:** e.g. `data-embed="true"` and `data-embed-container="#selector"`. If embed=true, resolve container (selector or `"auto"` = create sibling after script), create host element *inside* that container, and do not apply `position: fixed`.
- **Scroll:** If embed=true, skip `initScrollDetection()` (or no-op); widget is always visible.
- **Optional:** `data-auto-open` / `data-auto-start` so the widget can call the existing mic-click path when ready (with user gesture if required by browser).

**Tradeoff:**

- **One bundle (askable-ws.js):** Embed mode is a branch in the same bundle. Embed users still load floating + scroll code; payload is slightly larger. Simplest to ship and maintain.
- **Smaller embed bundle (optional):** A second build (e.g. `askable-embed.js` or askable-ws with embed-only entry) that tree-shakes or excludes floating/scroll code yields a smaller payload for embed-only pages. Adds build and maintenance (two entry points, shared module).

**Alternative:** A fully separate `askable-embed.js` widget (new entry point, no floating code) is possible for minimal bundle size; then shared voice logic should live in a common module used by both askable-ws and askable-embed. The plan below supports either “extend askable-ws” or “separate bundle with shared module.”

### 3. Configuration (Config / Data Attributes)

When using **askable-ws.js in embed mode** (or a future `askable-embed.js`), script-tag configuration:

| Option | Data attribute | Type | Default | Description |
|--------|----------------|------|---------|-------------|
| **Embed mode** | `data-embed` | `"true"` / `"false"` | `"false"` | If `"true"`, mount inline in container; no fixed position, no scroll hide/show. |
| **Container** | `data-embed-container` | CSS selector or `"auto"` | `"auto"` | Where to render (only when embed=true). `"auto"` = create a sibling after the script tag. |
| **Site ID** | `data-site-id` | string | required | Agent/site identifier (same as askable-ws). |
| **API base URL** | `data-api-base-url` | string | `window.location.origin` | Backend base URL for `/api/voice/proxy`. |
| **Language** | `data-language` | string | `"en"` | Initial language (e.g. `en`, `hi`). |
| **Auto-open** | `data-auto-open` | `"true"` / `"false"` | `"false"` | If `true`, show mic/panel and optionally connect on load. |
| **Auto-start** | `data-auto-start` | `"true"` / `"false"` | `"false"` | If `true`, request mic and start session after open (usually with user gesture). |
| **Theme** | `data-theme` | `"light"` / `"dark"` / `"auto"` | `"dark"` | Visual theme for mic and panel. |
| **Size** | `data-size` | `"small"` / `"medium"` / `"large"` | `"medium"` | Mic button and touch target size. |
| **Label** | `data-label` | string | `"Start voice"` | Aria-label and optional visible label for the mic button. |

For embed mode, `data-position` and scroll behavior are ignored; container position is controlled by the host layout.

### 4. Features the Embed Widget Can Support

When **reusing askable-ws in embed mode**, the same mic button and panel component are used; only mount target and scroll behavior change. The following capabilities apply to embed mode (and to a separate embed bundle if built later).

1. **Mic button**
   - Single, accessible mic button (with configurable size and label).
   - Clear states: idle, connecting, listening, speaking, error.
   - Optional short status text next to or below the button (“Click to start”, “Listening…”, “Speaking…”).

2. **Inline container**
   - Renders inside a given DOM node or a generated container next to the script tag.
   - No fixed positioning; fits into existing sections (e.g. CTA card, sidebar).

3. **Auto-open**
   - On load (or when script runs), optionally show the widget and connect WebSocket so the first click only starts recording (no “Connecting…” delay), or show UI without connecting until first click.

4. **Auto-start (with user gesture)**
   - Optional: when user clicks an in-page “Try the voice agent” button, trigger the same action as clicking the embed mic (connect + start recording). Enables “one click from your CTA” to start a session.

5. **Programmatic API**
   - Expose a small API on the script tag or a global (e.g. `window.AskableEmbed.open()`, `.startSession()`, `.close()`) so the host page can wire its own button to “open” or “start” the embed widget.

6. **Events**
   - Emit custom events (e.g. `askable-embed-ready`, `askable-embed-open`, `askable-embed-session-start`, `askable-embed-session-end`, `askable-embed-error`) so the host can track analytics, show UI, or enable/disable other elements.

7. **Theme and size**
   - Support `data-theme` and `data-size` so the embed matches the host page (e.g. light CTA card vs dark footer).

8. **Reuse of existing voice pipeline**
   - When extending askable-ws, the same WebSocket proxy, session flow, and audio pipeline are used (resampling, 16 kHz upload, 24 kHz playback). No separate pipeline; backend and agent config stay unchanged.

9. **Optional minimal panel**
   - Optional compact “panel” (e.g. waveform or status) that expands near the mic when session is active, without turning into a full chat UI (keep embed minimal).

10. **Accessibility**
    - ARIA labels, focus management, and keyboard support (e.g. Enter/Space to start/stop) so the embed works with screen readers and keyboard-only users.

11. **Recommended product URLs and secure redirection (v0.3)**
    - When the main widget supports recommended product URLs and redirects (AS-WIDGET-3-7), embed mode will use the same secure model: allowlist-based validation, server-side redirect proxy, and safe link attributes. No separate embed-specific behavior; security controls apply to both floating and embed modes.

### 5. Implementation Phases

**Primary path: extend askable-ws** (no new widget; add embed mode to existing askable-ws).

1. **Phase 1: Embed config and mount in askable-ws**
   - Read embed config from script tag: `data-embed`, `data-embed-container`, plus existing `data-site-id`, `data-api-base-url`, `data-language`.
   - If `data-embed="true"`: resolve container (selector or `"auto"` = create sibling after script tag); create host element *inside* that container; do **not** apply `position: fixed` (use static/relative so widget is inline).
   - If `data-embed="false"` or absent: keep current behavior (fixed div on `document.body`, existing position logic).

2. **Phase 2: Skip scroll behavior in embed mode**
   - If embed=true, skip `initScrollDetection()` (or make scroll logic a no-op). Widget is always visible in place; no hide-on-scroll, no 10s timer.

3. **Phase 3: Auto-open and optional auto-start**
   - If `data-auto-open="true"`, show widget and optionally pre-connect WebSocket (no recording until user gesture if required by browser).
   - If `data-auto-start="true"` (and optionally combined with a programmatic trigger from host button), call existing “mic click” path on first user interaction (e.g. click on host “Try voice” button).

4. **Phase 4: Programmatic API and events (optional)**
   - Expose `open()`, `startSession()`, `close()` (or equivalent) on the widget instance or via a global (e.g. keyed by container/siteId) so the host page can trigger start from its own button.
   - Dispatch custom events for ready, open, session-start, session-end, error.
   - Document how to get the widget instance (e.g. via `askable-embed-ready` or `askable-ws-ready` event).

5. **Phase 5: Documentation and demo**
   - Document embed mode in ASKABLE-WS-README (or main widget README): script tag with `data-embed="true"`, `data-embed-container`, and other embed data attributes.
   - Demo-landing CTA uses a container; load `askable-ws.js` with `data-embed="true"` and `data-embed-container="#askable-embed-container"` so the widget mounts inline.

**Optional: smaller embed bundle**

- Add a second build (e.g. `askable-embed.js`) that tree-shakes or excludes floating/scroll code so embed-only pages get a smaller payload. Same askable-ws source, embed-only entry; or shared module + thin embed entry.

### 6. Technical Notes

- **Reuse askable-ws:** Preferred approach is to extend askable-ws with embed mode (config + conditional mount/scroll). No new widget; same voice pipeline and UI. One codebase, one bundle (or optional second build for smaller embed payload).
- **Shared code:** If a separate embed bundle is added later, extract shared logic (WebSocket URL fetch, fingerprint, audio resampling, playback) into a module used by both askable-ws and the embed entry to avoid duplication.
- **Bundle size:** With a single askable-ws bundle, embed users load floating + scroll code (slightly larger). For a smaller embed-only payload, add a second build that excludes floating/scroll logic (build-time variant or tree-shaking).
- **SRI / CSP:** If a separate `askable-embed.js` is shipped, add it to SRI generation. Document CSP requirements for the script and `/api/voice/proxy` in README.

### 7. Summary (from original plan)

| Deliverable | Description |
|-------------|-------------|
| **Approach** | **Extend askable-ws** with embed mode (`data-embed`, `data-embed-container`); same voice pipeline and mic/panel UI; conditional mount (inline vs fixed) and skip scroll when embed=true. Optional: separate `askable-embed.js` build for smaller bundle. |
| **Config** | Script-tag data attributes: embed, embed-container, siteId, API URL, language, auto-open, auto-start, theme, size, label. |
| **UI** | Same mic button + panel as askable-ws; inline in container when embed=true. |
| **Features** | Inline container, auto-open, auto-start (with gesture), optional programmatic API/events, theme/size, a11y. |
| **Integration** | Demo-landing uses a container; load askable-ws.js with `data-embed="true"` and `data-embed-container="#askable-embed-container"` so the widget mounts inline. Host “Try the voice agent” button can call widget API to start session in one click (when Phase 4 is done). |

