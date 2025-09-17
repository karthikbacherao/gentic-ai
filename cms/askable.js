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
};


