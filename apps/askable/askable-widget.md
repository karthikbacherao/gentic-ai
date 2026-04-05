# Askable Widget Documentation

| Version | Status | Last Updated |
|---------|--------|--------------|
| 0.2.0 | ✅ Production | March 2026 |

---

## Executive Summary

The Askable Widget system is currently at version 0.1.0 and is fully operational in production. The platform offers four distinct widget implementations to suit different use cases: a React-based widget for production deployments, vanilla JS variants for smaller bundle sizes, and a WebSocket proxy widget for maximum security. All widgets feature Shadow DOM isolation, Subresource Integrity (SRI), Content Security Policy (CSP) headers, and JWT authentication. The widgets support smooth scroll hide/show behavior, real-time state transitions, multi-language support, and robust connection handling with 30-second timeouts. While core functionality is complete, there are opportunities to optimize bundle sizes, implement widget analytics, add customization options, and create a widget configuration UI in the dashboard for easier management.

---

## Detailed Overview

| Component | Status | Version | Key Features |
|-----------|--------|---------|--------------|
| **askable-ws.js** | ✅ Production | 0.1.0 | WebSocket proxy, backend processing, ~196KB, maximum security, JWT auth, 30s timeout, optional time-based auto-open |
| **askable.js** | ✅ Production | 0.1.0 | React-based, hooks pattern, ~449KB, native audio model, matches DemoAgent |
| **askable-native.js** | ✅ Production | 0.1.0 | Vanilla JS, native audio, ~246KB, no React dependency |
| **askable-live.js** | ✅ Production | 0.1.0 | Vanilla JS, Live API, ~242KB, maximum browser compatibility |
| **Security Features** | ✅ Production | 0.1.0 | Shadow DOM isolation, SRI hashes, CSP headers, JWT authentication, origin validation |
| **UI Features** | ✅ Production | 0.1.0 | Smooth scroll hide/show, state transitions (Connecting/Listening/Speaking), language selector, mic button |
| **Connection Handling** | ✅ Production | 0.1.0 | 30-second timeout, automatic retry, connection state management |
| **Audio Processing** | ✅ Production | 0.1.0 | 16kHz input resampling, 24kHz playback, echo cancellation, noise suppression |
| **Build System** | ✅ Production | 0.1.0 | Automated SRI generation, TypeScript compilation, minification, tsup bundling |
| **Widget Analytics** | ✅ Completed | 0.2.0 | Basic, high-signal analytics for widget loads, first mic click, session start/completion, and key error events across web widget and Exotel call flows. |
| **Customization Options** | ⚠️ Partial | 0.1.0 / 0.2.0 | Positioning, language; askable-ws: agent-driven color and status texts (v0.2.0), liquid glass status area; theme/sizing UI not yet in dashboard |
| **Configuration UI** | ❌ Not Started | - | No dashboard UI for widget configuration |

---

## Features Roadmap

### Version 0.2.0 (Next Release) - Prioritized for askable-ws.js

| Feature ID | Feature | Priority | Status | Description | Implementation Details | askable-ws Focus |
|-----------|---------|----------|--------|-------------|----------------------|------------------|
| **AS-WIDGET-2-6** | **Embeddable Voice Widget with Dynamic Actions** | High | ✅ **Completed (v0.2.0)** | Embed mode for askable-ws for in-page placement (e.g. demo landing CTA) with a single mic button and configuration via data attributes. | Implemented as embed mode on `askable-ws.js` (`data-embed`, `data-embed-container`, size/label config) reusing the existing WebSocket/audio pipeline. See [AS-WIDGET-2-6 design doc](../../rlse/v0.2.0/design-docs/as-widget-2-6-design.md) and `DemoLandingCTASection`. | **High Value**: Demo/sales pages, “Try voice” CTAs, one-click voice + action flows. |
| **AS-WIDGET-2-8** | **Embeddable Voice Forms for Data Collection** | High | ✅ **Completed (v0.2.0)** | Inline voice-powered forms: widget attaches via `data-form-id`, discovers fields, sends schema to agent; agent uses `update_form_field` (live fill) and `submit_form` (form submits when done). Form fills live via form_field_update intent; form_submit intent triggers host form submit. | Design: [as-widget-2-8-design.md](../../rlse/v0.2.0/design-docs/as-widget-2-8-design.md). Config: `data-form-id` on script tag; form fields in proxy POST; docs: [askable-widget-docs README](../../apps/askable-widget-docs/README.md) § Embed Voice Forms. **Feature complete.** | **Critical**: Seamless lead data capture from conversations. |
| **AS-WIDGET-2-2** | **Basic Widget Analytics** | High | ✅ **Completed (v0.2.0)** | Track core widget usage, interactions, and key error events via sparse, tenant-scoped lifecycle events (widget loads, first mic click, session start/completion, connection errors) for askable-ws, embed widgets, and Exotel call flows. | Implemented as a lightweight analytics event pipeline (AskbWidgetAnalyticsEvent + `/api/widget/analytics`) with minimal performance overhead; dashboards and advanced performance metrics remain future scope under AS-WIDGET-2-1 / observability features. | **Focus**: Usage + outcome/error visibility for askable-ws, embed widgets, and voice call journeys. |
| **AS-WIDGET-2-4** | **Enhanced Customization** | Medium | ✅ **Completed (v0.2.0)** | Minimal but extensible customization for the Askable WS widget: agent-driven colors and status texts, script-level size presets (`data-size`) and label/branding hints (`data-label`) to better align the floating/embed widget with tenant branding. | Implemented on `askable-ws.js` only for v0.2.0; see design doc `rlse/v0.2.0/design-docs/as-widget-2-4-design.md` and tests in `apps/askable/src/__tests__/unit/widget/AskableWSWidgetWidgetConfig.test.tsx`. | **Medium**: Enterprise branding needs, white-label capabilities focused on the WS widget. |
| **AS-WIDGET-2-9** | **CSP Evaluation & Implementation** | High | ✅ **Completed** | Evaluate CSP options for audio processing and implement the most secure option that balances performance and compatibility for websites with strict CSPs | Implemented hybrid approach: AudioWorklet with separate file (primary) for better performance, with automatic fallback to ScriptProcessorNode for maximum CSP compatibility. See [CSP-OPTIONS.md](src/widget/CSP-OPTIONS.md) and [design doc](../../rlse/v0.2.0/design-docs/as-widget-2-9-design.md). | **Critical**: Security hardening, CSP compliance for enterprise deployments with strict policies |

