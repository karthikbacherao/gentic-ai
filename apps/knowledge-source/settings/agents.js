import settings from 'settings/config';

const agents = [
  {
		"id": "web-search",
    "title": "Web Search",
    "description": "A standard web search agent. Web search agents are great at retrieving information using a standard search and browse workflow. Most agents typically perform one or two search queries to complete the task.",
    "url": `https://${settings.websiteUrl}/agents/web-search`,
    "primaryAction": {
      "label": "Open",
    },
    "secondaryAction": {
      "label": "Customize",
    },
 		"backgroundColor": "#DAE8FC",
    "borderColor": "#6C8EBF",
    "textColor": "#3399FF"
  },
  {
		"id": "web-browser",
    "title": "Web Browser",
    "description": "Browse a webpage and summarize",
    "url": `https://${settings.websiteUrl}/agents/web-browser`,
    "primaryAction": {
      "label": "Open",
    },
    "secondaryAction": {
      "label": "Customize",
    },
    "backgroundColor": "#FFE6CC",
    "borderColor": "#D79B00",
    "textColor": "#D79B00"
  },
  {
		"id": "writer",
    "title": "Writer",
    "description": "Write longform articles, reports, and other text.",
    "url": `https://${settings.websiteUrl}/agents/task-manager`,
    "primaryAction": {
      "label": "Open",
    },
    "secondaryAction": {
      "label": "Customize",
    },
    "backgroundColor": "#F8CECC",
    "borderColor": "#B85450",
    "textColor": "#B85450"
  },
  {
		"id": "editor",
    "title": "Editor",
    "description": "Review articles and provide feedback",
    "url": `https://${settings.websiteUrl}/agents/editor`,
    "primaryAction": {
      "label": "Open",
    },
    "secondaryAction": {
      "label": "Customize",
    },
    "backgroundColor": "#E1D5E7",
    "borderColor": "#9673A6",
    "textColor": "#9933FF"
  },
  {
		"id": "data-analyst",
    "title": "Data Analyst",
    "description": "Analyze data and provide detailed insights",
    "url": `https://${settings.websiteUrl}/agents/fitness-tracker`,
    "primaryAction": {
      "label": "Open",
    },
    "secondaryAction": {
      "label": "Customize",
    },
    "backgroundColor": "#D3D3D3",
    "borderColor": "#B5B5B5",
    "textColor": "#959595"
  }
];

export { agents };
