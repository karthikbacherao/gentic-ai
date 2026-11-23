#!/usr/bin/env node
/**
 * One-shot: patch generated apps that still redirect('/') from /login.
 * Usage: GITHUB_TOKEN=... node scripts/fix-login-redirect.mjs [repo...]
 */
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.error('GITHUB_TOKEN required');
  process.exit(1);
}

const repos = process.argv.slice(2).length
  ? process.argv.slice(2)
  : [
      'daily-weekly-activity-tracking',
      'messaging-management-for-ceos',
      'personal-finance-dashboard',
      'event-management-scheduler',
      'crm-dashboard',
      'team-manager-dashboard',
      'agentic-ticketing-dashboard',
      'ticketing-dashboard',
      'crm-workflows',
      'gym-workout-tracker',
      'diet-tracker',
    ];

async function patchRepo(repo) {
  const path = 'src/app/login/page.tsx';
  const metaRes = await fetch(`https://api.github.com/repos/gentic-ai/${repo}/contents/${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
    },
  });
  const meta = await metaRes.json();
  if (!metaRes.ok) {
    console.log(repo, 'skip', meta.message || metaRes.status);
    return;
  }
  const content = Buffer.from(meta.content, 'base64').toString('utf8');
  if (!content.includes("redirect('/')")) {
    console.log(repo, 'ok (no redirect to /)');
    return;
  }
  const next = content.replace("redirect('/')", "redirect('/app')");
  const putRes = await fetch(`https://api.github.com/repos/gentic-ai/${repo}/contents/${path}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: 'fix(auth): redirect authenticated /login visitors to /app, not marketing /',
      content: Buffer.from(next, 'utf8').toString('base64'),
      sha: meta.sha,
      branch: 'main',
    }),
  });
  const body = await putRes.json();
  console.log(repo, putRes.ok ? `patched ${body.commit?.sha}` : body.message || putRes.status);
}

for (const repo of repos) {
  await patchRepo(repo);
}
