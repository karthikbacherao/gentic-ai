/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import * as React from 'react';
import {
  buildAskableWsMultiThemeCss,
  buildAskableWsMultiThemeTokens,
  type AskableWsMultiThemeId,
} from '@repo/lib/widget/askable-ws-multi-themes';
import { askableWsMultiBaseStyles } from './askable-ws-multi.styles';

export type AskableWsMultiThemeProps = {
  themeId?: string | null;
  customCss?: string;
  customThemeVars?: Record<string, string>;
  children: React.ReactNode;
  className?: string;
  'data-awm-theme'?: AskableWsMultiThemeId;
};

export function useAskableWsMultiThemeStyle(options: {
  themeId?: string | null;
  customCss?: string;
  customThemeVars?: Record<string, string>;
}): { themeId: AskableWsMultiThemeId; css: string } {
  return React.useMemo(() => {
    const { themeId } = buildAskableWsMultiThemeTokens(options.themeId, {
      customVars: options.customThemeVars,
    });
    const themeCss = buildAskableWsMultiThemeCss(options.themeId, {
      customVars: options.customThemeVars,
      customCss: options.customCss,
    });
    return {
      themeId,
      css: `${askableWsMultiBaseStyles}\n${themeCss}`,
    };
  }, [options.themeId, options.customCss, options.customThemeVars]);
}

export function AskableWsMultiThemedShell({
  themeId,
  customCss,
  customThemeVars,
  children,
  className,
}: AskableWsMultiThemeProps) {
  const { themeId: resolvedThemeId, css } = useAskableWsMultiThemeStyle({
    themeId,
    customCss,
    customThemeVars,
  });

  return (
    <>
      <style>{css}</style>
      <div className={className || 'shell'} data-awm-theme={resolvedThemeId}>
        {children}
      </div>
    </>
  );
}
