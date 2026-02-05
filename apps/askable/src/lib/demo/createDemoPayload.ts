export interface CreateDemoFormState {
  url: string;
  email?: string;
  company?: string;
}

export interface CreateDemoPayload {
  url: string;
  email?: string;
  company?: string;
  source: 'create-demo-page';
}

/**
 * Build payload for the create-customer-demo API from form state.
 * This keeps the mapping logic isolated and easy to unit test.
 */
export function buildCreateDemoPayload(state: CreateDemoFormState): CreateDemoPayload {
  const url = state.url.trim();
  const email = state.email?.trim();
  const company = state.company?.trim();

  const payload: CreateDemoPayload = {
    url,
    source: 'create-demo-page',
  };

  if (email) {
    payload.email = email;
  }
  if (company) {
    payload.company = company;
  }

  return payload;
}

