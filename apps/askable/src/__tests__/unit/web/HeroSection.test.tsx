import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderWithProviders, screen } from '@/test-utils/render';
import HeroSection from '@/app/homepage-2/homepage/HeroSection';

// UT-WEB-001: Hero renders headline and primary CTA
describe('HeroSection (Homepage)', () => {
  it('renders hero headline and primary CTA (UT-WEB-001)', () => {
    renderWithProviders(<HeroSection />);

    expect(screen.getByText(/give your website a voice/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /hear it in action/i })).toBeInTheDocument();
  });
});

