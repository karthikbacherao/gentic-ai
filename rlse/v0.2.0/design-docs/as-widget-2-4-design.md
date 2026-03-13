## Design: AS-WIDGET-2-4 – Enhanced Customization (askable-ws, minimal v0.2.0 scope)

**Version:** v0.2.0  
**Last updated:** 2026-03-13

---

## Summary

AS-WIDGET-2-4 introduces a **minimal but extensible** customization layer for the **Askable WebSocket widget (`askable-ws.js`)** in v0.2.0. For this release, we focus on safe, low‑risk appearance controls around the existing WebSocket widget: size presets, agent‑driven colors and status texts, and script‑level hints that make it easier to align the floating/embedded widget with tenant branding. The direct Gemini widget (`widget.js`) is **out of scope** for this feature and remains unchanged in v0.2.0.

---

## Considerations

- **Full spec vs. v0.2.0 capacity**
  - The feature spec in `apps/askable/askable-widget.md` describes a broad customization surface: theme system, CSS variables, custom fonts, logos, behavior options, and a shared `theme-system.ts`.
  - Implementing all of that in v0.2.0 would increase risk (cross‑browser styling, new config persistence, dashboard UI) and competes with higher‑priority WS, CSP, and analytics work.
  - The existing WebSocket widget already has several useful hooks:
    - `widgetConfig.color` and `widgetConfig.statusTexts` from agent config.
    - `size` presets (small/medium/large) mapped to button dimensions.
    - Script attributes such as `data-theme`, `data-size`, `data-label`, `data-form-id` (AS-WIDGET-2-6/2-8).

- **Scope alignment: askable-ws only**
  - There are two main widget entrypoints:
    - `askable-ws.js` (WebSocket proxy; this feature’s focus).
    - `widget.js` (direct Gemini client; out of scope).
  - AS-WIDGET-2-4 should:
    - Keep the **WebSocket widget behavior and API shape stable**.
    - Avoid DB/schema changes (no new theme tables).
    - Avoid changing any token or WS server contracts.

- **Future extensibility**
  - Future releases (e.g. AS-WIDGET-3-2 and AS-WIDGET-2-3) are expected to add:
    - A dashboard‑driven theme/config UI for widgets.
    - A richer theming system (CSS variables, fonts, logos, animations).
  - This design therefore:
    - Treats current controls (size, color, status texts, labels) as a **thin layer** over the existing widget, not a full theme engine.
    - Keeps configuration shapes simple so they can be lifted into a more powerful theme system later without breaking existing deployments.

---

## Design choice and rationale

### What we implement in v0.2.0

For **AS-WIDGET-2-4 in v0.2.0**, we focus on the WebSocket widget only:

- **1. Solidify and document askable-ws customization**
  - Rely on the existing mechanisms in `apps/askable/src/widget/askable-ws.tsx`:
    - **Agent‑level widget UI** from backend:
      - `widgetConfig.color` – primary color for mic/button and URL action button.
      - `widgetConfig.statusTexts` – localized/status‑specific text for idle, connecting, listening, speaking, timeout, submitting, done, etc.
    - **Script attributes** on the `<script data-widget-type="ws">` tag:
      - `data-size` → `size?: 'small' | 'medium' | 'large'` (controls mic button diameter).
      - `data-label` → accessible label and textual hint for the mic button.
      - `data-theme`, `data-embed`, `data-embed-container`, `data-form-id` (from previous features) remain as‑is.
  - Ensure the widget:
    - Applies size presets consistently via the existing `micSize` mapping.
    - Uses agent‑config status texts for all internal display states, with safe defaults.
  - Update `apps/askable/askable-widget.md` to explicitly document:
    - Which customization options exist for `askable-ws.js` in v0.2.0 (colors, texts, size, label, embed/form flags).
    - That the direct Gemini widget is not part of AS-WIDGET-2-4.

