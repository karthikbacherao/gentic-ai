module.exports = {
  app: 'askable',
  menu: [
    { label: 'Overview', href: '/askable' },
    { label: 'Knowledge Sources', href: '/askable/knowledge' },
    { label: 'Create Agent', href: '/askable/agent/create' },
    { label: 'Settings', href: '/askable/settings' },
  ],
  chat: {
    theme: 'modern',
    enableVoice: true,
    showVideos: true,
    showFollowUps: true,
    colors: {
      primary: '#1976d2',
      secondary: '#9c27b0',
    },
  },
  settings: {
    model: 'gpt-4o-mini',
    chatPage: {
      voiceEnabled: true,
      showVideos: true,
      showFollowups: true,
      theme: 'dashboard',
      customCss: '',
    },
  },
  widget: {
    defaultTheme: 'aurora',
    agentDefaults: {
      id: 'askable-demo-agent',
      title: 'Askable Voice Agent',
      greeting: "You're now connected with the visitor. Start by introducing yourself and explain how Askable can help their business.",
      initialPrompt: "You're now connected with the user. Start by introducing yourself and explain how Askable's voice AI can help them engage visitors 24/7.",
    },
    floatingButton: {
      label: 'Ask Askable',
      ariaLabel: 'Open Askable voice assistant',
      position: 'right',
      icon: 'wave',
    },
    themes: {
      aurora: {
        id: 'aurora',
        name: 'Aurora Night',
        surface: '#050816',
        panel: '#0c1224',
        accent: '#0ea5e9',
        text: '#f0f4ff',
        overlay: 'rgba(5, 8, 22, 0.70)',
        button: '#0ea5e9',
      },
      daylight: {
        id: 'daylight',
        name: 'Daylight',
        surface: '#f8fafc',
        panel: '#ffffff',
        accent: '#2563eb',
        text: '#0f172a',
        overlay: 'rgba(15, 23, 42, 0.65)',
        button: '#2563eb',
      },
      dusk: {
        id: 'dusk',
        name: 'Dusk',
        surface: '#1f1b2e',
        panel: '#2b2342',
        accent: '#c084fc',
        text: '#fef9ff',
        overlay: 'rgba(15, 15, 20, 0.75)',
        button: '#c084fc',
      },
    },
  },
};


