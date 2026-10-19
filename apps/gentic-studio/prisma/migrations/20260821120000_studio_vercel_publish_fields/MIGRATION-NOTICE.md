# Studio Vercel publish progress fields

## Summary

Adds nullable columns on `gentic_studio.projects` so the dashboard can poll
deployment progress and show the live app URL after publish:

- `vercelProjectId`
- `vercelDeploymentId`
- `vercelDeploymentUrl`
- `vercelAppUrl`
- `vercelDeploymentStatus`

## Apply

```bash
cd apps/gentic-studio
npm run db:migrate
```

Safe to re-run (`IF NOT EXISTS`). Memory mode does not need this migration.
