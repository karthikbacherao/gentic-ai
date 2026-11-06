import * as React from 'react';
import { render, type RenderOptions } from '@testing-library/react';
import { ThemeProvider } from '@/theme';

function Providers({ children }: { children: React.ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>;
}

export function renderWithProviders(ui: React.ReactElement, options?: RenderOptions) {
  return render(ui, {
    wrapper: ({ children }) => <Providers>{children}</Providers>,
    ...options,
  });
}

export * from '@testing-library/react';
