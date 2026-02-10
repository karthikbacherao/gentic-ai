/**
 * Release notification email workflow (internals)
 *
 * Sends emails to DEV EMAIL group(s) for:
 * - Feature complete (build-feature notification)
 * - Production / version release (deploy-release notification)
 *
 * Recipients: DEV_EMAIL_GROUP (single) or DEV_EMAIL_GROUPS (comma-separated).
 * If neither is set, the functions no-op and return { sent: false, reason: '...' }.
 */

import { createLogger } from '@/lib/utils/logger';
import { sendEmail } from '@/lib/email';

const logger = createLogger('release-notification');

/** Parse DEV email recipients from env (DEV_EMAIL_GROUP or DEV_EMAIL_GROUPS) */
function getDevEmailRecipients(): string[] {
  const group = process.env.DEV_EMAIL_GROUP?.trim();
  const groups = process.env.DEV_EMAIL_GROUPS?.trim();
  if (group) return [group];
  if (groups) return groups.split(',').map((e) => e.trim()).filter(Boolean);
  return [];
}

/** Escape HTML for safe inclusion in emails */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export interface FeatureReleaseNotificationParams {
  /** Feature ID or short name */
  featureIdOrName: string;
  /** Optional version (e.g. v0.2.0) this feature is part of */
  version?: string;
  /** Brief summary of what was implemented */
  featureSummary: string;
  /** Deliverables: data model, API, services, UI, tests (brief list) */
  deliverables: string[];
  /** Paths or areas in the codebase that changed */
  codePaths?: string[];
  /** Follow-ups: deployment, further tests, known limitations */
  followUps?: string[];
  /** Override recipients (default: DEV_EMAIL_GROUP / DEV_EMAIL_GROUPS) */
  to?: string[];
}

export interface FeatureReleaseNotificationResult {
  sent: boolean;
  to?: string[];
  reason?: string;
}

/**
 * Send feature-complete notification to DEV EMAIL group(s).
 * Use after build-feature (feature complete).
 */
