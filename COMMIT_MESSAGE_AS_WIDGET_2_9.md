# Git Commit Message for AS-WIDGET-2-9

## Commit Command

```bash
git add apps/askable/public/audio-processor.js \
  apps/askable/src/widget/askable-ws.tsx \
  apps/askable/src/widget/CSP-OPTIONS.md \
  apps/askable/askable-widget.md \
  apps/askable/next.config.js \
  apps/askable/src/__tests__/unit/widget/AudioResampler.test.ts \
  apps/askable/src/__tests__/unit/widget/AskableWSWidgetComponent.test.tsx \
  apps/askable-widget-docs/README.md \
  apps/askable-widget-docs/csp-configs/vercel.md \
  rlse/v0.2.0/design-docs/as-widget-2-9-design.md \
  rlse/v0.2.0/notifications/feature-as-widget-2-9-dev-notification.md \
  rlse/v0.2.0/rlse-doc.md \
  apps/askable/public/versions/dev/askable-ws.js \
  apps/askable/public/versions/dev/sri-hashes.json \
  apps/askable/package.json \
  package-lock.json \
  .cursor/commands/dev/build-feature.md && \
git commit -m "feat(widget): Implement AudioWorklet with ScriptProcessorNode fallback (AS-WIDGET-2-9)

- Implement hybrid audio processing: AudioWorklet (primary) with automatic fallback to ScriptProcessorNode
- Add audio-processor.js file for AudioWorklet support (no blob URLs)
- Update AudioResampler class with automatic detection and graceful fallback
- Enhance CSP documentation with hybrid approach details
- Add comprehensive unit tests for AudioWorklet and fallback paths (18 new tests)
- Update widget documentation and CSP configuration examples
- Create design document with rationale and trade-offs
- Update build-feature workflow to use rlse/vX.Y/design-docs/ path

Benefits:
- Better performance when AudioWorklet available (separate thread processing)
- Maximum CSP compatibility with automatic fallback
- Enhanced security (no blob URLs required)
- Future-proof while maintaining backward compatibility

Part of v0.2.0 release."
```

## Alternative: Single-line commit message

```bash
git add apps/askable/public/audio-processor.js apps/askable/src/widget/askable-ws.tsx apps/askable/src/widget/CSP-OPTIONS.md apps/askable/askable-widget.md apps/askable/next.config.js apps/askable/src/__tests__/unit/widget/AudioResampler.test.ts apps/askable/src/__tests__/unit/widget/AskableWSWidgetComponent.test.tsx apps/askable-widget-docs/README.md apps/askable-widget-docs/csp-configs/vercel.md rlse/v0.2.0/design-docs/as-widget-2-9-design.md rlse/v0.2.0/notifications/feature-as-widget-2-9-dev-notification.md rlse/v0.2.0/rlse-doc.md apps/askable/public/versions/dev/askable-ws.js apps/askable/public/versions/dev/sri-hashes.json apps/askable/package.json package-lock.json .cursor/commands/dev/build-feature.md && git commit -m "feat(widget): Implement AudioWorklet with ScriptProcessorNode fallback (AS-WIDGET-2-9) - Hybrid audio processing for better performance and CSP compatibility"
```

## Files Changed Summary

**New Files:**
- `apps/askable/public/audio-processor.js` - AudioWorklet processor file
- `apps/askable/src/__tests__/unit/widget/AudioResampler.test.ts` - Unit tests (18 tests)
- `rlse/v0.2.0/design-docs/as-widget-2-9-design.md` - Design document
- `rlse/v0.2.0/notifications/feature-as-widget-2-9-dev-notification.md` - Notification draft

**Modified Files:**
- `apps/askable/src/widget/askable-ws.tsx` - AudioResampler implementation
- `apps/askable/src/widget/CSP-OPTIONS.md` - CSP documentation
- `apps/askable/askable-widget.md` - Feature documentation
- `apps/askable/next.config.js` - Added audio-processor.js route
- `apps/askable/src/__tests__/unit/widget/AskableWSWidgetComponent.test.tsx` - Enhanced tests
- `apps/askable-widget-docs/README.md` - CSP requirements
- `apps/askable-widget-docs/csp-configs/vercel.md` - Example CSP config
- `rlse/v0.2.0/rlse-doc.md` - Release doc
- `.cursor/commands/dev/build-feature.md` - Workflow update
- `apps/askable/public/versions/dev/askable-ws.js` - Built widget
- `apps/askable/public/versions/dev/sri-hashes.json` - SRI hashes
- `apps/askable/package.json` - Added @testing-library/dom dependency
- `package-lock.json` - Dependency updates
