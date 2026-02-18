# Design: AS-WIDGET-2-9 - Audio Worklet Option for CSP

**Version:** v0.2.0  
**Last updated:** 2026-02-18

---

## Summary

Implemented AudioWorklet with separate file (Option 2) as the primary audio processing method for the askable-ws widget, with automatic fallback to ScriptProcessorNode (Option 1) for maximum compatibility. This provides the modern, recommended API with better performance while maintaining backward compatibility for websites with strict CSP policies that cannot allow `worker-src`. The implementation prioritizes AudioWorklet for performance benefits but gracefully degrades to ScriptProcessorNode when AudioWorklet is unavailable or fails to load.

---

## Considerations

### Alternatives Considered

1. **Option 1: ScriptProcessorNode (Current)**
   - ✅ No `worker-src` CSP requirement
   - ✅ No external files needed
   - ✅ Maximum CSP compatibility
   - ⚠️ Deprecated API (though still widely supported)
   - ⚠️ Runs in main thread (potential performance impact)

2. **Option 2: AudioWorklet with Separate File** (Chosen)
   - ✅ Modern, recommended API
   - ✅ Better performance (runs in separate thread)
   - ✅ Future-proof
   - ⚠️ Requires `worker-src` in CSP
   - ⚠️ Requires separate processor file deployment

3. **Option 3: AudioWorklet with Blob URLs**
   - ❌ Requires `blob:` in CSP (many organizations avoid this)
   - ❌ Less secure than separate file approach
   - Not recommended

4. **Option 4: Data URLs**
   - ❌ Browser compatibility issues
   - ❌ Requires `data:` scheme in CSP
   - Not recommended

5. **Option 5: MediaRecorder API**
   - ❌ Less control over resampling
   - ❌ Different API surface
   - Not suitable for this use case

### Constraints

- **CSP Compatibility**: Some websites have strict CSP policies that cannot allow `worker-src`
- **Browser Support**: AudioWorklet requires modern browsers (Chrome 66+, Firefox 76+, Safari 14.1+)
- **Deployment**: Separate processor file must be served from same origin or configured origin
- **Backward Compatibility**: Must support older browsers or strict CSP environments

### Impact, Risks, and Dependencies

**Impact:**
- **Performance**: AudioWorklet provides better performance by running in a separate thread
- **CSP Requirements**: Websites using AudioWorklet need `worker-src` directive
- **Deployment**: Requires serving `audio-processor.js` file alongside widget script

**Risks:**
- **CSP Blocking**: If `worker-src` is not configured, AudioWorklet will fail and fallback is needed
- **File Loading**: Processor file must be accessible from the widget origin
- **Browser Support**: Older browsers may not support AudioWorklet

**Dependencies:**
- AudioWorklet API support in browsers
- Ability to serve `audio-processor.js` from widget origin
- CSP configuration flexibility for websites that can allow `worker-src`

---

## Design Choice and Rationale

**Chosen Approach:** Implement AudioWorklet with separate file (Option 2) as primary method with automatic fallback to ScriptProcessorNode (Option 1).

### Implementation Strategy

1. **Primary Path (AudioWorklet):**
   - Create `audio-processor.js` file with AudioWorklet processor code
   - Serve processor file from same origin as widget script
   - Load processor using `audioWorklet.addModule(processorUrl)` (not blob URL)
   - Process audio in separate thread for better performance

2. **Fallback Path (ScriptProcessorNode):**
   - If AudioWorklet fails to load or is unavailable, automatically fallback to ScriptProcessorNode
   - ScriptProcessorNode runs in main thread but requires no CSP changes
   - Maintains compatibility with strict CSP policies

3. **Detection Logic:**
   - Check for AudioWorklet support
   - Attempt to load processor file
   - Catch errors and fallback gracefully
   - Log which method is being used for debugging

### Rationale

**Why AudioWorklet First:**
- Modern, recommended API by browser vendors
- Better performance (separate thread processing)
- Future-proof as ScriptProcessorNode is deprecated
- Better user experience with improved audio processing performance

**Why Fallback to ScriptProcessorNode:**
- Ensures compatibility with strict CSP policies
- Supports older browsers or environments where AudioWorklet fails
- No CSP changes required for fallback path
- Maintains functionality even when AudioWorklet is unavailable

**Why Separate File (Not Blob URL):**
- More secure than blob URLs (no `blob:` CSP requirement)
- Better CSP compatibility (only requires `worker-src`, not `blob:`)
- Easier to debug and maintain
- Processor code can be cached separately

**Trade-offs:**
- **Deployment Complexity**: Requires serving additional file, but this is minimal overhead
- **CSP Requirements**: Websites wanting best performance need `worker-src`, but fallback ensures compatibility
- **Browser Support**: AudioWorklet requires modern browsers, but fallback covers older browsers

### CSP Requirements

**For AudioWorklet (Primary):**
```http
Content-Security-Policy: 
  script-src 'self' https://askable.gentic.in;
  connect-src 'self' https://askable.gentic.in wss://askable.gentic.in wss://*.askable.gentic.in;
  worker-src 'self' https://askable.gentic.in;
```

**For ScriptProcessorNode (Fallback):**
```http
Content-Security-Policy: 
  script-src 'self' https://askable.gentic.in;
  connect-src 'self' https://askable.gentic.in wss://askable.gentic.in wss://*.askable.gentic.in;
```

### Browser Support

- **AudioWorklet**: Chrome 66+, Firefox 76+, Safari 14.1+, Edge 79+ (widely available since April 2021)
- **ScriptProcessorNode**: All modern browsers (deprecated but still supported)

### Deployment

- Processor file (`audio-processor.js`) must be served from same origin as widget script
- File should be accessible at `/audio-processor.js` or configurable URL
- File should have appropriate CORS headers if served from different origin
- File should be cached appropriately for performance

---

## Implementation Notes

- AudioWorklet processor code extracted to separate file for maintainability
- Fallback logic implemented with try-catch around AudioWorklet initialization
- Logging added to indicate which audio processing method is active
- CSP documentation updated to reflect both options
- Widget documentation updated with migration guide
