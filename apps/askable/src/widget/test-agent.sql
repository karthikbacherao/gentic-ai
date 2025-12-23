-- SQL INSERT statement to create a test AskbAgent for widget testing
-- This creates an active agent with a system prompt and allowed domains configuration

INSERT INTO "AskbAgent" (
  "id",
  "tenantId",
  "userId",
  "name",
  "type",
  "status",
  "knowledgeSourceIds",
  "configuration",
  "createdAt",
  "updatedAt"
) VALUES (
  'test-widget-agent-001',  -- Use a simple test ID, or generate a cuid: gen_random_uuid()::text
  'test-tenant-001',        -- Tenant ID for testing
  'test-user-001',          -- User ID for testing
  'Test Widget Agent',      -- Agent name
  'qna',                    -- Agent type: 'qna' or 'support'
  'active',                 -- Status: 'active' to make it findable by the widget
  ARRAY[]::text[],          -- Empty knowledge source IDs array
  '{
    "systemPrompt": "You are a helpful and professional voice AI assistant. Your primary purpose is to listen to user questions and provide accurate, concise, and helpful answers in a conversational, spoken format. Keep responses brief (1-3 sentences) and optimized for voice interaction. Always be helpful, professional, and friendly.",
    "allowedDomains": [
      "localhost",
      "127.0.0.1",
      "*.localhost",
      "localhost:3000",
      "localhost:8080"
    ]
  }'::jsonb,                -- Configuration JSON with systemPrompt and allowedDomains
  NOW(),                    -- Created timestamp
  NOW()                     -- Updated timestamp
);

-- Alternative: If you want to allow all domains for testing (less secure)
-- Replace the allowedDomains array with: [] or remove the allowedDomains key entirely
-- The code will allow all origins if allowedDomains is empty or missing

-- To test with a specific domain, update allowedDomains:
-- UPDATE "AskbAgent" 
-- SET "configuration" = jsonb_set(
--   "configuration",
--   '{allowedDomains}',
--   '["example.com", "*.example.com", "localhost"]'::jsonb
-- )
-- WHERE "id" = 'test-widget-agent-001';

-- To query the agent after creation:
-- SELECT id, name, status, "tenantId", configuration 
-- FROM "AskbAgent" 
-- WHERE "id" = 'test-widget-agent-001';