- **2. Strengthen tests around WebSocket widget customization**
  - Extend unit tests (e.g. `AskableWSWidgetWidgetConfig.test.tsx` and `AskableWSWidgetComponent.test.tsx`) to cover:
    - **Status text resolution**:
      - Defaults (“Click to speak”, “Connecting…”, etc.) when no widgetConfig is present.
      - Overrides from `widgetConfig.statusTexts` for at least idle and connecting states.
    - **Size presets**:
      - `data-size="small"` → smaller mic button than default.
      - `data-size="large"` → larger mic button than default.
      - Verifications can use computed style or CSS text in the Shadow DOM.
  - Keep tests limited to layout and text/attribute behavior; do not change WS protocol tests.

- **3. No new theme engine or `widget.js` changes**
  - We explicitly **do not**:
    - Add a shared `theme-system.ts` in v0.2.0.
    - Add new DB fields/tables for widget themes.
    - Modify `apps/askable/src/widget/widget.ts` (the direct Gemini widget).
  - Richer theming, fonts, logos, animation presets, and dashboard configuration UI remain future work and will reference this design as a baseline for existing behavior.

### Rationale

- **Safety and incremental value**
  - Enterprises immediately benefit from:
    - Better control of color and copy for the WS widget (via agent config).
    - Visual size tuning per page via `data-size` (e.g. smaller on dense layouts, larger on hero CTAs).
  - The implementation is mostly reinforcing and documenting existing behavior rather than introducing large new surfaces, which keeps regression risk low.

- **Clear scoping**
  - By explicitly limiting AS-WIDGET-2-4 to `askable-ws.js`, we avoid churn in the direct Gemini widget and keep this feature tightly aligned with the WebSocket roadmap (embed, forms, analytics).
  - Future work can later extend similar concepts to other bundles if needed, but is not required for v0.2.0 acceptance.

- **Extensibility without lock‑in**
  - Agent‑driven widget UI and simple script attributes are straightforward to:
    - Surface in a future dashboard configuration UI.
    - Map onto a more sophisticated theme object (e.g. “primary color”, “widget size preset”, “status copy”) without breaking existing configs.
  - This keeps AS-WIDGET-2-4 a low‑risk stepping stone towards the more ambitious theming and configuration features on the roadmap.

## Design: AS-WIDGET-2-4 – Enhanced Customization (Minimal v0.2.0 Scope)

**Version:** v0.2.0  
**Last updated:** 2026-03-13

---

## Summary

AS-WIDGET-2-4 introduces a **minimal but extensible** customization layer for Askable widgets in v0.2.0. For this release, we focus on **safe, low‑risk appearance controls** that can be expanded in later versions: script‑level options for **size presets**, a **theme hint**, and **accessible labeling/branding**. The WebSocket widget (`askable-ws.js`) already supports color and status‑text customization from agent config; this design brings the direct Gemini widget (`widget.js`) closer to that model and documents a consistent customization surface without introducing a full theme builder yet.

---

## Considerations

- **Full spec vs. v0.2.0 capacity**
  - The feature spec in `askable-widget.md` describes a large surface: rich theme system, arbitrary CSS variables, custom fonts, logos, advanced behavior options, and a shared `theme-system.ts`.
  - Implementing all of this in v0.2.0 would add risk (more surface area to test across browsers and tenant configs) and overlaps with future v0.3+ work (advanced theming, widget configuration UI).
  - The existing `askable-ws` widget already supports:
    - Color + status text configuration from agent config (`widgetConfig.color` / `statusTexts`).
    - Size presets via `config.size` (wired to mic button pixel size).
    - Script‑level hints (`data-theme`, `data-size`, `data-label`) that are only partially used today.

- **Scope alignment with release**
  - v0.2.0’s primary focus is WS server features, CSP work, analytics, and embed/voice forms. Customization must not destabilize those flows.
  - A minimal pass should:
    - Keep the **WS widget behavior and API shape stable**.
    - Avoid schema or DB changes (no new widget‑theme tables needed).
    - Avoid changes to token / WS APIs.

