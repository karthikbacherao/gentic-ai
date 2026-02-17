# Content Security Policy (CSP) Options for Askable-ws Widget

This document outlines different approaches to handle Content Security Policy requirements for the Askable-ws widget, specifically regarding audio processing implementation.

## Problem Statement

The Askable-ws widget needs to process audio for voice interactions. Different audio processing APIs have different CSP requirements. Some websites prefer stricter CSP policies that avoid `worker-src` or `blob:` directives.

## Current Implementation (Option 1: ScriptProcessorNode)

**Status:** ✅ **IMPLEMENTED**

The widget now uses **ScriptProcessorNode** instead of AudioWorklet. This completely eliminates the need for `worker-src` in CSP directives and avoids blob URLs.

### Required CSP Directives

```http
Content-Security-Policy: 
  script-src 'self' https://askable.gentic.in;
  connect-src 'self' https://askable.gentic.in wss://askable.gentic.in wss://*.askable.gentic.in;
```

**Note:** 
- ✅ No `worker-src` directive required!
- ✅ No `blob:` directive required!
- ✅ Only `script-src` is needed (which you already need for the widget script itself)

### How It Works

1. **ScriptProcessorNode**: Uses `createScriptProcessor()` instead of `audioWorklet.addModule()`
2. **Main Thread Processing**: Audio processing happens in the main thread (no worker scripts)
3. **Inline Resampling**: Resampling logic runs directly in the `onaudioprocess` callback
4. **No External Files**: No separate processor file needed - everything is in the main widget script

### Browser Support

- ✅ **Excellent** - Still supported in all modern browsers for backward compatibility
- ✅ Works in Chrome, Firefox, Safari, Edge (all versions)
- ✅ Works in mobile browsers (iOS Safari, Chrome Android, etc.)
- ⚠️ Officially deprecated but "isn't going anywhere anytime soon"
- ⚠️ No removal timeline announced by browser vendors

### Deployment Requirements

- ✅ **No additional files needed** - Everything is bundled in the widget script
- ✅ **No CORS concerns** - No external file loading
- ✅ **Simpler deployment** - Just deploy the widget script

---

## Alternative Options

### Option 2: AudioWorklet with Separate File

**Status:** ⚠️ **NOT IMPLEMENTED** (but available as alternative)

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
| **Option 1: ScriptProcessorNode** (Current) | ❌ **NO** | ❌ No | ❌ No | ✅ Excellent | ⚠️ Good | ✅ **IMPLEMENTED** |
| Option 2: Separate File (AudioWorklet) | ✅ Yes | ❌ No | ✅ Yes | ✅ Excellent | ✅ Excellent | ⚠️ Available |
| Option 3: Blob URLs (Legacy) | ✅ Yes | ⚠️ Yes (`blob:`) | ❌ No | ✅ Excellent | ✅ Excellent | ❌ Not Recommended |
| Option 4: Data URLs | ✅ Yes | ⚠️ Yes (`data:`) | ❌ No | ⚠️ Limited | ✅ Excellent | ❌ Not Recommended |
| Option 5: MediaRecorder | ❌ No | ❌ No | ❌ No | ✅ Excellent | ⚠️ Variable | ❌ Not Suitable |

**Key Takeaway:** Only **Option 1 (ScriptProcessorNode)** completely avoids the `worker-src` requirement!

---

## Migration Guide

### From AudioWorklet to ScriptProcessorNode (Current Implementation)

If you're upgrading from an older AudioWorklet implementation:

1. **Update CSP**: Remove `worker-src` directive (no longer needed)
2. **Remove processor file**: No need to serve `audio-processor.js` anymore
3. **Test**: Verify the widget loads and processes audio correctly

**Before:**
```http
Content-Security-Policy: 
  worker-src 'self' https://askable.gentic.in;
```

**After:**
```http
Content-Security-Policy: 
  script-src 'self' https://askable.gentic.in;
  connect-src 'self' https://askable.gentic.in wss://askable.gentic.in wss://*.askable.gentic.in;
```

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

### Fallback to AudioWorklet

If you want to use AudioWorklet instead, you can implement Option 2:

```typescript
try {
  await this.audioContext.audioWorklet.addModule(processorUrl);
  // Use AudioWorklet
} catch (error) {
  logger.warn('AudioWorklet not available, falling back to ScriptProcessorNode');
  // Fallback to ScriptProcessorNode
  this.processor = this.audioContext.createScriptProcessor(4096, 1, 1);
  // ... implement ScriptProcessorNode logic
}
```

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

**Current Implementation:** Option 1 (ScriptProcessorNode) ✅
- No `worker-src` required
- No `blob:` required
- Clean CSP configuration
- Maximum compatibility
- Recommended for production use

**Future Considerations:**
- Option 2 (AudioWorklet with separate file) can be implemented if you want the modern API
- Monitor ScriptProcessorNode deprecation status
- Consider fallback strategy if ScriptProcessorNode is removed in future
