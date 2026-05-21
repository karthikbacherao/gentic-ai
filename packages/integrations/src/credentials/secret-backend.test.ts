import { IntegrationSecretBackend } from '@repo/database/client';
import { afterEach, describe, expect, it } from 'vitest';

import {
  ENV_INTEGRATION_SECRET_BACKEND,
  resolveIntegrationSecretBackendFromEnv,
} from './secret-backend.js';

describe(`resolveIntegrationSecretBackendFromEnv`, () => {
  const prior = process.env[ENV_INTEGRATION_SECRET_BACKEND];

  afterEach(() => {
    if (prior === undefined) {
      delete process.env[ENV_INTEGRATION_SECRET_BACKEND];
    } else {
      process.env[ENV_INTEGRATION_SECRET_BACKEND] = prior;
    }
  });

  it(`defaults to GCP Secret Manager`, () => {
    delete process.env[ENV_INTEGRATION_SECRET_BACKEND];
    expect(resolveIntegrationSecretBackendFromEnv()).toBe(
      IntegrationSecretBackend.GCP_SECRET_MANAGER,
    );
  });

  it(`selects supabase_vault when configured`, () => {
    process.env[ENV_INTEGRATION_SECRET_BACKEND] = `supabase_vault`;
    expect(resolveIntegrationSecretBackendFromEnv()).toBe(
      IntegrationSecretBackend.SUPABASE_VAULT,
    );
  });

  it(`rejects unknown backend values`, () => {
    process.env[ENV_INTEGRATION_SECRET_BACKEND] = `aws_sm`;
    expect(() => resolveIntegrationSecretBackendFromEnv()).toThrow(
      /Unsupported/,
    );
  });
});