- **Cross‑widget consistency**
  - There are two main widget entrypoints:
    - `widget.js` (direct Gemini, this file: `apps/askable/src/widget/widget.ts`).
    - `askable-ws.js` (WebSocket proxy: `apps/askable/src/widget/askable-ws.tsx`).
  - Prior to this feature, `askable-ws.js` could be customized via agent config and script attributes, but `widget.js` was largely fixed‑style (single size and color).
  - For v0.2.0, we want both widgets to expose **a comparable minimal configuration surface** via script attributes without forcing a new shared theme engine everywhere.

- **Future extensibility**
  - Later releases (AS-WIDGET-3-2 and friends) will likely introduce:
    - A shared `theme-system.ts` with richer variants and CSS variable mapping.
    - A dashboard widget configuration UI (AS-WIDGET-2-3) to author themes visually.
    - Advanced theming (fonts, logos, animation presets, etc.).
  - This v0.2.0 design therefore:
    - Keeps the **config shape small and additive** (simple string enums and labels).
    - Avoids hard‑coding too many visual decisions that would conflict with a future theme system.

---

## Design choice and rationale

### What we implement in v0.2.0

For **AS-WIDGET-2-4 in v0.2.0**, we implement:

- **1. Minimal script‑level customization for `widget.js`**
  - Extend `WidgetConfig` in `apps/askable/src/widget/widget.ts` with:
    - `theme?: 'light' | 'dark' | 'auto'` – hint for status text/background styling.
    - `size?: 'small' | 'medium' | 'large'` – mapped to concrete mic button sizes.
    - `label?: string` – used for `aria-label` and optional visible branding text.
  - Extend auto‑init script handling to read:
    - `data-theme`, `data-size`, and `data-label` attributes on the `<script>` tag.
  - Update `injectStyles()` to:
    - Compute mic button size from the `size` preset (e.g. 48/64/80 px).
    - Use theme hint via simple host attributes (e.g. light vs. dark friendly status colors) without a full CSS variable system.

- **2. Solidify and document existing customization for `askable-ws.js`**
  - Keep the existing behavior in `apps/askable/src/widget/askable-ws.tsx`:
    - Agent‑driven `widgetConfig.color` and `statusTexts` from backend.
    - Size presets via `config.size` (already wiring to mic button size).
    - Script attributes: `data-theme`, `data-size`, `data-label`, `data-form-id` etc.
  - Add/extend unit tests so that:
    - Size presets actually produce different mic button dimensions in the Shadow DOM.
    - Status texts continue to default correctly and can be overridden by agent config.
  - Update `askable-widget.md` to document these options as the **v0.2.0 customization surface** for WS widget deployments.

- **3. No new global theme engine (for now)**
  - We **do not** introduce a shared `theme-system.ts` or new widget config DB tables in v0.2.0.
  - Theme‑builder UIs, rich CSS variable mapping, fonts, logos, and behavior presets remain **explicitly deferred** to v0.3+ (AS-WIDGET-3-2, AS-WIDGET-2-3, etc.).

### Rationale

- **Safety and incremental value**
  - Minimal script‑level controls for **size, label, and a simple theme hint** deliver immediate value (better fit into host pages, more accessible labeling) with low risk.
  - Keeping existing WS widget behavior intact (including agent‑driven colors and status texts) avoids destabilizing production flows.

- **Consistency across widget bundles**
  - Aligning `widget.js` with `askable-ws.js` on a small set of shared configuration options (size, theme hint, label) makes it easier to:
    - Reuse docs and examples.
    - Swap between direct and WS widgets when needed.
    - Grow towards a single, richer theme system in later releases.

- **Extensibility without over‑committing**
  - The chosen props (`theme`, `size`, `label`) are:
    - Simple string enums that can be mapped to a more sophisticated theme system later.
    - Backwards‑compatible (omitting them preserves existing visuals).
  - Documentation for AS-WIDGET-2-4 will clearly mark **which parts of the original spec are delivered in v0.2.0** and which remain future work, so that roadmap expectations stay aligned.