export async function sendFeatureReleaseNotification(
  params: FeatureReleaseNotificationParams
): Promise<FeatureReleaseNotificationResult> {
  const to = params.to?.length ? params.to : getDevEmailRecipients();
  if (!to.length) {
    logger.warn('DEV email recipients not configured (DEV_EMAIL_GROUP / DEV_EMAIL_GROUPS). Skipping feature release email.');
    return { sent: false, reason: 'No DEV email recipients configured' };
  }

  const versionPart = params.version ? ` – ${params.version}` : '';
  const subject = `[Feature complete] ${params.featureIdOrName}${versionPart}`;

  const deliverablesList = params.deliverables.map((d) => `  - ${escapeHtml(d)}`).join('\n');
  const codePathsList = params.codePaths?.length
    ? params.codePaths.map((p) => `  - ${escapeHtml(p)}`).join('\n')
    : '';
  const followUpsList = params.followUps?.length
    ? params.followUps.map((f) => `  - ${escapeHtml(f)}`).join('\n')
    : '';

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <h2 style="color: #1a1a1a;">📋 Feature complete</h2>
  <p><strong>Feature:</strong> ${escapeHtml(params.featureIdOrName)}${params.version ? ` <strong>Version:</strong> ${escapeHtml(params.version)}` : ''}</p>
  <p><strong>Summary:</strong><br/>${escapeHtml(params.featureSummary)}</p>
  <p><strong>Deliverables:</strong> ✅</p>
  <pre style="background: #f5f5f5; padding: 12px; border-radius: 6px; overflow-x: auto;">${deliverablesList}</pre>
  ${codePathsList ? `<p><strong>Where the code lives:</strong></p><pre style="background: #f5f5f5; padding: 12px; border-radius: 6px;">${codePathsList}</pre>` : ''}
  ${followUpsList ? `<p><strong>Follow-ups:</strong></p><pre style="background: #f5f5f5; padding: 12px; border-radius: 6px;">${followUpsList}</pre>` : ''}
  <p style="margin-top: 24px; font-size: 12px; color: #666;">Sent by Askable release notification workflow.</p>
</body>
</html>`;

  const text = [
    `📋 Feature complete: ${params.featureIdOrName}${params.version ? ` (${params.version})` : ''}`,
    '',
    'Summary:',
    params.featureSummary,
    '',
    'Deliverables:',
    ...params.deliverables.map((d) => `  - ${d}`),
    ...(params.codePaths?.length ? ['', 'Where the code lives:', ...params.codePaths.map((p) => `  - ${p}`)] : []),
    ...(params.followUps?.length ? ['', 'Follow-ups:', ...params.followUps.map((f) => `  - ${f}`)] : []),
  ].join('\n');

  try {
    await sendEmail({ to, subject, html, text });
    logger.info('Feature release notification sent', { to, featureIdOrName: params.featureIdOrName });
    return { sent: true, to };
  } catch (err) {
    logger.error('Failed to send feature release notification', {
      error: err instanceof Error ? err.message : String(err),
      to,
      featureIdOrName: params.featureIdOrName,
    });
    return { sent: false, to, reason: err instanceof Error ? err.message : String(err) };
  }
}

export interface ProductionReleaseNotificationParams {
  /** Release version (e.g. v0.2.0) */
  version: string;
  /** Target environment: staging | production */
  environment: 'staging' | 'production';
  /** Brief description of what this release delivers */
  summary: string;
  /** Short list of features and fixes (for email body) */
  featuresAndFixes: string[];
  /** Links to include (e.g. internal release notes, public release notes, health URL) */
  links?: { label: string; url: string }[];
  /** One-line rollback reminder or link to runbook */
  rollbackReminder?: string;
  /** Override recipients (default: DEV_EMAIL_GROUP / DEV_EMAIL_GROUPS) */
  to?: string[];
}

export interface ProductionReleaseNotificationResult {
  sent: boolean;
  to?: string[];
  reason?: string;
}

/**
 * Send production/version release notification to DEV EMAIL group(s).
 * Use after deploy-release (release deployed to staging or production).
 */
export async function sendProductionReleaseNotification(
  params: ProductionReleaseNotificationParams
): Promise<ProductionReleaseNotificationResult> {
  const to = params.to?.length ? params.to : getDevEmailRecipients();
  if (!to.length) {
    logger.warn('DEV email recipients not configured (DEV_EMAIL_GROUP / DEV_EMAIL_GROUPS). Skipping production release email.');
    return { sent: false, reason: 'No DEV email recipients configured' };
  }

  const subject = `[Release] ${params.version} deployed to ${params.environment}`;

  const featuresList = params.featuresAndFixes.map((f) => `  - ${escapeHtml(f)}`).join('\n');
  const linksList =
    params.links?.length &&
    params.links
      .map((l) => `  - <a href="${escapeHtml(l.url)}">${escapeHtml(l.label)}</a>`)
      .join('<br/>');

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <h2 style="color: #1a1a1a;">🎉 Release deployed!</h2>
  <p><strong>Version:</strong> ${escapeHtml(params.version)} &nbsp; <strong>Environment:</strong> ${escapeHtml(params.environment)}</p>
  <p><strong>Summary:</strong><br/>${escapeHtml(params.summary)}</p>
  <p><strong>Features and fixes:</strong> ✨</p>
  <pre style="background: #f5f5f5; padding: 12px; border-radius: 6px; overflow-x: auto;">${featuresList}</pre>
  ${linksList ? `<p><strong>Links:</strong></p><p>${linksList}</p>` : ''}
  ${params.rollbackReminder ? `<p><strong>Rollback:</strong> ${escapeHtml(params.rollbackReminder)}</p>` : ''}
  <p style="margin-top: 24px; font-size: 12px; color: #666;">🚀 Sent by Askable release notification workflow.</p>
</body>
</html>`;

  const text = [
    `🎉 Release: ${params.version} deployed to ${params.environment}`,
    '',
    'Summary:',
    params.summary,
    '',
    'Features and fixes:',
    ...params.featuresAndFixes.map((f) => `  - ${f}`),
    ...(params.links?.length ? ['', 'Links:', ...params.links.map((l) => `  - ${l.label}: ${l.url}`)] : []),
    ...(params.rollbackReminder ? ['', 'Rollback: ' + params.rollbackReminder] : []),
  ].join('\n');

  try {
    await sendEmail({ to, subject, html, text });
    logger.info('Production release notification sent', { to, version: params.version, environment: params.environment });
    return { sent: true, to };
  } catch (err) {
    logger.error('Failed to send production release notification', {
      error: err instanceof Error ? err.message : String(err),
      to,
      version: params.version,
    });
    return { sent: false, to, reason: err instanceof Error ? err.message : String(err) };
  }
}

