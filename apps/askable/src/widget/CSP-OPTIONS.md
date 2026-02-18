# Content Security Policy (CSP) Options for Askable-ws Widget

This document outlines different approaches to handle Content Security Policy requirements for the Askable-ws widget, specifically regarding audio processing implementation.

## Problem Statement

The Askable-ws widget needs to process audio for voice interactions. Different audio processing APIs have different CSP requirements. Some websites prefer stricter CSP policies that avoid `worker-src` or `blob:` directives.

## Current Implementation (Hybrid: AudioWorklet with Fallback)

**Status:** ✅ **IMPLEMENTED** (v0.2.0)

The widget now uses a **hybrid approach**: it tries **AudioWorklet with separate file** (Option 2) first for better performance, and automatically falls back to **ScriptProcessorNode** (Option 1) if AudioWorklet is unavailable or fails to load. This provides the best of both worlds: modern API with better performance when available, and maximum compatibility with strict CSP policies when needed.

### How It Works

1. **Primary Path (AudioWorklet)**: 
   - Attempts to load `audio-processor.js` from the widget origin
   - Uses `audioWorklet.addModule(processorUrl)` with separate file (not blob URL)
   - Processes audio in a separate thread for better performance
   - Requires `worker-src` CSP directive

2. **Fallback Path (ScriptProcessorNode)**:
   - Automatically used if AudioWorklet fails or is unavailable
   - Uses `createScriptProcessor()` in the main thread
   - No CSP changes required (no `worker-src` needed)
   - Ensures compatibility with strict CSP policies

3. **Automatic Detection**:
   - Widget detects AudioWorklet support
   - Attempts to load processor file
   - Falls back gracefully on any error
   - Logs which method is active for debugging

### CSP Requirements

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

**Note:** 
- If you can set `worker-src`, the widget will use AudioWorklet for better performance
- If you cannot set `worker-src`, the widget automatically falls back to ScriptProcessorNode
- No `blob:` directive required (uses separate file, not blob URL)

### Browser Support

**AudioWorklet (Primary):**
- ✅ **Chrome**: Supported since version 66 (April 2018)
- ✅ **Firefox**: Supported since version 76 (May 2020)
- ✅ **Safari**: Supported since version 14.1 (April 2021)
- ✅ **Edge**: Supported since version 79 (January 2020)
- ✅ **Safari iOS**: Supported since version 14.5 (April 2021)
- ✅ **Chrome Android**: Supported
- ✅ **Firefox Android**: Supported
- ✅ **Samsung Internet**: Supported since version 9.2

**ScriptProcessorNode (Fallback):**
- ✅ **Excellent** - Still supported in all modern browsers for backward compatibility
- ✅ Works in Chrome, Firefox, Safari, Edge (all versions)
- ✅ Works in mobile browsers (iOS Safari, Chrome Android, etc.)
- ⚠️ Officially deprecated but "isn't going anywhere anytime soon"

### Deployment Requirements

**AudioWorklet (Primary):**
- ✅ **Processor file required**: `audio-processor.js` must be served from same origin as widget script
- ✅ **File location**: Typically at `/audio-processor.js` or same path as widget script
- ✅ **CORS**: File should have appropriate CORS headers if served from different origin

**ScriptProcessorNode (Fallback):**
- ✅ **No additional files needed** - Everything is bundled in the widget script
- ✅ **No CORS concerns** - No external file loading
- ✅ **Simpler deployment** - Just deploy the widget script

---

## Alternative Options

### Option 2: AudioWorklet with Separate File

**Status:** ✅ **IMPLEMENTED** (Primary method in v0.2.0)

**Pros:**
- ✅ Modern API (recommended by browser vendors)
- ✅ Better performance (runs in separate thread)
- ✅ Future-proof

**Cons:**
- ⚠️ Requires `worker-src` in CSP
- ⚠️ Requires separate processor file (`audio-processor.js`)
- ⚠️ More complex deployment

**Implementation Approach:**
- Load AudioWorklet processor from a separate JavaScript file
- Use `audioWorklet.addModule(processorUrl)` instead of blob URL
- Processor file must be served from same origin or configured origin

**CSP Requirements:**
```http
Content-Security-Policy: 
  script-src 'self' https://askable.gentic.in;
  connect-src 'self' https://askable.gentic.in wss://askable.gentic.in wss://*.askable.gentic.in;
  worker-src 'self' https://askable.gentic.in;
```