### Version 0.3.0 (Future Release) - Prioritized for askable-ws.js

| Feature ID | Feature | Priority | Status | Description | Implementation Details | askable-ws Focus |
|-----------|---------|----------|--------|-------------|----------------------|------------------|
| **AS-WIDGET-2-1** | **Performance Monitoring** | High | ❌ Not Started | Real-time performance metrics, connection quality monitoring, audio quality indicators | Performance API integration, connection quality metrics, audio latency tracking | **Critical**: WebSocket connection quality, connection establishment monitoring, connection stability metrics |
| **AS-WIDGET-2-3** | **Widget Configuration UI** | High | ❌ Not Started | Dashboard interface for configuring widget settings, preview, and deployment | React components, form validation, live preview, configuration export/import | **High Value**: Enterprise deployment ease, WebSocket URL configuration, agent selection |
| **AS-WIDGET-2-5** | **Bundle Size Optimization** | Medium | ❌ Not Started | Reduce widget bundle sizes through code splitting, tree shaking, and dependency optimization | Analyze bundle composition, remove unused code, optimize React usage, lazy loading | **Lower Priority**: Already smallest at ~196KB, focus on other widgets first |
| **AS-WIDGET-3-1** | **Connection Health Dashboard** | High | ❌ Not Started | Real-time dashboard showing WebSocket connection health, latency, and reliability metrics | Connection monitoring UI, health indicators, alerting system, historical data | **Critical**: Enterprise monitoring needs, SLA tracking, connection quality visibility |
| **AS-WIDGET-3-2** | **Advanced Theming System** | High | ❌ Not Started | Comprehensive theming with custom CSS, animations, and widget appearance controls | Theme builder UI, CSS injection, animation presets, custom styling API | **High Value**: Enterprise white-labeling, brand consistency requirements |
| **AS-WIDGET-3-3** | **Accessibility Enhancements** | Medium | ❌ Not Started | WCAG 2.1 AA compliance, keyboard navigation, screen reader support, ARIA labels | Keyboard shortcuts, focus management, screen reader announcements, ARIA attributes | **Medium**: Enterprise compliance requirements, accessibility standards |
| **AS-WIDGET-3-4** | **Widget SDK** | Medium | ❌ Not Started | JavaScript SDK for programmatic widget control and integration | SDK API, event system, programmatic methods, integration examples | **Medium**: Enterprise integration needs, custom implementations |
| **AS-WIDGET-3-5** | **Multi-instance Support** | Low | ❌ Not Started | Support for multiple widget instances on the same page | Instance management, conflict resolution, resource sharing, independent configurations | **Low**: Less common use case for enterprise deployments |
| **AS-WIDGET-3-6** | **Widget Variants** | Low | ❌ Not Started | Additional widget variants for specific use cases (minimal, compact, full-featured) | Variant configurations, size presets, feature toggles, variant-specific builds | **Low**: askable-ws already optimized, variants less needed |
| **AS-WIDGET-3-7** | **Recommended Product URLs & Secure Redirection** | High | ❌ Not Started | Surface URLs of recommended products in conversation and allow secure redirect (e.g. to product pages) from the widget | Allowlist-based URL validation, server-side redirect proxy, open-redirect prevention, optional new-tab with rel attributes | **High Value**: Conversational commerce, product discovery; security-critical to prevent open redirects |
| **AS-WIDGET-3-8** | **Intent-Based Auto-Open Triggers** | Medium | ❌ Not Started | Automatically open or expand the widget when user behavior indicates strong intent (e.g. scroll depth, time-on-page, exit intent, repeat visits); requested as an external feature for v0.3.0. | Configurable rules engine for auto-open triggers (scroll %, idle time, URL patterns, referrers, exit intent), per-tenant rate limiting and cooldowns, analytics events for trigger activations, and safeguards to respect user dismissals and consent. | **Medium**: Primarily front-end trigger logic; minimal changes to askable-ws connection behavior, but must not spam connections. |
| **AS-WIDGET-3-9** | **Client-Side Voice Activity Detection (VAD)** | High | ✅ **Complete (v0.3.0)** | Client-side VAD in the web widget to detect speech start/end more accurately and quickly, reducing perceived latency and improving barge-in behavior. | Lightweight DSP-based VAD integrated into the existing audio pipeline, tunable thresholds per tenant/agent where needed, and safe fallbacks when VAD is unavailable or disabled. Tracked in release docs as **`AS-WS-3-9`**. Design: `rlse/v0.3.0/design-docs/feature-as-ws-3-9-client-vad-design.md`. | **High**: Directly improves perceived responsiveness and conversation flow quality. |
| **AS-WIDGET-3-10** | **Client-Side Noise Cancellation / Reduction (RNN)** | High | ✅ **Complete (v0.3.0)** | Optional noise cancellation/reduction on the widget capture path using an RNN-style approach, targeting noisy environments. | Pluggable denoiser in the capture chain, feature flags per tenant/agent, CPU-usage guardrails, and CSP-friendly loading. Tracked in release docs as **`AS-WS-3-10`**. Design: `rlse/v0.3.0/design-docs/feature-as-ws-3-10-noise-reduction-design.md`. | **High**: Material uplift in recognition quality and user experience on noisy devices and networks. |

