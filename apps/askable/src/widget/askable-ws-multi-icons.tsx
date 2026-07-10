/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import * as React from 'react';

type IconProps = {
  size?: number;
  className?: string;
};

function SvgIcon({ children, size = 18, className }: React.PropsWithChildren<IconProps>) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function TextModeIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path
        fill="currentColor"
        d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z"
      />
    </SvgIcon>
  );
}

export function VoiceModeIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path
        fill="currentColor"
        d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z"
      />
    </SvgIcon>
  );
}

export function PanelLayoutIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path
        fill="currentColor"
        d="M4 10h6V4h2v8H4v-2zm10 0h6v2h-8V4h2v6zM4 14h8v6h-2v-4H4v-2zm10 2v4h-2v-6h8v2h-6z"
      />
    </SvgIcon>
  );
}

export function ChatLayoutIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path
        fill="currentColor"
        d="M6 6h12v12H6V6zm2 2v8h8V8H8zm-4 2h2v4H4v-4zm16 0h-2v4h2v-4z"
      />
    </SvgIcon>
  );
}
