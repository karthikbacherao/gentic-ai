export class IntegrationCredentialsError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'IntegrationCredentialsError';
    this.code = code;
  }
}

/** Runner must fail closed before Secret Manager access (Management Plan §4.5.2). */
export class IntegrationConnectionInactiveError extends IntegrationCredentialsError {
  constructor(connectionId: string) {
    super(
      'INTEGRATION_CONNECTION_INACTIVE',
      `Integration connection ${connectionId} is soft-deleted or missing; secret access denied.`,
    );
    this.name = 'IntegrationConnectionInactiveError';
  }
}

export class IntegrationSecretAccessError extends IntegrationCredentialsError {
  constructor(message: string) {
    super('INTEGRATION_SECRET_ACCESS_FAILED', message);
    this.name = 'IntegrationSecretAccessError';
  }
}

/** Fail closed when connection row backend ≠ active env provider (§4.0). */
export class IntegrationSecretBackendMismatchError
  extends IntegrationCredentialsError
{
  constructor(connectionId: string, rowBackend: string, envBackend: string) {
    super(
      'INTEGRATION_SECRET_BACKEND_MISMATCH',
      `Connection ${connectionId} uses backend "${rowBackend}" but ` +
        `environment expects "${envBackend}".`,
    );
    this.name = 'IntegrationSecretBackendMismatchError';
  }
}