export interface PreReleaseSummaryNotificationParams {
  /** Release version (e.g. v0.2.0) */
  version: string;
  /** Whether the full checklist passed */
  overallPass: boolean;
  /** Pre-release task results: task name, pass/fail, optional notes */
  results: { task: string; pass: boolean; notes?: string }[];
  /** Optional coverage summary (e.g. "Unit 65%, Integration+Regression 52%") */
  coverageSummary?: string;
  /** Optional link to rlse doc or coverage report */
  rlseDocLink?: string;
  /** Override recipients (default: DEV_EMAIL_GROUP / DEV_EMAIL_GROUPS) */
  to?: string[];
}

export interface PreReleaseSummaryNotificationResult {
  sent: boolean;
  to?: string[];
  reason?: string;
}

/**
 * Send pre-release checklist summary to DEV EMAIL group(s).
 * Use after pre-release checklist completes (all steps run).
 */
export async function sendPreReleaseSummaryNotification(
  params: PreReleaseSummaryNotificationParams
): Promise<PreReleaseSummaryNotificationResult> {
  const to = params.to?.length ? params.to : getDevEmailRecipients();
  if (!to.length) {
    logger.warn('DEV email recipients not configured (DEV_EMAIL_GROUP / DEV_EMAIL_GROUPS). Skipping pre-release summary email.');
    return { sent: false, reason: 'No DEV email recipients configured' };
  }

  const subject = `[Pre-release] ${params.version} checklist ${params.overallPass ? 'passed' : 'completed with failures'}`;

  const resultsList = params.results
    .map((r) => `  - ${r.pass ? '✅' : '❌'} ${escapeHtml(r.task)}${r.notes ? ` — ${escapeHtml(r.notes)}` : ''}`)
    .join('\n');

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <h2 style="color: #1a1a1a;">Pre-release checklist summary</h2>
  <p><strong>Version:</strong> ${escapeHtml(params.version)} &nbsp; <strong>Status:</strong> ${params.overallPass ? '<span style="color: #0a0;">✅ Passed</span>' : '<span style="color: #c00;">❌ Completed with failures</span>'}</p>
  <p><strong>Results:</strong></p>
  <pre style="background: #f5f5f5; padding: 12px; border-radius: 6px; overflow-x: auto;">${resultsList}</pre>
  ${params.coverageSummary ? `<p><strong>Coverage:</strong> ${escapeHtml(params.coverageSummary)}</p>` : ''}
  ${params.rlseDocLink ? `<p><strong>Release doc:</strong> <a href="${escapeHtml(params.rlseDocLink)}">${escapeHtml(params.rlseDocLink)}</a></p>` : ''}
  <p style="margin-top: 24px; font-size: 12px; color: #666;">Sent by Askable release notification workflow.</p>
</body>
</html>`;

  const text = [
    `Pre-release checklist: ${params.version} — ${params.overallPass ? 'Passed' : 'Completed with failures'}`,
    '',
    'Results:',
    ...params.results.map((r) => `  ${r.pass ? '✅' : '❌'} ${r.task}${r.notes ? ` — ${r.notes}` : ''}`),
    ...(params.coverageSummary ? ['', 'Coverage: ' + params.coverageSummary] : []),
    ...(params.rlseDocLink ? ['', 'Release doc: ' + params.rlseDocLink] : []),
  ].join('\n');

  try {
    await sendEmail({ to, subject, html, text });
    logger.info('Pre-release summary notification sent', { to, version: params.version, overallPass: params.overallPass });
    return { sent: true, to };
  } catch (err) {
    logger.error('Failed to send pre-release summary notification', {
      error: err instanceof Error ? err.message : String(err),
      to,
      version: params.version,
    });
    return { sent: false, to, reason: err instanceof Error ? err.message : String(err) };
  }
}
