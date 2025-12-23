-- Simple SQL INSERT for quick testing
-- Use this agent ID in the widget test page: 'test-widget-agent-001'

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
  'test-widget-agent-001',
  'test-tenant',
  'test-user',
  'Test Widget Agent',
  'qna',
  'active',
  '{}',
  '{"systemPrompt": "You are a helpful AI assistant. Answer questions concisely and professionally.", "allowedDomains": ["localhost", "127.0.0.1", "localhost:3000"]}',
  NOW(),
  NOW()
);