**Browser Support:**
- ✅ **Chrome**: Supported since version 66 (April 2018)
- ✅ **Firefox**: Supported since version 76 (May 2020)
- ✅ **Safari**: Supported since version 14.1 (April 2021)
- ✅ **Edge**: Supported since version 79 (January 2020)
- ✅ **Safari iOS**: Supported since version 14.5 (April 2021)
- ✅ **Chrome Android**: Supported
- ✅ **Firefox Android**: Supported
- ✅ **Samsung Internet**: Supported since version 9.2

**Overall Status:** Widely available across modern browsers since April 2021. Requires HTTPS (secure context).

**When to Use:**
- If you can set `worker-src` in CSP
- If you want the modern, recommended API
- If performance is critical

---

### Option 3: AudioWorklet with Blob URLs (Legacy)

**Status:** ❌ **NOT RECOMMENDED**

**Pros:**
- Keeps AudioWorklet API
- No separate file needed

**Cons:**
- ❌ Requires `blob:` in CSP (`worker-src blob:`)
- ❌ Many organizations avoid `blob:` for security reasons
- ❌ Less secure than separate file approach

**CSP Requirements:**
```http
Content-Security-Policy: 
  script-src 'self' https://askable.gentic.in;
  connect-src 'self' https://askable.gentic.in wss://askable.gentic.in wss://*.askable.gentic.in;
  worker-src 'self' blob:;
```

**When to Use:**
- Not recommended - use Option 1 (ScriptProcessorNode) or Option 2 (separate file) instead

---

### Option 4: Data URLs Instead of Blob URLs

**Status:** ❌ **NOT RECOMMENDED**

**Pros:**
- Keeps AudioWorklet API
- May work in some browsers

**Cons:**
- ❌ Still requires CSP changes (`data:` scheme)
- ❌ Browser compatibility issues (Safari had bugs)
- ❌ Less secure than blob URLs
- ❌ Not a true solution to CSP concerns

**Implementation:**
```typescript
const reader = new FileReader();
reader.onload = () => {
  await this.audioContext.audioWorklet.addModule(reader.result as string);
};
reader.readAsDataURL(new Blob([...code...], { type: 'application/javascript' }));
```

**CSP Requirements:**
```http
Content-Security-Policy: 
  script-src 'self' https://askable.gentic.in;
  connect-src 'self' https://askable.gentic.in wss://askable.gentic.in wss://*.askable.gentic.in;
  worker-src 'self' data:;
```

**When to Use:**
- Not recommended - use Option 1 (ScriptProcessorNode) or Option 2 (separate file) instead

---

### Option 5: MediaRecorder API

**Status:** ❌ **NOT SUITABLE**

**Pros:**
- No blob URLs for processing

**Cons:**
- ❌ Less control over resampling
- ❌ Different API surface
- ❌ May not meet quality requirements
- ❌ More complex implementation

**When to Use:**
- Not recommended for this use case

---

## Comparison Table

| Option | CSP `worker-src` Required | CSP Blob Required | External File | Browser Support | Performance | Status |
|--------|-------------------------|------------------|---------------|-----------------|-------------|--------|
| **Option 1: ScriptProcessorNode** (Fallback) | ❌ **NO** | ❌ No | ❌ No | ✅ Excellent | ⚠️ Good | ✅ **IMPLEMENTED** (Fallback) |
| **Option 2: Separate File (AudioWorklet)** (Primary) | ✅ Yes | ❌ No | ✅ Yes | ✅ Excellent | ✅ Excellent | ✅ **IMPLEMENTED** (Primary) |
| Option 3: Blob URLs (Legacy) | ✅ Yes | ⚠️ Yes (`blob:`) | ❌ No | ✅ Excellent | ✅ Excellent | ❌ Not Recommended |
| Option 4: Data URLs | ✅ Yes | ⚠️ Yes (`data:`) | ❌ No | ⚠️ Limited | ✅ Excellent | ❌ Not Recommended |
| Option 5: MediaRecorder | ❌ No | ❌ No | ❌ No | ✅ Excellent | ⚠️ Variable | ❌ Not Suitable |

**Key Takeaway:** The widget now uses **Option 2 (AudioWorklet with separate file)** as primary method for better performance, with automatic fallback to **Option 1 (ScriptProcessorNode)** for maximum CSP compatibility!

---

## Migration Guide

### Upgrading to v0.2.0 (Hybrid Implementation)

The widget now automatically tries AudioWorklet first and falls back to ScriptProcessorNode. No action required for most deployments.

**For Best Performance (Recommended):**
1. **Deploy processor file**: Ensure `audio-processor.js` is served from same origin as widget script
2. **Update CSP**: Add `worker-src` directive to allow AudioWorklet
3. **Test**: Verify widget uses AudioWorklet (check browser console logs)

