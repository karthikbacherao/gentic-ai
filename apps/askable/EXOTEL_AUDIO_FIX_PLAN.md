# Exotel Audio Garbled Issue - Analysis & Fix Plan

## Problem Summary
Test audio (generated μ-law tone) works fine, but Gemini audio sounds garbled after resampling and sending to Exotel.

## 1. Current Implementation Analysis

### Audio Flow:
1. **Gemini Output**: 24kHz, 16-bit PCM (Little Endian), base64 encoded
2. **Buffer Stage**: `ExotelAudioBuffer` accumulates 24kHz PCM chunks
3. **Conversion**: `resampleAudio24kTo8k()` converts:
   - 24kHz 16-bit PCM → 8kHz 16-bit PCM (via `wave-resampler`)
   - 8kHz 16-bit PCM → 8kHz 8-bit μ-law (via `alawmulaw` library)
4. **Alignment Buffer**: Ensures chunks are multiples of 320 bytes
5. **Pacer**: Sends 320-byte chunks every 40ms to Exotel

### Current Code Issues Identified:

#### Issue #1: Format Mismatch (CRITICAL)
**Problem**: Exotel documentation states:
> "Media in the payloads are sent in raw/slin (16-bit, 8kHz, mono PCM (little-endian)) encoded in base64. The same is expected from the client..."

**Current Code**: Converts to **8-bit μ-law (PCMU/G.711)** instead of **16-bit PCM**

**Location**: `resampleAudio24kTo8k()` function, line 553:
```typescript
const mulawBuffer = mulaw.encode(resampledSamples); // ❌ Wrong format!
```

**Impact**: Exotel expects 16-bit PCM but receives 8-bit μ-law, causing garbled playback.

#### Issue #2: Buffer View Potential Problem
**Problem**: When creating `Int16Array` from Buffer, the code uses:
```typescript
const samples = new Int16Array(
  pcmBuffer.buffer,
  pcmBuffer.byteOffset,
  pcmBuffer.length / 2
);
```

**Potential Issue**: If `pcmBuffer` is a slice/subarray, `pcmBuffer.buffer` might reference the original larger buffer, causing incorrect data extraction.

**Impact**: Could read wrong audio samples, causing distortion.

#### Issue #3: Chunk Size Calculation
**Problem**: The code calculates chunk sizes based on μ-law (1 byte/sample) but Exotel expects PCM (2 bytes/sample).

**Location**: Constants and buffer calculations assume 1 byte per sample for output.

**Impact**: Chunk sizes might be incorrect if format changes to PCM.

## 2. Exotel Requirements (from Documentation)

### Format Requirements:
- **Encoding**: raw/slin (16-bit, 8kHz, mono PCM, little-endian)
- **Base64**: Encoded in base64
- **Chunk Size**: 
  - Minimum: 3.2k bytes (100ms = 1600 samples × 2 bytes = 3200 bytes)
  - Maximum: 100k bytes
  - Must be multiple of 320 bytes (20ms = 160 samples × 2 bytes = 320 bytes)

### Key Insight:
Exotel expects **16-bit PCM**, NOT μ-law. The current code is converting to the wrong format.

## 3. Root Cause Analysis

### Primary Cause: Format Mismatch
The code converts Gemini's 24kHz 16-bit PCM → 8kHz 8-bit μ-law, but Exotel expects 8kHz 16-bit PCM.

### Secondary Potential Issues:
1. **Resampling Quality**: `wave-resampler` should handle anti-aliasing, but needs verification
2. **Buffer Alignment**: Complex buffering logic might introduce gaps or overlaps
3. **Byte Order**: Int16Array should handle Little Endian correctly, but needs verification

## 4. Fix Plan

### Fix #1: Remove μ-law Encoding (CRITICAL)
**Action**: Change output format from 8-bit μ-law to 16-bit PCM

**Changes Needed**:
1. Remove μ-law encoding step in `resampleAudio24kTo8k()`
2. Keep resampled 16-bit PCM samples
3. Update chunk size calculations (2 bytes/sample instead of 1)
4. Update constants and comments

**Code Changes**:
```typescript
// OLD (line 551-556):
const mulawBuffer = mulaw.encode(resampledSamples);
const processedData = Buffer.from(mulawBuffer);

// NEW:
const processedData = Buffer.from(resampledSamples.buffer);
```

### Fix #2: Update Chunk Size Constants
**Action**: Update all chunk size calculations to account for 16-bit PCM (2 bytes/sample)

**Changes Needed**:
- `EXOTEL_MIN_CHUNK_SIZE_OUTPUT`: 3200 bytes (100ms × 8000 samples/sec × 2 bytes = 1600 samples)
- `EXOTEL_CHUNK_MULTIPLE`: 320 bytes (20ms × 8000 samples/sec × 2 bytes = 160 samples)
- Update buffer alignment logic

### Fix #3: Verify Buffer Handling
**Action**: Ensure Int16Array extraction is correct

**Verification**:
- Add logging to verify sample count matches expected
- Ensure buffer view doesn't reference wrong memory
- Test with known audio samples

### Fix #4: Test Resampling Quality
**Action**: Verify `wave-resampler` is working correctly

**Verification**:
- Log input/output sample counts
- Verify duration matches (should be same duration, fewer samples)
- Check for aliasing artifacts

### Fix #5: Update Test Audio Generation
**Action**: Update test audio to use 16-bit PCM instead of μ-law

**Changes Needed**:
- `generateTestMulawChunk()` → `generateTestPcmChunk()`
- Generate 8kHz 16-bit PCM tone instead of μ-law

## 5. Implementation Steps

1. **Backup current code** (already in git)
2. **Fix format conversion** (remove μ-law, keep PCM)
3. **Update chunk size constants** (2 bytes/sample)
4. **Update buffer alignment logic** (account for 2 bytes/sample)
5. **Update test audio generation** (PCM instead of μ-law)
6. **Add validation logging** (verify sample counts, durations)
7. **Test with real call** (verify audio quality)

## 6. Testing Checklist

- [ ] Test audio plays correctly (no garbling)
- [ ] Chunk sizes are multiples of 320 bytes
- [ ] Minimum chunk size is 3200 bytes
- [ ] Audio duration matches (no speed issues)
- [ ] No audio gaps or clicks
- [ ] Sample count verification logs are correct
- [ ] Buffer alignment works correctly

## 7. Potential Additional Issues to Investigate

If fix #1 doesn't resolve the issue:

1. **Resampling Library**: Try alternative resampling library or verify `wave-resampler` configuration
2. **Buffer Overlaps**: Check if buffering logic causes sample duplication or gaps
3. **Timing Issues**: Verify pacer timing matches audio duration
4. **Endianness**: Double-check byte order (should be Little Endian)
5. **Mono Channel**: Ensure audio is mono (not stereo)

## 8. Expected Outcome

After implementing Fix #1:
- Audio format matches Exotel requirements (16-bit PCM)
- Chunk sizes are correct (multiples of 320 bytes)
- Audio should play clearly without garbling
- Test audio should also work (updated to PCM format)

