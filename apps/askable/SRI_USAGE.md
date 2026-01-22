# Subresource Integrity (SRI) Usage Guide

This document explains how to use Subresource Integrity (SRI) hashes with Askable widget scripts to ensure script integrity and prevent tampering.

## What is SRI?

Subresource Integrity (SRI) is a security feature that allows browsers to verify that resources they fetch (like scripts) have been delivered without unexpected manipulation. It works by comparing a hash of the fetched resource against a known hash provided in the script tag.

## How It Works

1. **Build Process**: When you build a widget script, a SHA-384 hash is automatically generated
2. **Hash Storage**: The hash is stored in `public/sri-hashes.json`
3. **Script Tag**: Include the hash in your script tag's `integrity` attribute
4. **Browser Validation**: The browser validates the script against the hash before executing it

## Getting the SRI Hash

### Method 1: From JSON File

After building the widget, check `public/sri-hashes.json`:

```json
{
  "askable-ws.js": {
    "hash": "sha384-NWgAiH06DW/PwL5bL8jd6u0w5QwaB8YW/8mxwjNtZp7h3GFsp6mxqfB4CsTevOC4",
    "algorithm": "sha384",
    "size": 207653,
    "lastModified": "2026-01-22T10:45:53.409Z",
    "generatedAt": "2026-01-22T10:45:53.409Z"
  }
}
```

### Method 2: Generate Hash Manually

Run the SRI generation script:

```bash
# Generate hash for all widget scripts
npm run generate-sri

# Generate hash for specific script
node scripts/generate-sri.js askable-ws.js
```

### Method 3: Programmatically (Server-Side)

Use the SRI utility in your Next.js code:

```typescript
import { getSRIHash, generateScriptTagWithSRI } from '@/lib/sri';

// Get hash for a specific script
const hash = getSRIHash('askable-ws.js');
// Returns: "sha384-NWgAiH06DW/PwL5bL8jd6u0w5QwaB8YW/8mxwjNtZp7h3GFsp6mxqfB4CsTevOC4"

// Generate complete script tag with SRI
const scriptTag = generateScriptTagWithSRI(
  'https://askable.gentic.in/askable-ws.js',
  'askable-ws.js',
  { 'data-site-id': 'your-agent-id' }
);
```

## Usage Examples

### Basic HTML Script Tag

```html
<script 
  src="https://askable.gentic.in/askable-ws.js"
  integrity="sha384-NWgAiH06DW/PwL5bL8jd6u0w5QwaB8YW/8mxwjNtZp7h3GFsp6mxqfB4CsTevOC4"
  crossorigin="anonymous"
  data-site-id="your-agent-id"
></script>
```

### Next.js Script Component

```tsx
import Script from 'next/script';
import { getSRIHash } from '@/lib/sri';

export default function MyPage() {
  const sriHash = getSRIHash('askable-ws.js');
  
  return (
    <>
      <Script
        src="https://askable.gentic.in/askable-ws.js"
        integrity={sriHash || undefined}
        crossOrigin="anonymous"
        data-site-id="your-agent-id"
        strategy="afterInteractive"
      />
    </>
  );
}
```

### React Component with SRI

```tsx
import { useEffect } from 'react';
import { getSRIHash } from '@/lib/sri';

export function AskableWidget({ siteId }: { siteId: string }) {
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://askable.gentic.in/askable-ws.js';
    script.setAttribute('data-site-id', siteId);
    
    const sriHash = getSRIHash('askable-ws.js');
    if (sriHash) {
      script.integrity = sriHash;
      script.crossOrigin = 'anonymous';
    }
    
    document.body.appendChild(script);
    
    return () => {
      document.body.removeChild(script);
    };
  }, [siteId]);
  
  return null;
}
```

## Important Notes

### 1. Always Include `crossorigin="anonymous"`

The `crossorigin` attribute is required for SRI to work with cross-origin resources:

```html
<script 
  src="https://askable.gentic.in/askable-ws.js"
  integrity="sha384-..."
  crossorigin="anonymous"
></script>
```

### 2. Update Hash After Rebuilding

**Important**: If you rebuild the widget script, the hash will change. You must update the `integrity` attribute in your script tags, otherwise the browser will reject the script.

### 3. Hash Mismatch Behavior

If the script hash doesn't match:
- The browser will **not execute** the script
- A console error will be logged: `Failed to find a valid digest in the 'integrity' attribute`
- The script will fail to load

### 4. Development vs Production

- **Development**: You may want to skip SRI for faster iteration
- **Production**: Always use SRI to ensure script integrity

### 5. CDN Considerations

If you're using a CDN:
- Ensure the CDN serves the exact same file (no modifications)
- Some CDNs may modify scripts (minification, compression) which will break SRI
- Test SRI with your CDN before deploying

## Troubleshooting

### Script Fails to Load

**Error**: `Failed to find a valid digest in the 'integrity' attribute`

**Solutions**:
1. Verify the hash matches the current script file
2. Regenerate the hash: `npm run generate-sri`
3. Check that the script file hasn't been modified
4. Ensure `crossorigin="anonymous"` is set

### Hash Not Found

**Error**: `getSRIHash()` returns `null`

**Solutions**:
1. Build the widget first: `npm run widget-build:askable-ws`
2. Run SRI generation: `npm run generate-sri`
3. Check that `public/sri-hashes.json` exists and contains the script

### CORS Issues

**Error**: CORS policy errors

**Solutions**:
1. Ensure `crossorigin="anonymous"` is set
2. Verify your server/CDN allows cross-origin requests
3. Check CORS headers on the script endpoint

## Security Benefits

1. **Tampering Prevention**: Prevents attackers from modifying the script in transit
2. **CDN Security**: Protects against compromised CDNs
3. **Man-in-the-Middle Protection**: Detects MITM attacks that modify scripts
4. **Supply Chain Security**: Ensures the script hasn't been tampered with

## Best Practices

1. ✅ Always use SRI in production
2. ✅ Update hashes after every script rebuild
3. ✅ Store hashes in version control
4. ✅ Automate hash generation in CI/CD
5. ✅ Test SRI in staging before production
6. ✅ Monitor for hash mismatch errors

## Automation

### CI/CD Integration

Add to your build pipeline:

```yaml
# Example GitHub Actions
- name: Build widget
  run: npm run widget-build:askable-ws

- name: Generate SRI hashes
  run: npm run generate-sri

- name: Commit SRI hashes
  run: |
    git add public/sri-hashes.json
    git commit -m "Update SRI hashes" || exit 0
```

### Pre-commit Hook

Ensure hashes are up-to-date before committing:

```bash
#!/bin/sh
# .git/hooks/pre-commit

npm run generate-sri
git add public/sri-hashes.json
```

## References

- [MDN: Subresource Integrity](https://developer.mozilla.org/en-US/docs/Web/Security/Subresource_Integrity)
- [W3C SRI Specification](https://www.w3.org/TR/SRI/)
- [SECURITY.md](./SECURITY.md) - Main security documentation
