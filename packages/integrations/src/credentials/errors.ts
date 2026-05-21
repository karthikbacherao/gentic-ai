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