**CSP Configuration:**
```http
Content-Security-Policy: 
  script-src 'self' https://askable.gentic.in;
  connect-src 'self' https://askable.gentic.in wss://askable.gentic.in wss://*.askable.gentic.in;
  worker-src 'self' https://askable.gentic.in;
```

**For Maximum Compatibility (Strict CSP):**
1. **No CSP changes needed**: Widget automatically falls back to ScriptProcessorNode
2. **No processor file needed**: Fallback doesn't require external files
3. **Test**: Verify widget works correctly (will use ScriptProcessorNode)

**CSP Configuration:**
```http
Content-Security-Policy: 
  script-src 'self' https://askable.gentic.in;
  connect-src 'self' https://askable.gentic.in wss://askable.gentic.in wss://*.askable.gentic.in;
```

### From Previous AudioWorklet (Blob URL) Implementation

If you're upgrading from an older AudioWorklet implementation using blob URLs:

1. **Update CSP**: Change from `worker-src 'self' blob:` to `worker-src 'self' https://askable.gentic.in`
2. **Deploy processor file**: Ensure `audio-processor.js` is accessible
3. **Remove blob URL code**: Widget now uses separate file automatically
4. **Test**: Verify widget loads and processes audio correctly

---

## Troubleshooting

### Audio Processing Not Working

**Error:** `ScriptProcessorNode is deprecated`

**Solutions:**
1. This is just a deprecation warning - the API still works
2. The widget will continue to function normally
3. Consider implementing Option 2 (AudioWorklet with separate file) if you want to use the modern API

### CSP Still Blocking

**Error:** `Refused to load the script '...' because it violates the following Content Security Policy directive`

**Solutions:**
1. Ensure `script-src` includes the origin where the widget script is hosted
2. Check that `connect-src` allows WebSocket connections
3. Verify no other CSP directives are blocking the widget

### Checking Which Method is Active

The widget automatically selects the best available method. To check which method is being used:

1. **Browser Console**: Check console logs for `[AudioResampler] Using AudioWorklet` or `[AudioResampler] Using ScriptProcessorNode fallback`
2. **CSP Configuration**: If `worker-src` is set and processor file is accessible, AudioWorklet will be used
3. **Performance**: AudioWorklet provides better performance (separate thread), ScriptProcessorNode runs in main thread

### Troubleshooting AudioWorklet

**Error:** `Failed to load audio-processor.js`

**Solutions:**
1. Ensure `audio-processor.js` is deployed and accessible from widget origin
2. Check file path matches widget script location
3. Verify CORS headers if served from different origin
4. Widget will automatically fallback to ScriptProcessorNode

**Error:** `Refused to load the script 'audio-processor.js' because it violates CSP`

**Solutions:**
1. Add `worker-src` directive to CSP: `worker-src 'self' https://askable.gentic.in`
2. Or allow widget to use ScriptProcessorNode fallback (no CSP changes needed)

---

## Security Considerations

### Why Avoid `worker-src`?

1. **CSP Simplicity**: Fewer directives mean simpler CSP configuration
2. **Broader Compatibility**: Some organizations have strict CSP policies
3. **Easier Deployment**: No need to serve additional processor files

### Why ScriptProcessorNode is Safe

1. **No Worker Scripts**: Processes audio in main thread (no separate worker context)
2. **No External Files**: All code is in the widget script itself
3. **Same Origin**: No cross-origin concerns
4. **Deprecated but Functional**: Still widely supported despite deprecation

---

## References

- [MDN: ScriptProcessorNode](https://developer.mozilla.org/en-US/docs/Web/API/ScriptProcessorNode) (deprecated but still supported)
- [MDN: AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet)
- [MDN: Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP)
- [Can I Use: AudioWorklet](https://caniuse.com/wf-audio-worklet)

---

## Summary

**Current Implementation:** Hybrid Approach (v0.2.0) ✅
- **Primary**: AudioWorklet with separate file (Option 2) - Modern API, better performance
- **Fallback**: ScriptProcessorNode (Option 1) - Maximum CSP compatibility
- Automatic detection and fallback
- No `blob:` required (uses separate file, not blob URL)
- Best performance when AudioWorklet is available
- Maximum compatibility when strict CSP policies prevent `worker-src`

**Benefits:**
- ✅ Modern API with better performance (AudioWorklet)
- ✅ Automatic fallback for compatibility (ScriptProcessorNode)
- ✅ No breaking changes - works with existing CSP configurations
- ✅ Future-proof - ready for AudioWorklet when CSP allows it

**Deployment:**
- Deploy `audio-processor.js` alongside widget script for best performance
- Add `worker-src` to CSP for AudioWorklet support
- Widget works without changes for strict CSP policies (uses fallback)
