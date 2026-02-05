import { describe, it, expect } from 'vitest';
import { buildCreateDemoPayload, type CreateDemoFormState } from '@/lib/demo/createDemoPayload';

// UT-DEMO-002: ensure that buildCreateDemoPayload maps form state → API DTO
// without leaking UI-only fields, and trims inputs.

describe('buildCreateDemoPayload (UT-DEMO-002)', () => {
  it('maps minimal form state to payload with source', () => {
    const state: CreateDemoFormState = { url: ' https://example.com ' };

    const payload = buildCreateDemoPayload(state);

    expect(payload).toEqual({
      url: 'https://example.com',
      source: 'create-demo-page',
    });
  });

  it('includes optional email and company when provided and trimmed', () => {
    const state: CreateDemoFormState = {
      url: 'https://example.com',
      email: '  user@example.com ',
      company: '  Example Inc ',
    };

    const payload = buildCreateDemoPayload(state);

    expect(payload).toEqual({
      url: 'https://example.com',
      email: 'user@example.com',
      company: 'Example Inc',
      source: 'create-demo-page',
    });
  });

  it('omits empty optional fields from payload', () => {
    const state: CreateDemoFormState = {
      url: 'https://example.com',
      email: '   ',
      company: '',
    };

    const payload = buildCreateDemoPayload(state);

    expect(payload).toEqual({
      url: 'https://example.com',
      source: 'create-demo-page',
    });
  });
});

