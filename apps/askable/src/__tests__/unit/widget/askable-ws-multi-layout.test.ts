/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';
import {
  resolveEffectivePanelLayout,
  resolvePanelDockWidthPx,
} from '@/widget/askable-ws-multi-session';

describe('askable-ws-multi layout (P2-U07)', () => {
  it('uses panel dock on large screens', () => {
    expect(resolveEffectivePanelLayout('panel', 1024, 900)).toBe('panel-dock');
    expect(resolvePanelDockWidthPx(2400)).toBe(480);
    expect(resolvePanelDockWidthPx(1024)).toBe(320);
  });

  it('uses full-screen panel on small screens', () => {
    expect(resolveEffectivePanelLayout('panel', 375, 900)).toBe('panel-fullscreen');
  });

  it('uses chat floating layout when requested', () => {
    expect(resolveEffectivePanelLayout('chat', 1280, 900)).toBe('chat-floating');
  });
});
