import { NextRequest, NextResponse } from 'next/server';
import { checkQuota, incrementQuota } from '@/lib/redis';
import { getAgentConfigBySiteId, validateOrigin } from '@/lib/db/agentConfig';

export const runtime = 'nodejs';

/**
 * Generate language instructions based on language code
 */
function getLanguageInstructions(language?: string): string {
  const lang = (language || 'en').trim().toLowerCase();
  
  const languageInstruction = 
    lang === 'en' ? 'Speak in English (US)' :
    lang === 'hi' ? 'Speak in Hindi' :
    lang === 'mr' ? 'Speak in Marathi' :
    lang === 'ta' ? 'Speak in Tamil' :
    lang === 'te' ? 'Speak in Telugu' :
    lang === 'bn' ? 'Speak in Bengali' :
    lang === 'kn' ? 'Speak in Kannada' :
    lang === 'ml' ? 'Speak in Malayalam' :
    lang === 'de' ? 'Speak in German' :
    lang === 'th' ? 'Speak in Thai' :
    'Speak in English (US)';

  return `
Language Instructions: ${languageInstruction}. 
- When English is the chosen language, speak in plain English. 
- When an Indian Language is selected, speak in code-mixed Indian language using English words when appropriate and when necessary but keep the English words to a minimum. Choose words like 'product', 'service', 'order', 'delivery', and other business-related terms as code-mixed English words and use others as required.
- Speak in a friendly, professional language that shows care for the customer.
`;
}

/**
 * Enhance system prompt with language instructions
 */
