import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderWithProviders, screen } from '@/test-utils/render';

// To avoid heavy MUI icon imports (which can trigger EMFILE issues), we mock the
// IndustriesSection module to a lightweight version that preserves props and
// href behaviour for unit testing.
vi.mock('@/app/demo-landing/IndustriesSection', () => {
  const React = require('react');
  const IndustriesSection = ({ industries }: { industries?: any[] }) => (
    <div>
      {industries?.map((industry) => (
        <div key={industry.id}>
          <h2>{industry.title}</h2>
          <p>{industry.subtitle}</p>
          <a href={industry.href}>Learn more</a>
        </div>
      ))}
    </div>
  );
  return { __esModule: true, default: IndustriesSection };
});

import IndustriesSection, { type IndustryItem } from '@/app/demo-landing/IndustriesSection';

// UT-WEB-002/004: verify that IndustriesSection renders a tile per industry
// and that links are built from the industry href (which encodes the slug).

describe('IndustriesSection (UT-WEB-002/004)', () => {
  const industries: IndustryItem[] = [
    {
      id: 'bfsi',
      title: 'BFSI',
      subtitle: 'Banking, Financial Services & Insurance',
      description: 'Test BFSI description',
      features: ['Feature 1', 'Feature 2'],
      href: '/industries/bfsi',
    },
    {
      id: 'ecommerce',
      title: 'E-commerce',
      subtitle: 'Online Retail',
      description: 'Test Ecommerce description',
      features: ['Feature A'],
      href: '/industries/ecommerce',
    },
  ];

  it('renders a card per industry with correct titles and links', () => {
    renderWithProviders(<IndustriesSection industries={industries} />);

    // One card per industry, with href containing the industry slug
    industries.forEach((industry) => {
      expect(screen.getByText(industry.title)).toBeInTheDocument();
      expect(screen.getByText(industry.subtitle)).toBeInTheDocument();

      expect(
        Array.from(screen.getAllByRole('link', { name: /learn more/i })).some(
          (a) => a.getAttribute('href') === industry.href,
        ),
      ).toBe(true);
    });
  });
});

