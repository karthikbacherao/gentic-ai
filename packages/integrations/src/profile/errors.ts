export class IntegrationProfileValidationError extends Error {
  readonly code = `INTEGRATION_PROFILE_VALIDATION`;

  constructor(message: string) {
    super(message);
    this.name = `IntegrationProfileValidationError`;
  }
}

export class IntegrationAuthValidationError extends Error {
  readonly code = `INTEGRATION_AUTH_VALIDATION`;

  constructor(message: string) {
    super(message);
    this.name = `IntegrationAuthValidationError`;
  }
}