---

## Detailed Feature Specifications

### Version 0.2.0 Features

#### AS-WIDGET-2-9: CSP Evaluation & Implementation ✅ Completed

**Objective**: Evaluate Content Security Policy (CSP) options for audio processing in the widget and implement the most secure approach that balances performance, compatibility, and ease of deployment for websites with strict CSP policies.

**Status**: ✅ **Completed** (v0.2.0)

**Implementation**: 
Implemented a **hybrid approach** that provides the best of both worlds:
- **Primary Method**: AudioWorklet with separate file (`audio-processor.js`) for better performance
- **Fallback Method**: ScriptProcessorNode for maximum CSP compatibility
- **Automatic Detection**: Widget automatically tries AudioWorklet first and falls back gracefully

**Solution Details**:

1. **AudioWorklet with Separate File** (Primary - Option 2) ✅
   - **Status**: Implemented as primary method
   - **CSP Requirements**: Requires `worker-src` directive
   - **Pros**: Modern API, better performance (separate thread), future-proof
   - **Implementation**: Processor code in `public/audio-processor.js`, loaded via `audioWorklet.addModule(processorUrl)`
   - **Browser Support**: Chrome 66+, Firefox 76+, Safari 14.1+, Edge 79+ (widely available since April 2021)

2. **ScriptProcessorNode** (Fallback - Option 1) ✅
   - **Status**: Implemented as automatic fallback
   - **CSP Requirements**: No `worker-src` or `blob:` needed
   - **Pros**: Maximum CSP compatibility, no external files required
   - **Implementation**: Automatic fallback when AudioWorklet fails or is unavailable
   - **Browser Support**: All modern browsers (deprecated but still supported)

**How It Works**:
1. Widget attempts to load `audio-processor.js` and initialize AudioWorklet
2. If AudioWorklet succeeds, it processes audio in a separate thread (better performance)
3. If AudioWorklet fails (CSP blocking, browser support, file loading), automatically falls back to ScriptProcessorNode
4. Logs indicate which method is active for debugging

**CSP Requirements**:

**For Best Performance (AudioWorklet):**
```http
Content-Security-Policy: 
  script-src 'self' https://askable.gentic.in;
  connect-src 'self' https://askable.gentic.in wss://askable.gentic.in wss://*.askable.gentic.in;
  worker-src 'self' https://askable.gentic.in;
```

**For Maximum Compatibility (ScriptProcessorNode Fallback):**
```http
Content-Security-Policy: 
  script-src 'self' https://askable.gentic.in;
  connect-src 'self' https://askable.gentic.in wss://askable.gentic.in wss://*.askable.gentic.in;
```

**Deployment**:
- Deploy `audio-processor.js` alongside widget script for best performance
- File should be accessible at `/audio-processor.js` or same path as widget script
- Widget works without processor file (uses ScriptProcessorNode fallback)

**Files Modified**:
- ✅ `apps/askable/src/widget/askable-ws.tsx` - Updated AudioResampler class with hybrid approach
- ✅ `apps/askable/public/audio-processor.js` - Created AudioWorklet processor file
- ✅ `apps/askable/src/widget/CSP-OPTIONS.md` - Updated documentation
- ✅ `rlse/v0.2.0/design-docs/as-widget-2-9-design.md` - Design document

**Related Documentation**:
- [CSP-OPTIONS.md](src/widget/CSP-OPTIONS.md) - Comprehensive CSP options analysis
- [Design Doc](../../rlse/v0.2.0/design-docs/as-widget-2-9-design.md) - Design decisions and rationale

