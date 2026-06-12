import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderWithProviders, screen } from '@/test-utils/render';
import HeroSection from '@/app/homepage-2/homepage/HeroSection';

// UT-WEB-001: Hero renders headline and primary CTA
describe('HeroSection (Homepage)', () => {
  it('renders hero headline and primary CTA (UT-WEB-001)', () => {
    renderWithProviders(<HeroSection />);

    expect(
      screen.getByText(/launch voice-led ai agents for your website and phone lines/i),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try agent demo/i })).toBeInTheDocument();
  });
});

