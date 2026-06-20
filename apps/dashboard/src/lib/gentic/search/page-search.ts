import {
  genticAccountSettingsPage,
  genticAnalyticsPage,
  genticApiSettingsPage,
  genticBillingPage,
  genticBrandingSettingsPage,
  genticComplianceMeetingsPage,
  genticCompliancePage,
  genticGeneralSettingsPage,
  genticIntegrationsPage,
  genticKnowledgeConnectorsPage,
  genticNotificationsSettingsPage,
  genticOperatorPageSearchIndex,
  genticOverviewPage,
  genticPlaygroundPage,
  genticSchedulesPage,
  genticSecurityPage,
  genticSettingsPage,
  genticSkillsPage,
  genticSupportPage,
  genticTeamSettingsPage,
  genticWorkflowApiTriggersPage,
  genticWorkflowBuilderPage,
  genticWorkflowEscalationPage,
  genticWorkflowLogicPage,
  genticWorkflowStatusPage,
  genticWorkflowsPage,
  type GenticPageSearchEntry,
  type GenticPageSearchIconKey,
} from '@/cms/gentic-dashboard';

export type { GenticPageSearchEntry, GenticPageSearchIconKey };

export function searchGenticOperatorPages(
  query: string,
  limit = 12,
): readonly GenticPageSearchEntry[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [];
  }

  const terms = normalized.split(/\s+/).filter(Boolean);

  return genticOperatorPageSearchIndex
    .map((page) => {
      const haystack = `${page.name} ${page.shortDescription} ${page.description}`.toLowerCase();
      let score = 0;

      for (const term of terms) {
        if (page.name.toLowerCase().includes(term)) {
          score += 4;
        }
        if (page.shortDescription.toLowerCase().includes(term)) {
          score += 2;
        }
        if (page.description.toLowerCase().includes(term)) {
          score += 1;
        }
      }

      return { page, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.page.name.localeCompare(b.page.name))
    .slice(0, limit)
    .map(({ page }) => page);
}

/** Stable labels for tests and empty states. */
export const genticPageSearchLabels = {
  overview: genticOverviewPage.title,
  workflows: genticWorkflowsPage.title,
  settings: genticSettingsPage.title,
  playground: genticPlaygroundPage.title,
  skills: genticSkillsPage.title,
  schedules: genticSchedulesPage.title,
  integrations: genticIntegrationsPage.title,
  security: genticSecurityPage.title,
  analytics: genticAnalyticsPage.title,
  billing: genticBillingPage.title,
  support: genticSupportPage.title,
  compliance: genticCompliancePage.title,
  account: genticAccountSettingsPage.title,
  generalSettings: genticGeneralSettingsPage.title,
  teamSettings: genticTeamSettingsPage.title,
  brandingSettings: genticBrandingSettingsPage.title,
  notificationsSettings: genticNotificationsSettingsPage.title,
  apiSettings: genticApiSettingsPage.title,
  connectors: genticKnowledgeConnectorsPage.title,
  workflowBuilder: genticWorkflowBuilderPage.title,
  workflowLogic: genticWorkflowLogicPage.title,
  workflowEscalation: genticWorkflowEscalationPage.title,
  workflowStatus: genticWorkflowStatusPage.title,
  workflowApiTriggers: genticWorkflowApiTriggersPage.title,
  complianceMeetings: genticComplianceMeetingsPage.title,
} as const;
