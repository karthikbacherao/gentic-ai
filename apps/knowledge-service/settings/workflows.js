import settings from 'settings/config';

const workflows = [
  {
		"id": "web-research",
    "title": "Web Research",
    "description": "Web research workflows involve searching, summarizing and writing reports from all available sources. ",
    "url": `https://${settings.websiteUrl}/agents/web-search`,
    "primaryAction": {
      "label": "Open",
    },
    "secondaryAction": {
      "label": "Customize",
    },
		"members": ["web-search", "web-browser", "writer", "editor"],
		"usecase": "ℹ️  Suitable for search and summarize type research writing",
  },
 	{
		"id": "web-research",
    "title": "Web Research",
    "description": "Web research workflows involve searching, summarizing and writing reports from all available sources. ",
    "url": `https://${settings.websiteUrl}/agents/web-search`,
    "primaryAction": {
      "label": "Open",
    },
    "secondaryAction": {
      "label": "Customize",
    },
		"members": ["web-search", "browser", "editor", "reviewer"],
		"usecase": "ℹ️  Suitable for search and summarize type research writing",
  },
   {
		"id": "web-research",
    "title": "Web Research",
    "description": "Web research workflows involve searching, summarizing and writing reports from all available sources. ",
    "url": `https://${settings.websiteUrl}/agents/web-search`,
    "primaryAction": {
      "label": "Open",
    },
    "secondaryAction": {
      "label": "Customize",
    },
		"members": ["web-search", "browser", "editor", "reviewer"],
		"usecase": "ℹ️ Suitable for search and summarize type research writing",
  },
];

export { workflows };
