/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';
import {
  buildAskableWsMultiThemeCss,
  buildAskableWsMultiThemeTokens,
  getSpacingForAskableWsMultiTheme,
  resolveAskableWsMultiThemeId,
} from '@repo/lib/widget/askable-ws-multi-themes';

describe('askable-ws-multi themes', () => {
  it('resolves supported theme ids and gradient alias', () => {
    expect(resolveAskableWsMultiThemeId('dashboard')).toBe('dashboard');
    expect(resolveAskableWsMultiThemeId('gradient')).toBe('modern');
    expect(resolveAskableWsMultiThemeId('unknown', 'material')).toBe('material');
  });

  it('maps spacing variants like dashboard chat pages', () => {
    expect(getSpacingForAskableWsMultiTheme('dashboard')).toBe('compact');
    expect(getSpacingForAskableWsMultiTheme('modern')).toBe('compact');
    expect(getSpacingForAskableWsMultiTheme('shadcn')).toBe('dense');
    expect(getSpacingForAskableWsMultiTheme('material')).toBe('standard');
  });

  it('emits CSS variables per theme preset', () => {
    const { tokens, themeId } = buildAskableWsMultiThemeTokens('shadcn');
    expect(themeId).toBe('shadcn');
    expect(tokens['--awm-primary']).toBe('#11181c');
    expect(tokens['--awm-font-family']).toContain('Inter');
  });

  it('appends custom CSS for custom theme', () => {
    const css = buildAskableWsMultiThemeCss('custom', {
      customCss: '.shell .header-title { font-weight: 800; }',
    });
    expect(css).toContain('data-awm-theme="custom"');
    expect(css).toContain('font-weight: 800');
  });
});
