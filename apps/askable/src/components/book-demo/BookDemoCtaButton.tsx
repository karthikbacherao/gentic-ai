'use client';

import * as React from 'react';
import { Button, type ButtonProps } from '@mui/material';
import Link from 'next/link';
import { askableHomepageV2Links } from '@/cms/askable-homepage-v2';
import { trackBookDemoClick, type BookDemoClickSource } from '@/lib/utils/analytics';

type BookDemoCtaButtonProps = Omit<ButtonProps, 'href' | 'onClick'> & {
  source: BookDemoClickSource;
  href?: string;
  label?: string;
};

/** Shared CTA that fires book_demo_click then navigates to the on-domain booking page. */
export default function BookDemoCtaButton({
  source,
  href = askableHomepageV2Links.ctas.homepage.bookFounderDemo,
  label = 'Book Founder Demo',
  children,
  ...buttonProps
}: BookDemoCtaButtonProps) {
  return (
    <Button
      component={Link}
      href={href}
      onClick={() => trackBookDemoClick(source)}
      {...buttonProps}
    >
      {children ?? label}
    </Button>
  );
}
