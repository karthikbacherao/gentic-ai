'use client';

import * as React from 'react';
import type { GenticOperatorSettings } from '@/lib/gentic/settings/types';

export default function OperatorColorModeSync({
  colorMode,
}: {
  colorMode: GenticOperatorSettings['colorMode'];
}) {
  React.useEffect(() => {
    const apply = () => {
      const resolved =
        colorMode === 'system'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light'
          : colorMode;
      document.documentElement.setAttribute('data-mui-color-scheme', resolved);
    };

    apply();

    if (colorMode !== 'system') {
      return;
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [colorMode]);

  return null;
}
