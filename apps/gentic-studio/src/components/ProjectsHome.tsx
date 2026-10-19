'use client';

import * as React from 'react';
import { Alert, Box, Button, Card, CardContent, CircularProgress, Stack, Typography } from '@mui/material';
import Link from 'next/link';
import { studioCopy, studioIds } from '@/cms/studio';
import { StatusChip } from '@/components/StatusChip';

type Project = {
  id: string;
  title: string;
  tier: string;
  stage: string;
  status: string;
  slug: string;
  vercelAppUrl?: string | null;
};

export default function ProjectsHome() {
  const [projects, setProjects] = React.useState<Project[]>([]);
  const [dbMode, setDbMode] = React.useState<string | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((body: { dbMode?: string }) => setDbMode(body.dbMode || null))
      .catch(() => setDbMode(null));

    fetch('/api/projects')
      .then(async (r) => {
        const body = (await r.json()) as { projects?: Project[]; error?: string; success?: boolean };
        if (!r.ok) {
          setLoadError(body.error || 'Failed to load projects');
          setProjects([]);
          return;
        }
        setLoadError(null);
        setProjects(body.projects || []);
      })
      .catch(() => {
        setLoadError('Failed to load projects');
        setProjects([]);
      });
  }, []);

  return (
    <Box id={studioIds.home.page}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h4">{studioCopy.homeTitle}</Typography>
          <Typography color="text.secondary">{studioCopy.homeSubtitle}</Typography>
        </Box>
        <Button id={studioIds.home.newProject} component={Link} href="/new" variant="contained">
          New app
        </Button>
      </Stack>
      {dbMode === 'memory' ? (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Studio is running in memory mode — projects do not survive Cloud Run restarts or other
          instances. Set <code>DATABASE_URL</code> and <code>STUDIO_DB_MODE=prisma</code>, run{' '}
          <code>npm run db:migrate</code>, then redeploy.
        </Alert>
      ) : null}
      {loadError ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {loadError}
        </Alert>
      ) : null}
      <Stack spacing={2}>
        {projects.length === 0 ? (
          <Typography color="text.secondary">No projects yet. Start an agent-native app.</Typography>
        ) : (
          projects.map((p) => {
            const active = p.status === 'running' || p.status === 'publishing';
            return (
              <Card
                key={p.id}
                variant="outlined"
                component={Link}
                href={`/projects/${p.id}`}
                sx={{ textDecoration: 'none' }}
              >
                <CardContent>
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1}>
                    <Box>
                      <Typography variant="h6">{p.title}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {p.slug} · {p.tier} · {p.stage}
                      </Typography>
                      {p.vercelAppUrl ? (
                        <Typography variant="body2" sx={{ mt: 0.5 }}>
                          {p.vercelAppUrl}
                        </Typography>
                      ) : null}
                    </Box>
                    <Stack direction="row" spacing={1} alignItems="center">
                      {active ? <CircularProgress size={14} thickness={5} /> : null}
                      <StatusChip status={p.status} />
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            );
          })
        )}
      </Stack>
    </Box>
  );
}
