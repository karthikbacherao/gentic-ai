import '@testing-library/jest-dom/vitest';

process.env.STARTUP_STUDIO_DB_MODE = 'memory';
process.env.NEXT_PUBLIC_APP_TENANT_ID ||= 'gentic-startup-studio';
process.env.STARTUP_STUDIO_PG_SCHEMA ||= 'gentic_startup_studio';
