import { describe, expect, it } from 'vitest';

import {
  invertFieldMap,
  mapCanonicalFieldsToVendor,
  mapHubSpotContactToCanonical,
  mergeFieldMap,
} from './field-map.js';

describe('field-map', () => {
  it('mergeFieldMap prefers profile overrides', () => {
    expect(
      mergeFieldMap(
        { email: `email`, firstName: `firstname` },
        { firstName: `custom_first` },
      ),
    ).toEqual({
      email: `email`,
      firstName: `custom_first`,
    });
  });

  it('mapCanonicalFieldsToVendor enforces allowlist and map', () => {
    expect(
      mapCanonicalFieldsToVendor(
        { callSummary: `done`, callNotes: `nope`, extra: `x` },
        { callSummary: `call_summary`, callNotes: `call_notes` },
        [`callSummary`],
      ),
    ).toEqual({ call_summary: `done` });
  });

  it('mapHubSpotContactToCanonical inverts field map', () => {
    const row = mapHubSpotContactToCanonical(
      {
        id: `99`,
        properties: { email: `a@b.com`, firstname: `Ann` },
      },
      { email: `email`, firstName: `firstname` },
    );
    expect(row).toEqual({
      externalId: `99`,
      email: `a@b.com`,
      firstName: `Ann`,
    });
  });

  it('invertFieldMap is stable for unique vendor keys', () => {
    expect(invertFieldMap({ email: `email`, firstName: `firstname` })).toEqual({
      email: `email`,
      firstname: `firstName`,
    });
  });
});
