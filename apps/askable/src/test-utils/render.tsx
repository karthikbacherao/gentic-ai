import React from 'react';
import { render, RenderOptions } from '@testing-library/react';

type RenderWithProvidersOptions = RenderOptions;

export function renderWithProviders(ui: React.ReactElement, options?: RenderWithProvidersOptions) {
  // In the future, wrap with common providers (ThemeProvider, AuthContext, etc.)
  return render(ui, options);
}

export * from '@testing-library/react';