#### AS-WIDGET-2-8: Embeddable Voice Forms for Data Collection ✅ Completed

**Objective**: Voice-powered form filling: widget attaches to a host form via `data-form-id`, discovers fields, sends schema to the backend; agent collects each value and fills the form live via `update_form_field`, then submits via `submit_form`.

**Status**: ✅ **Feature complete** (v0.2.0)

**Implementation**:
- Widget: `data-form-id` (or `formId` programmatically); discovers form fields and sends `formFields` in proxy POST; handles `form_field_update` and `form_submit` intents (updates inputs, submits form e.g. via submit-button click).
- Backend: Proxy stores `formFields` in session; Gemini gets tools `update_form_field(fieldName, value)` and `submit_form()` and system prompt to collect fields and submit when done; website handler and voice-proxy emit intents.
- Docs: [Embed Voice Forms](../../apps/askable-widget-docs/README.md#embed-voice-forms) in apps/askable-widget-docs/README.md; design: [as-widget-2-8-design.md](../../rlse/v0.2.0/design-docs/as-widget-2-8-design.md). Feature notification: `rlse/v0.2.0/notifications/feature-as-widget-2-8-voice-forms-dev-notification.md`.

---

#### AS-WIDGET-2-6: Embeddable Voice Widget

**Objective**: Provide a dedicated embed widget for in-page placement (e.g. demo landing CTA, product pages) with config-driven behavior, a single mic button, optional auto-open/auto-start, and a programmatic API so host pages can trigger a voice session in one click.

**Plan**: Full implementation plan, configuration options, feature list, and phased rollout are documented in **[AS-WIDGET-2-6 design doc](../../rlse/v0.2.0/design-docs/as-widget-2-6-design.md)**.

**Key deliverables** (see plan for details):
- New bundle `askable-embed.js`; config via script-tag data attributes
- Inline container (host-provided or auto-created); no floating UI
- Mic button with clear states; optional auto-open / auto-start; programmatic API and events. The existing `askable-ws.js` widget already supports a simple **time-based auto-open** (configurable delay); **intent-based auto-open triggers** (e.g. scroll depth, exit intent, or user inactivity) are planned for v0.3 under AS-WIDGET-3-8.
- Reuse of existing WebSocket proxy and audio pipeline

---

#### AS-WIDGET-2-7: Agent config widget UI (askable-ws) ✅ Completed

**Objective**: Drive askable-ws widget color and status texts from agent configuration; default idle label "Click to speak"; status area styled as translucent liquid glass for visibility on light and dark backgrounds.

**Implementation** (completed in v0.2.0):
- **agentConfig**: `AgentConfig.widgetUi` with optional `color` (hex) and `statusTexts` (clickToSpeak, connecting, listening, speaking, connectionTimeout, submittingEmail, done). Extracted from `configuration.widgetUi` in DB.
- **API**: `POST /api/voice/proxy` response includes `widgetConfig: { color, statusTexts }` with defaults (clickToSpeak: "Click to speak", etc.).
- **Widget**: askable-ws reads `widgetConfig` from proxy response; uses it for mic button primary color and for resolving status area text per state; default status text is "Click to speak".
- **Liquid glass**: Status area uses `backdrop-filter: blur(12px)`, translucent white background, and subtle border/inset shadow.

**Tests**: Unit tests in `AskableWSWidgetWidgetConfig.test.tsx` (default "Click to speak", custom statusTexts, liquid glass CSS). Integration test in `session-creation.integration.test.ts` asserts proxy response includes `widgetConfig.statusTexts.clickToSpeak === 'Click to speak'`.

**Files**: `apps/askable/src/lib/db/agentConfig.ts`, `apps/askable/src/app/api/voice/proxy/route.ts`, `apps/askable/src/widget/askable-ws.tsx`, `apps/askable/src/widget/ASKABLE-WS-README.md`.

---

#### AS-WIDGET-2-2: Widget Analytics Integration ✅ Completed

**Objective**: Track core widget usage, key interactions, and important error/timeout outcomes in a way that is light on performance but rich enough for sales, marketing, and CX teams to understand engagement.

**Status**: ✅ **Completed** (v0.2.0) – implemented as a sparse, tenant-scoped analytics event stream reused across web widget and Exotel call flows.

**Implementation (v0.2.0 scope)**:

- **Event model**:
  - Introduced a shared analytics event table (`AskbWidgetAnalyticsEvent`) scoped by tenant and user, with flexible JSON properties for context (page URL, device/browser info, reasons, resolution status, etc.).
  - Designed for **sparse, lifecycle-based events** rather than raw clickstream (one `widget_load`, first `mic_click`, one `session_start`, one `session_end`, plus key error events).

- **Event ingestion**:
  - Added a lightweight ingestion endpoint (`/api/widget/analytics`) that validates the site/agent, origin, and tenant, then records a single high-signal event per call.

- **Web widget coverage (askable-ws + embed)**:
  - Widget emits:
    - `widget_load` once per lifecycle (widget visible and ready).
    - First `mic_click` per logical session.
    - `session_start` when a conversation actually begins.
    - Init-phase `connection_error` when the proxy cannot be reached.
  - The WebSocket voice proxy emits:
    - `session_end` events with a coarse **`resolutionStatus`** such as `completed`, `no_response`, `agent_no_response`, or `max_duration`, plus duration and basic engagement metadata.

- **Phone/Exotel coverage**:
  - The Exotel handler emits matching `session_end` events for call journeys, with resolution statuses such as `completed`, `voicemail_no_response`, `no_response`, and `max_duration`, so web + phone experiences roll up into the same analytics view.

**What this enables now**:

- Per-tenant counts of widget loads, first mic clicks, sessions started, and sessions completed.
- Basic funnel views (load → mic → session start → completion) for both web widget and phone calls.
- Identification of tenants or agents with elevated timeout/error rates (e.g. connection errors, no-response endings).

**Out of scope for v0.2.0 (future work)**:

- Full performance monitoring (latency distributions, connection quality scoring) – tracked under **AS-WIDGET-2-1** and observability features.
- Dashboards and reports in the Askable UI – can be built on top of `AskbWidgetAnalyticsEvent` in a later release.

**Files Touched (high level)**:

- Askable widget + voice proxy + Exotel protocol handlers (to emit sparse lifecycle events).
- Shared analytics utility and ingestion endpoint for recording events per tenant/site.

#### AS-WIDGET-2-4: Enhanced Customization

**Objective**: Provide comprehensive customization options for widget appearance, behavior, and branding.

**Current State**: 
- Basic positioning (4 positions)
- Language selection
- Limited styling options

**Implementation Requirements**:
- **Theme System**:
  - Create theme configuration interface
  - Support for custom color schemes
  - Primary, secondary, accent colors
  - Background colors
  - Text colors
  - Border and shadow customization
  
- **Sizing Options**:
  - Small, medium, large presets
  - Custom width/height
  - Responsive sizing
  - Mobile-specific sizing
  
- **Positioning Flexibility**:
  - Custom pixel positioning
  - Margin/padding controls
  - Z-index configuration
  - Responsive positioning rules
  
- **Branding Options**:
  - Custom logo/image support
  - Brand colors
  - Custom fonts
  - Company name display
  
- **Behavior Customization**:
  - Auto-show/hide behavior
  - Scroll threshold configuration
  - Animation preferences
  - Sound effects toggle

**Success Criteria**:
- Theme system fully functional
- All customization options working
- Preview functionality available
- Configuration persists correctly
- Mobile-responsive customization
- No performance degradation

**Files to Create/Modify**:
- `apps/askable/src/widget/types.ts` - Theme and config types
- `apps/askable/src/widget/theme-system.ts` - Theme engine
- `apps/askable/src/widget/*.tsx` - Apply theme system
- `apps/askable/src/lib/widget-config.ts` - Configuration utilities

---

#### AS-WIDGET-2-3: Widget Configuration UI (askable-ws Priority)

**Objective**: Provide a user-friendly dashboard interface for configuring widget settings, with special focus on askable-ws.js WebSocket configuration and enterprise deployment needs.

**Current State**: 
- No configuration UI exists
- Configuration done via code/data attributes
- No preview functionality
- WebSocket URL configuration manual

**Implementation Requirements**:
- **askable-ws Specific Configuration**:
  - WebSocket server URL configuration
  - Connection timeout settings (currently 30s, make configurable)
  - Retry logic configuration
  - Agent/site ID selection with validation
  - JWT token settings visibility
  - Backend API base URL configuration
  - Protocol selection (website protocol)
  
- **Enterprise Deployment Tools**:
  - Multi-environment configuration (dev/staging/prod)
  - Configuration templates
  - Bulk deployment tools
  - Configuration versioning
  - Rollback capabilities
- **Configuration Form**:
  - React form components
  - Field validation
  - Real-time validation feedback
  - Form state management
  
- **Configuration Options**:
  - Widget type selection
  - Agent/site ID selection
  - Theme customization controls
  - Positioning controls
  - Language settings
  - Behavior settings
  - Branding options
  
- **Live Preview**:
  - Embedded widget preview
  - Real-time updates as user configures
  - Multiple device previews (desktop, tablet, mobile)
  - Preview iframe isolation
  
- **Configuration Management**:
  - Save/load configurations
  - Configuration templates
  - Export configuration (JSON)
  - Import configuration
  - Version history
  
- **Deployment Tools**:
  - Generate script tag code
  - Copy-to-clipboard functionality
  - Integration instructions
  - Testing checklist

**Success Criteria**:
- Intuitive UI for configuration
- Live preview functional
- Configuration export/import works
- Script tag generation accurate
- Mobile-responsive UI
- User testing feedback positive

**Files to Create**:
- `apps/dashboard/src/app/ai-agent/widget-config/page.tsx` - Main config page
- `apps/dashboard/src/components/widget-config/ConfigForm.tsx` - Form component
- `apps/dashboard/src/components/widget-config/LivePreview.tsx` - Preview component
- `apps/dashboard/src/components/widget-config/ThemeEditor.tsx` - Theme editor
- `apps/dashboard/src/lib/widget-config/api.ts` - Configuration API

---

#### AS-WIDGET-2-1: Performance Monitoring (askable-ws Priority)

**Objective**: Monitor widget performance in real-time, with special focus on WebSocket connection quality critical for askable-ws.js.

**Current State**: 
- No performance monitoring
- No connection quality tracking
- No audio quality indicators
- 30-second timeout implemented but not monitored

**Implementation Requirements**:
- **WebSocket Connection Monitoring (askable-ws Critical)**:
  - Connection establishment time tracking
  - Connection initialization time tracking
  - Connection stability metrics
  - Reconnection frequency and reasons
  - Message round-trip time (RTT)
  - WebSocket latency measurements
  - Connection timeout tracking
  - Retry attempt monitoring
  
- **Performance API Integration**:
  - Use Web Performance API
  - Track resource load times
  - Monitor JavaScript execution time
  - Measure paint and render times
  - Widget initialization time
  
- **Connection Quality Metrics**:
  - WebSocket connection time (critical for askable-ws)
  - Connection success/failure rates
  - Average connection time
  - Connection quality score
  - Network condition detection
  - Server response time
  
- **Audio Quality Indicators**:
  - Audio capture quality
  - Playback latency
  - Audio buffer health
  - Resampling performance (16kHz input)
  - Audio dropouts detection
  - 24kHz playback quality
  
- **Real-time Monitoring**:
  - Performance dashboard with WebSocket focus
  - Alert system for connection degradation
  - Connection establishment performance tracking
  - Performance trends
  - Comparative analysis
  - Connection health indicators

**Success Criteria**:
- WebSocket connection metrics fully tracked
- Connection establishment performance visible
- Connection quality visible and actionable
- Audio quality indicators functional
- Alerts trigger appropriately for connection issues
- Performance dashboard accessible
- No impact on widget performance
- Enterprise-grade monitoring capabilities

**Files to Create/Modify**:
- `apps/askable/src/lib/performance/monitoring.ts` - Performance monitoring
- `apps/askable/src/widget/askable-ws.tsx` - Add WebSocket-specific tracking
- `apps/askable/src/lib/websocket/connection-monitor.ts` - WebSocket monitoring utility
- `apps/dashboard/src/app/ai-agent/analytics/performance/page.tsx` - Performance dashboard with WebSocket focus

---

### Version 0.3.0 Features

#### AS-WIDGET-2-5: Bundle Size Optimization

**Objective**: Reduce widget bundle sizes to improve load times and user experience, especially for mobile users.

**Current State**: 
- `askable-ws.js`: ~196KB
- `askable.js`: ~449KB (includes React)
- `askable-native.js`: ~246KB
- `askable-live.js`: ~242KB

**Implementation Requirements**:
- **Bundle Analysis**:
  - Use webpack-bundle-analyzer or similar tools
  - Identify largest dependencies and code chunks
  - Analyze React bundle size in `askable.js`
  - Identify duplicate code across widgets
  
- **Code Splitting**:
  - Split React code into separate chunks
  - Lazy load non-critical components
  - Dynamic imports for optional features
  - Separate vendor bundles
  
- **Tree Shaking**:
  - Ensure proper ES module usage
  - Remove unused exports
  - Optimize imports (import only what's needed)
  - Remove dead code
  
- **Dependency Optimization**:
  - Replace heavy dependencies with lighter alternatives
  - Use polyfills only where needed
  - Remove unnecessary polyfills
  - Optimize @google/genai usage (if applicable)
  
- **Build Optimization**:
  - Enable minification optimizations
  - Use compression (gzip/brotli)
  - Optimize tsup configuration
  - Consider using esbuild for faster builds

**Success Criteria**:
- `askable.js` reduced to < 350KB (22% reduction)
- `askable-ws.js` reduced to < 160KB (18% reduction)
- `askable-native.js` reduced to < 200KB (19% reduction)
- `askable-live.js` reduced to < 200KB (17% reduction)
- No functionality loss
- Improved load times on mobile networks

**Files to Modify**:
- `apps/askable/askable.config.ts` - Optimize tsup config
- `apps/askable/askable-ws.config.ts` - Optimize tsup config
- `apps/askable/widget.config.ts` - Optimize tsup config
- `apps/askable/askable-live.config.ts` - Optimize tsup config
- `apps/askable/src/widget/*.tsx` - Code splitting and lazy loading
- `apps/askable/package.json` - Add bundle analysis scripts

---

#### AS-WIDGET-3-1: Connection Health Dashboard (askable-ws Priority)

**Objective**: Provide real-time visibility into WebSocket connection health, latency, and reliability for askable-ws.js deployments.

**Implementation Requirements**:
- **Connection Monitoring UI**:
  - Real-time connection status dashboard
  - Connection quality score visualization
  - Latency graphs and trends
  - Connection success rate metrics
  - Connection establishment performance tracking
  - Timeout event visualization
  
- **Health Indicators**:
  - Connection health status (healthy/degraded/down)
  - Server response time indicators
  - Network condition indicators
  - Audio quality indicators
  - Error rate indicators
  
- **Alerting System**:
  - Connection degradation alerts
  - High latency alerts
  - Connection failure alerts
  - SLA breach notifications
  - Email/SMS alert integration
  
- **Historical Data**:
  - Connection history charts
  - Performance trends over time
  - Comparative analysis (day/week/month)
  - Export capabilities for reporting

**Success Criteria**:
- Real-time dashboard functional
- Connection health clearly visible
- Alerts trigger appropriately
- Historical data accessible
- Enterprise reporting capabilities
- SLA tracking functional

**Files to Create**:
- `apps/dashboard/src/app/ai-agent/analytics/connection-health/page.tsx` - Connection health dashboard
- `apps/dashboard/src/components/connection-health/ConnectionMetrics.tsx` - Metrics component
- `apps/dashboard/src/components/connection-health/HealthIndicators.tsx` - Health indicators
- `apps/askable/src/lib/websocket/health-monitor.ts` - Health monitoring utility

---

#### AS-WIDGET-3-2: Advanced Theming System

**Objective**: Provide comprehensive theming capabilities with custom CSS, animations, and complete widget appearance control, prioritized for enterprise white-labeling needs.

**Implementation Requirements**:
- **Theme Builder UI**:
  - Visual theme editor
  - Color picker integration
  - Font selector
  - Animation preview
  - Real-time theme application
  
- **CSS Injection**:
  - Custom CSS support
  - CSS variable system
  - Scoped styling
  - CSS validation
  
- **Animation Presets**:
  - Entrance animations
  - State transition animations
  - Hover effects
  - Loading animations
  - Custom animation builder
  
- **Custom Styling API**:
  - JavaScript API for styling
  - Programmatic theme changes
  - Theme inheritance
  - Theme composition

**Success Criteria**:
- Theme builder fully functional
- Custom CSS works correctly
- Animations smooth and performant
- API well-documented
- Theme preview accurate

---

#### AS-WIDGET-3-6: Widget Variants

**Objective**: Create specialized widget variants optimized for different use cases and deployment scenarios.

**Implementation Requirements**:
- **Variant Types**:
  - Minimal variant (smallest footprint)
  - Compact variant (reduced UI)
  - Full-featured variant (all features)
  - Mobile-optimized variant
  
- **Variant Configuration**:
  - Feature toggles per variant
  - Size presets
  - Performance profiles
  - Use case templates
  
- **Variant Builds**:
  - Separate build configurations
  - Variant-specific optimizations
  - Conditional compilation
  - Build automation

**Success Criteria**:
- Multiple variants available
- Clear use case guidance
- Optimized builds per variant
- Easy variant selection

---

#### AS-WIDGET-3-3: Accessibility Enhancements

**Objective**: Ensure widget is fully accessible and WCAG 2.1 AA compliant.

**Implementation Requirements**:
- **Keyboard Navigation**:
  - Tab order management
  - Keyboard shortcuts
  - Focus indicators
  - Escape key handling
  
- **Screen Reader Support**:
  - ARIA labels and roles
  - Live region announcements
  - State announcements
  - Error announcements
  
- **Visual Accessibility**:
  - High contrast mode
  - Font size controls
  - Color blind friendly
  - Focus indicators
  
- **Accessibility Testing**:
  - Automated testing
  - Screen reader testing
  - Keyboard-only testing
  - Compliance validation

**Success Criteria**:
- WCAG 2.1 AA compliant
- Screen reader compatible
- Keyboard navigable
- Accessibility audit passed

---

#### AS-WIDGET-3-5: Multi-instance Support

**Objective**: Enable multiple widget instances on the same page for different agents or use cases.

**Implementation Requirements**:
- **Instance Management**:
  - Unique instance IDs
  - Instance registry
  - Conflict detection
  - Resource sharing
  
- **Independent Configuration**:
  - Per-instance configuration
  - Instance-specific themes
  - Independent state management
  - Separate analytics tracking
  
- **Resource Optimization**:
  - Shared dependencies
  - Connection pooling
  - Memory management
  - Performance optimization

**Success Criteria**:
- Multiple instances work correctly
- No conflicts between instances
- Resource usage optimized
- Performance maintained

---

#### AS-WIDGET-3-4: Widget SDK

**Objective**: Provide a JavaScript SDK for programmatic widget control and advanced integrations.

**Implementation Requirements**:
- **SDK API**:
  - Widget initialization
  - Programmatic control methods
  - Event subscription system
  - State management API
  
- **Event System**:
  - Custom events
  - Event listeners
  - Event propagation
  - Event documentation
  
- **Integration Examples**:
  - React integration
  - Vue integration
  - Angular integration
  - Vanilla JS examples
  
- **SDK Documentation**:
  - API reference
  - Usage examples
  - Best practices
  - Migration guides

**Success Criteria**:
- SDK fully functional
- Well-documented API
- Integration examples work
- Developer-friendly

---

#### AS-WIDGET-3-7: Recommended Product URLs & Secure Redirection

**Objective**: Allow the widget to display URLs of recommended products in the conversation and support secure redirection (e.g. to product pages) when the user chooses a recommendation, without exposing the host to open-redirect or phishing risks.

**Use Cases**:
- Agent recommends a product; user sees a clickable link or “View product” action in the transcript.
- User says “take me to that product” or taps a recommendation; widget or host performs a safe redirect.
- Host page (e.g. e‑commerce) can open the recommended product URL in same tab, new tab, or in-app route, under strict security controls.

**Security Requirements** (critical):

- **Open-redirect prevention**: The widget must never redirect to arbitrary URLs. Only URLs that have been validated and approved by the backend may be used for navigation.
- **Allowlist-based validation**: 
  - Backend maintains a configurable allowlist of permitted origins/hosts (and optionally path prefixes) for product URLs (e.g. `https://shop.example.com`, `https://cdn.example.com/products/*`).
  - Any URL returned to the widget for display or redirect must be validated server-side against this allowlist before being sent to the client.
- **Server-side redirect proxy (recommended)**:
  - Widget does not receive raw external product URLs. Backend returns an opaque redirect token or a same-origin URL (e.g. `/api/widget/redirect?token=...`) that the widget uses for links/redirects.
  - When the user follows the link, the backend resolves the token to the allowlisted product URL and issues an HTTP redirect (302/303) or returns the URL to the client only after validation. This keeps external URLs off the client until the moment of redirect and limits abuse.
- **Protocol and scheme**: Only `https` URLs (or configurable `https`-only) for product links; reject `javascript:`, `data:`, and other non-http(s) schemes.
- **Link presentation**: When opening external links, use `rel="noopener noreferrer"` and preferably `target="_blank"` for new-tab behavior to reduce tab-napping and referrer leakage.
- **CSP and SRI**: Existing widget CSP and SRI practices remain; no relaxation for inline scripts or arbitrary outbound links. Redirect endpoint must be part of the trusted backend and documented in CSP where relevant.

**Implementation Requirements**:

- **Backend**:
  - Allowlist configuration per tenant/site (e.g. in dashboard or env): allowed origins/hosts and optional path patterns.
  - API or WebSocket message contract: when the agent recommends a product, backend includes a stable product identifier or an already-validated URL. If using redirect tokens: endpoint that accepts a token, validates it, checks allowlist, and returns HTTP redirect or a one-time allowlisted URL.
  - Validation: all URLs that can be shown or redirected to must pass allowlist and scheme checks on the server; no client-only validation for security.
- **Widget**:
  - Display of recommended product links in the conversation UI (e.g. as inline links or “View product” buttons) using only backend-provided data (token or pre-validated URL).
  - On user action (click “View product” or “Go to product”): open same-origin redirect URL or token URL in same tab or new tab per config; for new tab, use `target="_blank"` and `rel="noopener noreferrer"`.
  - Optional: callback or event to host page (e.g. `onProductRecommendationClick`) so the host can handle navigation in-app (e.g. client-side route) instead of full redirect, still using only backend-approved targets.
- **Configuration**:
  - Widget/config option for redirect behavior: same-tab vs new-tab; optional host callback for in-app navigation.
  - Allowlist and redirect endpoint configuration live in backend/dashboard, not in the widget bundle.

**Success Criteria**:
- Recommended product URLs appear in the conversation and are clickable.
- Redirects only occur to allowlisted, server-validated URLs; no open redirects.
- Redirect proxy (or equivalent) is implemented and documented; widget never trusts raw external URLs for navigation.
- Optional host callback allows in-app navigation without weakening security (host still receives only validated target or token).
- Security review confirms allowlist, server-side validation, and link attributes (`rel`, `target`) are correctly applied.

**Files to Create/Modify** (v0.3 plan):
- Backend: allowlist config store/schema, redirect proxy endpoint (e.g. `GET /api/widget/redirect?token=...`), validation utility for product URLs.
- Widget: conversation message type for “product recommendation” with link/button; click handler that uses token URL or validated URL with `rel="noopener noreferrer"` and configurable target; optional `onProductRecommendationClick` in widget API.
- Dashboard: allowlist configuration UI for permitted product URL origins/patterns (v0.3 or follow-up).
- Docs: security section in askable-widget.md and embed plan describing recommended product URLs and secure redirection.

---

## Implementation Notes

- All widget variants should maintain backward compatibility
- Security features (SRI, CSP, JWT) must be preserved in all enhancements
- **Recommended product URLs and redirects (v0.3)**: Any feature that surfaces or redirects to product URLs must use server-side allowlist validation and a redirect proxy (or equivalent) to prevent open redirects; see AS-WIDGET-3-7.
- Performance optimizations should not compromise functionality
- Accessibility improvements should be prioritized
- Mobile responsiveness is critical for all features
- Testing should cover all widget variants and browsers
- Documentation should be updated with each feature release

---

**Last Updated:** February 2026  
**Maintained By:** Askable Development Team
