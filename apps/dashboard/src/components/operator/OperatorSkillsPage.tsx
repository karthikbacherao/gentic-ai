'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import { OutlinedField } from '@repo/ui/components/forms/OutlinedField';
import SaveIcon from '@mui/icons-material/Save';
import { PageHeader } from '@repo/ui/dashboard';
import { useAuth } from '@/contexts/AuthContext';
import { genticSkillsPage } from '@/cms/gentic-dashboard';
import { getSkillBindings } from '@/lib/gentic/agents/agent-config';
import {
  fetchGenticAgents,
  fetchSkillsCatalog,
  patchGenticAgent,
} from '@/lib/gentic/agents/admin-client';
import type { GenticAgentRecord, GenticSkillCatalogEntry } from '@/lib/gentic/agents/types';

export default function OperatorSkillsPage() {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);
  const [skills, setSkills] = React.useState<GenticSkillCatalogEntry[]>([]);
  const [agents, setAgents] = React.useState<GenticAgentRecord[]>([]);
  const [selectedAgentId, setSelectedAgentId] = React.useState('');
  const [boundSkillIds, setBoundSkillIds] = React.useState<string[]>([]);

  const selectedAgent = React.useMemo(
    () => agents.find((agent) => agent.id === selectedAgentId) ?? null,
    [agents, selectedAgentId],
  );

  const load = React.useCallback(async () => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setError('Sign in required');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [catalog, agentRows] = await Promise.all([
        fetchSkillsCatalog(headers),
        fetchGenticAgents(headers),
      ]);
      setSkills(catalog);
      setAgents(agentRows);
      setSelectedAgentId((prev) => prev || agentRows[0]?.id || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load skills catalog');
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  React.useEffect(() => {
    if (authLoading) return;
    void load();
  }, [authLoading, load]);

  React.useEffect(() => {
    if (!selectedAgent) {
      setBoundSkillIds([]);
      return;
    }
    setBoundSkillIds(getSkillBindings(selectedAgent.configuration));
  }, [selectedAgent]);

  const toggleSkill = (skillId: string) => {
    setBoundSkillIds((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId],
    );
    setMessage(null);
  };

  const saveBindings = async () => {
    if (!selectedAgentId) return;
    const headers = getAuthHeaders();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const updated = await patchGenticAgent(headers, selectedAgentId, {
        configuration: { skillBindings: boundSkillIds },
      });
      setAgents((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setMessage('Skill bindings saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save bindings');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <PageHeader title={genticSkillsPage.title} subtitle={genticSkillsPage.subtitle} />

      {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
      {message ? <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert> : null}

      <Alert severity="info" sx={{ mb: 3 }}>
        Skills are defined in the platform registry (`@repo/lib`). This page binds skill IDs to
        agents via <code>configuration.skillBindings</code>.
      </Alert>

      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Stack spacing={2}>
            <Typography variant="h6">Bind skills to agent</Typography>
            <OutlinedField
              select
              label="Agent"
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              sx={{ maxWidth: 420 }}
              disabled={agents.length === 0 || saving}
            >
              {agents.map((agent) => (
                <MenuItem key={agent.id} value={agent.id}>
                  {agent.name} ({agent.id})
                </MenuItem>
              ))}
            </OutlinedField>
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              {skills.map((skill) => {
                const bound = boundSkillIds.includes(skill.skillId);
                return (
                  <Chip
                    key={skill.skillId}
                    label={bound ? `${skill.name} (bound)` : skill.name}
                    color={bound ? 'primary' : 'default'}
                    variant={bound ? 'filled' : 'outlined'}
                    onClick={() => toggleSkill(skill.skillId)}
                    disabled={!selectedAgentId || saving}
                  />
                );
              })}
            </Stack>
            <Stack direction="row" spacing={1}>
              <Button variant="contained" startIcon={<SaveIcon />} disabled={!selectedAgentId || saving} onClick={() => void saveBindings()}>
                Save bindings
              </Button>
              {selectedAgentId ? (
                <Button component={Link} href={`/agents/${selectedAgentId}`} variant="outlined">
                  Open agent detail
                </Button>
              ) : null}
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      <Typography variant="h6" sx={{ mb: 2 }}>
        Skills catalog
      </Typography>
      <Grid container spacing={2}>
        {skills.map((skill) => (
          <Grid key={skill.skillId} size={{ xs: 12, md: 6, lg: 4 }}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent>
                <Stack spacing={1}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="subtitle1">{skill.name}</Typography>
                    {skill.hasTool ? <Chip size="small" label="Tool" /> : <Chip size="small" label="Instructions" />}
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {skill.skillId}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {skill.description ?? 'No description'}
                  </Typography>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
