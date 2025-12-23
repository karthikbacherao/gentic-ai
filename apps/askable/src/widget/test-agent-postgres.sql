-- PostgreSQL-specific SQL INSERT statement for test AskbAgent
-- This version uses PostgreSQL-specific functions and syntax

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
  'test-widget-agent-' || substr(md5(random()::text), 1, 8),  -- Generate a unique test ID
  'test-tenant-001',
  'test-user-001',
  'Test Widget Agent',
  'qna',
  'active',
  ARRAY[]::text[],
  jsonb_build_object(
    'systemPrompt', 'You are a helpful and professional voice AI assistant. Your primary purpose is to listen to user questions and provide accurate, concise, and helpful answers in a conversational, spoken format. Keep responses brief (1-3 sentences) and optimized for voice interaction. Always be helpful, professional, and friendly.',
    'allowedDomains', jsonb_build_array(
      'localhost',
      '127.0.0.1',
      '*.localhost',
      'localhost:3000',
      'localhost:8080'
    )
  ),
  NOW(),
  NOW()
)
RETURNING id, name, status, "tenantId";

-- For production/testing with specific domains, use this version:
/*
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
  'prod-widget-agent-001',
  'your-tenant-id',
  'your-user-id',
  'Production Widget Agent',
  'support',
  'active',
  ARRAY[]::text[],
  jsonb_build_object(
    'systemPrompt', 'You are a helpful customer support assistant for [Your Company]. Provide accurate, concise answers about our products and services. Always be professional and helpful.',
    'allowedDomains', jsonb_build_array(
      'yourdomain.com',
      '*.yourdomain.com',
      'www.yourdomain.com'
    )
  ),
  NOW(),
  NOW()
)
RETURNING id;
*/

