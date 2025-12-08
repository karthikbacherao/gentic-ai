type AskableWidgetCms = {
  defaultTheme: string;
  agentDefaults: {
    id: string;
    title: string;
    greeting: string;
    initialPrompt: string;
  };
  floatingButton: {
    label: string;
    ariaLabel: string;
    position: 'left' | 'right';
    icon: string;
  };
  themes: Record<
    string,
    {
      id: string;
      name: string;
      surface: string;
      panel: string;
      accent: string;
      text: string;
      overlay: string;
      button: string;
      customCss?: Record<string, string>;
    }
  >;
};

export type AskableWidgetConfig = {
  agentId: string;
  themeId: string;
  theme: AskableWidgetCms['themes'][string];
  floatingButton: AskableWidgetCms['floatingButton'];
  copy: AskableWidgetCms['agentDefaults'];
};

let cachedCms: AskableWidgetCms | null = null;

function loadAskableCms(): AskableWidgetCms {
  if (cachedCms) return cachedCms;
  // eslint-disable-next-line global-require, @typescript-eslint/no-var-requires
  const cmsModule = require('../../../../../cms/askable');
  const cmsCandidate: Partial<{ widget: AskableWidgetCms }> = cmsModule?.default
    ? cmsModule.default
    : cmsModule;
  cachedCms = cmsCandidate?.widget as AskableWidgetCms;
  if (!cachedCms) {
    throw new Error('Widget configuration missing in cms/askable.js');
  }
  return cachedCms;
}

export function getWidgetBaseConfig() {
  const cms = loadAskableCms();
  return {
    cms,
    defaultTheme: cms.themes[cms.defaultTheme] || Object.values(cms.themes)[0],
  };
}

export function buildWidgetConfig(params: {
  agentId?: string | null;
  themeId?: string | null;
}): AskableWidgetConfig {
  const { cms, defaultTheme } = getWidgetBaseConfig();
  const resolvedTheme =
    (params.themeId && cms.themes[params.themeId]) || defaultTheme;
  const agentId = params.agentId?.trim() || cms.agentDefaults.id;

  return {
    agentId,
    themeId: resolvedTheme.id,
    theme: resolvedTheme,
    floatingButton: cms.floatingButton,
    copy: cms.agentDefaults,
  };
}