function enhanceSystemPromptWithLanguage(systemPrompt: string, language?: string): string {
  const languageInstructions = getLanguageInstructions(language);
  return `${systemPrompt}\n\n${languageInstructions}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { siteId, fingerprint, bypassQuota, language } = body;
    
    console.log('[widget-session] 📥 Request received:', {
      siteId,
      hasFingerprint: !!fingerprint,
      bypassQuota,
      language: language || 'not provided (defaults to en)',
    });

    if (!siteId) {
      return NextResponse.json(
        { error: 'siteId is required' },
        { status: 400 }
      );
    }

    if (!fingerprint) {
      return NextResponse.json(
        { error: 'fingerprint is required' },
        { status: 400 }
      );
    }

    // Security Check 1: Validate Origin header
    const origin = request.headers.get('origin');
    if (!origin) {
      return NextResponse.json(
        { error: 'Origin header is required' },
        { status: 400 }
      );
    }

    // Get agent configuration
    const agentConfig = await getAgentConfigBySiteId(siteId);
    if (!agentConfig) {
      return NextResponse.json(
        { error: 'Agent not found or inactive' },
        { status: 404 }
      );
    }

    // Validate origin against allowed domains
    if (!validateOrigin(origin, agentConfig.allowedDomains || [])) {
      return NextResponse.json(
        { error: 'Origin not allowed' },
        { status: 403 }
      );
    }

    // Security Check 2: Quota check using browser fingerprint
    // Allow bypass in safe local/test conditions to avoid blocking developer testing
    const isLocalOrigin =
      origin.startsWith('http://localhost') ||
      origin.startsWith('http://127.0.0.1') ||
      origin.startsWith('http://0.0.0.0') ||
      origin.includes('localhost') ||
      origin.includes('127.0.0.1');

    const allowBypassEnv =
      process.env.ASKABLE_WIDGET_BYPASS_QUOTA === 'true' ||
      process.env.NODE_ENV === 'development' ||
      process.env.NODE_ENV !== 'production'; // More lenient - allow in any non-production env

    // Bypass quota if: (bypassQuota flag OR local origin) AND environment allows it
    const shouldBypassQuota = Boolean(
      (bypassQuota || isLocalOrigin) && allowBypassEnv
    );

    if (shouldBypassQuota) {
      console.log('[widget-session] Quota bypass enabled for local/test session', {
        origin,
        siteId,
        bypassQuota,
        isLocalOrigin,
        allowBypassEnv,
        language,
      });
    } else {
      const hasQuota = await checkQuota(fingerprint);
      if (!hasQuota) {
        return NextResponse.json(
          { error: 'Daily quota exceeded. Please try again tomorrow.' },
          { status: 429 }
        );
      }

      // Increment quota counter only when not bypassing
      await incrementQuota(fingerprint);
    }

    // Enhance system prompt with language instructions
    console.log('[widget-session] 📝 Enhancing system prompt with language instructions:', {
      language: language || 'en (default)',
      originalPromptLength: agentConfig.systemPrompt?.length || 0,
    });
    const enhancedSystemPrompt = enhanceSystemPromptWithLanguage(
      agentConfig.systemPrompt,
      language
    );
    console.log('[widget-session] ✅ Enhanced prompt created:', {
      enhancedPromptLength: enhancedSystemPrompt.length,
      languageInstructionsAdded: true,
    });

    // Create ephemeral token using Google REST API with correct endpoint format
    // Endpoint: /v1alpha/projects/{project}/locations/global/authTokens:create
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    const projectId = process.env.GCP_PROJECT_ID;
    const googleCredentials = process.env.GOOGLE_CREDENTIALS; // Service account token (optional)

    if (!apiKey) {
      console.error('[widget-session] GOOGLE_GENERATIVE_AI_API_KEY is not set');
      return NextResponse.json(
        { error: 'Server configuration error: API key not set' },
        { status: 500 }
      );
    }

    // Try to create ephemeral token if project ID is available
    if (projectId) {
      try {
        // Use Bearer token if available (service account), otherwise use API key
        const authToken = googleCredentials || apiKey;
        
        const tokenResponse = await fetch(
          `https://generativelanguage.googleapis.com/v1alpha/projects/${projectId}/locations/global/authTokens:create`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${authToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              config: {
                uses: 1,
                liveConnectConstraints: {
                  model: 'models/gemini-2.0-flash-exp',
                  system_instruction: {
                    parts: [
                      {
                        text: enhancedSystemPrompt,
                      },
                    ],
                  },
                  generation_config: {
                    response_modalities: ['AUDIO'],
                  },
                },
              },
            }),
          }
        );

        if (tokenResponse.ok) {
          const tokenData = await tokenResponse.json();
          const token = tokenData.token || tokenData.accessToken || tokenData.access_token;

          if (token) {
            console.log('[widget-session] Successfully created ephemeral token');
            return NextResponse.json({
              token: token,
              expiresIn: 300, // seconds (5 minutes)
            });
          }
        } else {
          const errorText = await tokenResponse.text();
          console.error('[widget-session] Ephemeral token creation failed:', {
            status: tokenResponse.status,
            statusText: tokenResponse.statusText,
            error: errorText,
          });
          // Fall through to API key fallback
        }
      } catch (fetchError: any) {
        console.error('[widget-session] Error creating ephemeral token:', {
          message: fetchError.message,
          stack: fetchError.stack,
        });
        // Fall through to API key fallback
      }
    }

    // Fallback: Return API key and system prompt if ephemeral token creation fails
    // The widget will use the API key and pass systemInstruction in the config
    // Note: enhancedSystemPrompt is already created above with language instructions
    console.log('[widget-session] Using API key fallback (ephemeral token not available or failed)');
    return NextResponse.json({
      token: apiKey,
      systemPrompt: enhancedSystemPrompt,
      expiresIn: null,
      note: 'Using API key directly. System prompt will be set in live.connect() config.',
    });

  } catch (error: any) {
    console.error('[widget-session] Unexpected error:', {
      message: error?.message,
      stack: error?.stack,
      name: error?.name,
      cause: error?.cause,
    });
    
    // Handle specific Google API errors
    if (error?.message?.includes('authTokens')) {
      return NextResponse.json(
        { 
          error: 'Failed to create authentication token',
          details: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error?.message || 'Unknown error occurred',
      },
      { status: 500 }
    );
  }
}

// Handle OPTIONS for CORS
export async function OPTIONS(request: NextRequest) {
  const origin = request.headers.get('origin');
  
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': origin || '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Origin',
      'Access-Control-Max-Age': '86400',
    },
  });
}

