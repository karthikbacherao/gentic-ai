# Widget Session API Troubleshooting

## Understanding the 500 Error

The `/api/askable/widget-session` endpoint returns a 500 error when it fails to create an ephemeral token from Google's API.

### Common Causes

1. **Google API Endpoint Not Available**
   - The endpoint `https://generativelanguage.googleapis.com/v1alpha/authTokens` might not be publicly available
   - This API might require special access or OAuth authentication
   - The endpoint URL or request format might be incorrect

2. **API Key Issues**
   - API key might not have the required permissions
   - API key might be invalid or expired
   - API key might not support the `v1alpha` API

3. **Request Format Issues**
   - The request body structure might be incorrect
   - Required fields might be missing
   - Field names might be wrong

### How to Debug

1. **Check Server Logs**
   ```bash
   # In your Next.js dev server terminal, look for:
   [widget-session] Token creation failed: {...}
   ```

2. **Check Browser Console**
   - Open browser DevTools (F12)
   - Go to Network tab
   - Find the failed request to `/api/askable/widget-session`
   - Check the Response tab for detailed error message

3. **Check the Error Response**
   The API now returns detailed error information:
   ```json
   {
     "error": "Error message from Google API",
     "details": "HTTP status details",
     "fullError": "Full error response from Google",
     "apiEndpoint": "The endpoint that was called"
   }
   ```

### Current Implementation

The code attempts to call:
```
POST https://generativelanguage.googleapis.com/v1alpha/authTokens?key=YOUR_API_KEY
```

With body:
```json
{
  "uses": 1,
  "ttl": "300s",
  "liveConnectConstraints": {
    "systemInstruction": {
      "parts": [{"text": "system prompt"}]
    },
    "responseModalities": ["AUDIO"],
    "automaticActivityDetection": true
  }
}
```

### Possible Solutions

#### Option 1: Verify Google API Documentation
Check if the ephemeral token API is publicly available:
- Google AI Studio: https://aistudio.google.com/
- Google GenAI SDK docs: https://github.com/google/generative-ai-js

#### Option 2: Use Direct API Key (Temporary Workaround)
For testing, you can modify the route to return the API key directly (less secure):

```typescript
// TEMPORARY: Return API key directly for testing
// WARNING: This exposes your API key to the client - only for development!
return NextResponse.json({
  token: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
  expiresIn: 300,
});
```

#### Option 3: Use Google GenAI SDK
If the SDK supports token creation, use it instead of REST API:

```typescript
import { GoogleGenAI } from '@google/genai';

const genAI = new GoogleGenAI({ apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY });
// Check if genAI has authTokens.create method
```

### Next Steps

1. **Check the actual error** in server logs or browser console
2. **Verify the Google API endpoint** exists and is accessible
3. **Consider using the SDK** if available instead of REST API
4. **Implement fallback** to direct API key for testing if needed

### Security Note

The ephemeral token approach is designed to:
- Hide the system prompt from the client
- Prevent API key exposure
- Enforce constraints server-side

If ephemeral tokens aren't available, you'll need to:
- Accept that the system prompt might be visible (if sent client-side)
- Use the API key directly (less secure, but functional)
- Implement server-side proxy for all Gemini API calls (more complex)

