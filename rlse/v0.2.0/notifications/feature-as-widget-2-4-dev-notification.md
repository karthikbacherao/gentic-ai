# [Feature complete] AS-WIDGET-2-4 – Enhanced Customization for Askable WS Widget (v0.2.0)

## Summary

We’ve completed **AS-WIDGET-2-4 – Enhanced Customization** for the **Askable WebSocket widget (`askable-ws.js`)** as part of the v0.2.0 Askable release. This feature delivers a **minimal but extensible customization layer** focused on appearance and branding for the WebSocket widget only: tenant‑specific colors and status texts from agent configuration, plus simple script‑level controls for size presets and labels so the floating/embed widget can better match each site’s look and feel.

## Deliverables

- **WebSocket widget customization (askable-ws.js only)**
  - **Agent-driven widget UI**: The voice proxy returns a `widgetConfig` object (color + statusTexts) so each agent can control the widget’s primary color and state copy (e.g. idle, connecting, listening, speaking, timeout, done) without code changes.
  - **Size presets**: The WS widget now exposes a `size` preset (`small` | `medium` | `large`) that maps to concrete mic button dimensions, allowing tenants to use a more compact or more prominent entrypoint depending on the page layout.
  - **Label/branding hint**: The `label` configuration (and matching `data-label` attribute) is used for the mic button’s `aria-label` and user-facing label, making it easier to align copy with brand voice and ensure accessible labeling.

- **Widget configuration surface (script attributes)**
  - Continued support and documentation for:
    - `data-size` → `size?: 'small' | 'medium' | 'large'`
    - `data-label` → branding / accessible label for the mic button
    - Existing `data-embed`, `data-embed-container`, and `data-form-id` attributes from prior features (embeds and voice forms) now explicitly documented as part of the WS widget configuration surface.

- **Tests**
  - **Unit tests** in `apps/askable/src/__tests__/unit/widget/AskableWSWidgetWidgetConfig.test.tsx` covering:
    - Default status text behavior when no `widgetConfig` is returned by the proxy.
    - Custom status texts and colors when `widgetConfig.statusTexts` and `widgetConfig.color` are provided.
    - Size presets affecting the mic button’s dimensions (small vs. large).
    - Correct application of custom `label` as the mic button’s `aria-label` (branding + accessibility).
  - Test run output for this feature captured under:
    - `apps/askable/test-results/v0.2.0/feature-as-widget-2-4/unit.log`

## Where the code lives

- **Widget implementation (WS):** `apps/askable/src/widget/askable-ws.tsx`  
- **Widget config tests:** `apps/askable/src/__tests__/unit/widget/AskableWSWidgetWidgetConfig.test.tsx`  
- **Widget docs / roadmap:** `apps/askable/askable-widget.md`  
- **Release design doc:** `rlse/v0.2.0/design-docs/as-widget-2-4-design.md`  
- **Test results (this feature):** `apps/askable/test-results/v0.2.0/feature-as-widget-2-4/unit.log`

## Customer/stakeholder–facing summary (forwardable)

We’ve added a **lightweight customization layer** on top of the Askable WebSocket widget so it can **look and feel more like a natural part of each customer’s site** without requiring a full theme builder.

With this update, teams can:

- Apply **brand‑aligned colors and copy** to the voice widget via per‑agent configuration, so status text and button styling match the tone and palette of each deployment.  
- Choose between **small, medium, or large** widget sizes to fit different placements (e.g. a subtle corner trigger vs. a more prominent call‑to‑action).  
- Set a clear, on‑brand **label for the mic button** (including accessible labels), making it obvious what the widget does and improving usability for all users.

This is intentionally a **minimal, low‑risk step** towards richer theming and configuration in future releases: it immediately improves how the Askable WS widget integrates into customer pages today, while laying the groundwork for more advanced, dashboard‑driven theming and white‑labeling options.

