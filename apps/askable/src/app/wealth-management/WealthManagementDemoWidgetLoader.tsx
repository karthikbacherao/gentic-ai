"use client";

import * as React from "react";

type WidgetTheme = "light" | "dark";
type WidgetSize = "small" | "medium" | "large";

export interface WealthManagementDemoWidgetLoaderProps {
  siteId: string;
  apiBaseUrl: string;
  embed?: boolean;
  embedContainer?: string;
  formId?: string;
  language?: string;
  autoOpen?: boolean;
  autoStart?: boolean;
  theme?: WidgetTheme;
  size?: WidgetSize;
  label?: string;
}

type AskableWidgetHandle = {
  destroy?: () => void;
};

type AskableInitFn = (config: Record<string, unknown>) => AskableWidgetHandle | undefined;

function destroyExistingWidget() {
  const existing = (window as unknown as { askableWSWidget?: AskableWidgetHandle }).askableWSWidget;
  if (existing?.destroy) {
    try {
      existing.destroy();
    } catch {
      // Ignore best-effort cleanup failures.
    }
  }

  document.querySelectorAll("#askable-ws-widget-host").forEach((host) => host.remove());
}

export function WealthManagementDemoWidgetLoader({
  siteId,
  apiBaseUrl,
  embed,
  embedContainer,
  formId,
  language,
  autoOpen,
  autoStart,
  theme,
  size,
  label,
}: WealthManagementDemoWidgetLoaderProps) {
  React.useEffect(() => {
    const runInit = () => {
      const maybeWindow = window as unknown as {
        initAskableWSWidget?: AskableInitFn;
        askableWSWidget?: AskableWidgetHandle;
      };
      const initFn = maybeWindow.initAskableWSWidget;
      if (!initFn) return;

      destroyExistingWidget();

      maybeWindow.askableWSWidget = initFn({
        siteId,
        apiBaseUrl,
        widgetType: "ws",
        embed,
        embedContainer,
        formId,
        language,
        autoOpen,
        autoStart,
        theme,
        size,
        label,
      });
    };

    if (typeof window === "undefined") return;

    let scriptEl: HTMLScriptElement | null = null;
    const hasInitFn = typeof (window as unknown as { initAskableWSWidget?: AskableInitFn }).initAskableWSWidget === "function";

    if (hasInitFn) {
      runInit();
    } else {
      scriptEl = document.createElement("script");
      scriptEl.src = "/versions/dev/askable-ws.js";
      scriptEl.async = true;
      scriptEl.crossOrigin = "anonymous";
      scriptEl.onload = runInit;
      document.body.appendChild(scriptEl);
    }

    return () => {
      destroyExistingWidget();
      if (scriptEl?.parentNode) {
        scriptEl.parentNode.removeChild(scriptEl);
      }
    };
  }, [apiBaseUrl, autoOpen, autoStart, embed, embedContainer, formId, label, language, siteId, size, theme]);

  return null;
}
