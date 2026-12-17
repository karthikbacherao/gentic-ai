export function setupTestEnv() {
  process.env.STARTER_DB_MODE = 'memory';
  process.env.NEXT_PUBLIC_APP_TENANT_ID ||= 'gentic-starter';
  process.env.STARTER_PG_SCHEMA ||= 'gentic_starter';
  process.env.NEXT_PUBLIC_DEMO_USER_ID ||= 'starter-demo-user';
  process.env.NEXT_PUBLIC_DEMO_USER_EMAIL ||= 'demo@example.com';
  process.env.STARTER_DEMO_PASSWORD ||= 'demo-password';
}

setupTestEnv();
