import { describe, expect, it } from 'vitest';

import { NO_MUTATING_RETRY } from '../contracts/mutating-retry-policy.js';
import { crmContactsUpdateMutatingRetryPolicy } from '../ops/crm/contacts-update.js';
import {
  buildHttpResponseError,
  classifyHttpStatus,
} from './classify.js';
import { IntegrationAuthError } from './errors.js';

describe(`classifyHttpStatus`, () => {
  it.each([
    [401, `auth`, false],
    [403, `auth`, false],
    [429, `rate_limit`, true],
    [503, `transient`, true],
  ] as const)(`classifies %i as %s (retry=%s)`, (status, errorClass, retryable) => {
    const result = classifyHttpStatus(status, true);
    expect(result.errorClass).toBe(errorClass);
    expect(result.retryable).toBe(retryable);
  });

  it(`read 408 is retryable via read policy`, () => {
    const result = classifyHttpStatus(408, true);
    expect(result.errorClass).toBe(`validation`);
    expect(result.retryable).toBe(true);
  });

  it(`mutating 400 is not retryable without policy match`, () => {
    const result = classifyHttpStatus(400, false, NO_MUTATING_RETRY);
    expect(result.errorClass).toBe(`validation`);
    expect(result.retryable).toBe(false);
  });

  it(`mutating 503 is retryable when policy allows`, () => {
    const result = classifyHttpStatus(
      503,
      false,
      crmContactsUpdateMutatingRetryPolicy,
    );
    expect(result.errorClass).toBe(`transient`);
    expect(result.retryable).toBe(true);
  });
});

describe(`buildHttpResponseError`, () => {
  it(`returns IntegrationAuthError for 401`, () => {
    const err = buildHttpResponseError(401, true, undefined, `HUBSPOT_401`);
    expect(err).toBeInstanceOf(IntegrationAuthError);
    expect(err.vendorErrorCode).toBe(`HUBSPOT_401`);
    expect(err.retryable).toBe(false);
  });
});
