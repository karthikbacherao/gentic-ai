'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  FormControlLabel,
  FormGroup,
  MenuItem,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  Typography,
} from '@mui/material';
import { OutlinedField } from '@repo/ui/components/forms/OutlinedField';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import SaveIcon from '@mui/icons-material/Save';
import { PageHeader } from '@repo/ui/dashboard';
import { useAuth } from '@/contexts/AuthContext';
import { genticAgentDetailPage } from '@/cms/gentic-dashboard';
import {
  buildKnowledgeCollectionConfigPatch,
  getKnowledgeCollectionIds,
  getSkillBindings,
} from '@/lib/gentic/agents/agent-config';
import {
  fetchGenticAgent,
  fetchKnowledgeCollectionsAndBindings,
  fetchSkillsCatalog,
  patchGenticAgent,
} from '@/lib/gentic/agents/admin-client';
import type { GenticAgentRecord, GenticSkillCatalogEntry } from '@/lib/gentic/agents/types';
import { fetchActivityLogs } from '@/lib/gentic/observability/admin-client';
import type { GenticActivityLogEntry } from '@/lib/gentic/observability/types';

type TabKey = 'profile' | 'collections' | 'sources' | 'skills' | 'activity';

type OperatorAgentDetailPageProps = {
  agentId: string;
};

export default function OperatorAgentDetailPage({ agentId }: OperatorAgentDetailPageProps) {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [tab, setTab] = React.useState<TabKey>('profile');
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const [agent, setAgent] = React.useState<GenticAgentRecord | null>(null);
  const [skillsCatalog, setSkillsCatalog] = React.useState<GenticSkillCatalogEntry[]>([]);
  const [collections, setCollections] = React.useState<
    Awaited<ReturnType<typeof fetchKnowledgeCollectionsAndBindings>>['collections']
  >([]);
  const [bindings, setBindings] = React.useState<
    Awaited<ReturnType<typeof fetchKnowledgeCollectionsAndBindings>>['bindings']
  >([]);
  const [activity, setActivity] = React.useState<GenticActivityLogEntry[]>([]);

  const [name, setName] = React.useState('');
  const [status, setStatus] = React.useState<'draft' | 'active' | 'inactive'>('draft');
  const [collectionIds, setCollectionIds] = React.useState<string[]>([]);
  const [sourceIds, setSourceIds] = React.useState<string[]>([]);
  const [skillIds, setSkillIds] = React.useState<string[]>([]);

  const applyAgentToForm = React.useCallback((record: GenticAgentRecord) => {
    setAgent(record);
    setName(record.name);
    setStatus(
      record.status === 'active' || record.status === 'inactive' ? record.status : 'draft',
    );
    setCollectionIds(getKnowledgeCollectionIds(record.configuration));
    setSourceIds(record.knowledgeSourceIds ?? []);
    setSkillIds(getSkillBindings(record.configuration));
  }, []);

  const refresh = React.useCallback(async () => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setError('Sign in required');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [agentRecord, knowledge, catalog, activityRows] = await Promise.all([
        fetchGenticAgent(headers, agentId),
        fetchKnowledgeCollectionsAndBindings(headers),
        fetchSkillsCatalog(headers),
        fetchActivityLogs(headers, { agentId, limit: 50 }),
      ]);
      applyAgentToForm(agentRecord);
      setCollections(knowledge.collections);
      setBindings(knowledge.bindings);
      setSkillsCatalog(catalog);
      setActivity(activityRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load agent');
    } finally {
      setLoading(false);
    }
  }, [agentId, applyAgentToForm, getAuthHeaders]);

  React.useEffect(() => {
    if (authLoading) return;
    void refresh();
  }, [authLoading, refresh]);

  const visibleBindings = React.useMemo(() => {
    if (collectionIds.length === 0) return bindings;
    return bindings.filter((b) => collectionIds.includes(b.knowledgeCollectionId));
  }, [bindings, collectionIds]);

  const saveProfile = async () => {
    const headers = getAuthHeaders();
    setSaving(true);
    setMessage(null);
    try {
      const updated = await patchGenticAgent(headers, agentId, { name: name.trim(), status });
      applyAgentToForm(updated);
      setMessage('Profile saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const saveCollections = async () => {
    const headers = getAuthHeaders();
    setSaving(true);
    setMessage(null);
    try {
      const updated = await patchGenticAgent(headers, agentId, {
        configuration: buildKnowledgeCollectionConfigPatch(collectionIds),
      });
      applyAgentToForm(updated);
      setMessage('Collections saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save collections');
    } finally {
      setSaving(false);
    }
  };

  const saveSources = async () => {
    const headers = getAuthHeaders();
    setSaving(true);
    setMessage(null);
    try {
      const updated = await patchGenticAgent(headers, agentId, { knowledgeSourceIds: sourceIds });
      applyAgentToForm(updated);
      setMessage('Source bindings saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save sources');
    } finally {
      setSaving(false);
    }
  };

  const saveSkills = async () => {
    const headers = getAuthHeaders();
    setSaving(true);
    setMessage(null);
    try {
      const updated = await patchGenticAgent(headers, agentId, {
        configuration: { skillBindings: skillIds },
      });
      applyAgentToForm(updated);
      setMessage('Skills saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save skills');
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

  if (error && !agent) {
    return (
      <Box sx={{ py: 4 }}>
        <Typography color="error">{error}</Typography>
        <Button sx={{ mt: 2 }} component={Link} href="/agents">
          Back to agents
        </Button>
      </Box>
    );
  }

  return (
    <Box>
      <PageHeader
        title={agent?.name ?? genticAgentDetailPage.title}
        subtitle={genticAgentDetailPage.subtitle}
        actionButton={
          <Stack direction="row" spacing={1}>
            <Button component={Link} href="/agents" variant="outlined">
              All agents
            </Button>
            <Button
              component={Link}
              href={`/playground?agentId=${encodeURIComponent(agentId)}`}
              variant="outlined"
              endIcon={<OpenInNewIcon />}
            >
              Playground
            </Button>
          </Stack>
        }
      />

      {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
      {message ? <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert> : null}

      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Agent ID: <code>{agentId}</code>
        {agent?.type ? ` · Type: ${agent.type}` : null}
      </Typography>

      <Tabs value={tab} onChange={(_, value: TabKey) => setTab(value)} sx={{ mb: 2 }}>
        <Tab label="Profile" value="profile" />
        <Tab label="Collections" value="collections" />
        <Tab label="Sources" value="sources" />
        <Tab label="Skills" value="skills" />
        <Tab label="Activity" value="activity" />
      </Tabs>

      {tab === 'profile' ? (
        <Card variant="outlined">
          <CardContent>
            <Stack spacing={2} sx={{ maxWidth: 480 }}>
              <OutlinedField label="Name" value={name} onChange={(e) => setName(e.target.value)} />
              <OutlinedField
                select
                label="Status"
                value={status}
                onChange={(e) => setStatus(e.target.value as typeof status)}
              >
                <MenuItem value="draft">Draft</MenuItem>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </OutlinedField>
              <Button
                variant="contained"
                startIcon={<SaveIcon />}
                disabled={saving || !name.trim()}
                onClick={() => void saveProfile()}
              >
                Save profile
              </Button>
            </Stack>
          </CardContent>
        </Card>
      ) : null}

      {tab === 'collections' ? (
        <Card variant="outlined">
          <CardContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Associate one or more knowledge collections with this agent.
            </Typography>
            {collections.length === 0 ? (
              <Typography color="text.secondary">No collections yet. Create sources under Knowledge.</Typography>
            ) : (
              <FormGroup>
                {collections.map((collection) => (
                  <FormControlLabel
                    key={collection.id}
                    control={
                      <Checkbox
                        checked={collectionIds.includes(collection.id)}
                        onChange={(e) => {
                          setCollectionIds((prev) =>
                            e.target.checked
                              ? [...prev, collection.id]
                              : prev.filter((id) => id !== collection.id),
                          );
                        }}
                      />
                    }
                    label={
                      <Stack direction="row" spacing={1} alignItems="center">
                        <span>{collection.name}</span>
                        {collection.isDefault ? <Chip size="small" label="Default" /> : null}
                      </Stack>
                    }
                  />
                ))}
              </FormGroup>
            )}
            <Button
              sx={{ mt: 2 }}
              variant="contained"
              startIcon={<SaveIcon />}
              disabled={saving}
              onClick={() => void saveCollections()}
            >
              Save collections
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {tab === 'sources' ? (
        <Card variant="outlined">
          <CardContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Bind knowledge sources from the selected collections ({collectionIds.length} selected).
            </Typography>
            {visibleBindings.length === 0 ? (
              <Typography color="text.secondary">
                No source bindings match the selected collections.
              </Typography>
            ) : (
              <FormGroup>
                {visibleBindings.map((binding) => (
                  <FormControlLabel
                    key={binding.id}
                    control={
                      <Checkbox
                        checked={sourceIds.includes(binding.id)}
                        onChange={(e) => {
                          setSourceIds((prev) =>
                            e.target.checked
                              ? [...prev, binding.id]
                              : prev.filter((id) => id !== binding.id),
                          );
                        }}
                      />
                    }
                    label={
                      <Stack>
                        <Typography variant="body2">{binding.canonicalUrl}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {binding.sourceType}
                        </Typography>
                      </Stack>
                    }
                  />
                ))}
              </FormGroup>
            )}
            <Button
              sx={{ mt: 2 }}
              variant="contained"
              startIcon={<SaveIcon />}
              disabled={saving}
              onClick={() => void saveSources()}
            >
              Save sources
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {tab === 'skills' ? (
        <Card variant="outlined">
          <CardContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Bind packaged skills from the platform registry. Definitions are read-only in code.
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              {skillsCatalog.map((skill) => {
                const bound = skillIds.includes(skill.skillId);
                return (
                  <Chip
                    key={skill.skillId}
                    label={bound ? `${skill.name} (bound)` : skill.name}
                    color={bound ? 'primary' : 'default'}
                    variant={bound ? 'filled' : 'outlined'}
                    onClick={() => {
                      setSkillIds((prev) =>
                        bound
                          ? prev.filter((id) => id !== skill.skillId)
                          : [...prev, skill.skillId],
                      );
                    }}
                    disabled={saving}
                  />
                );
              })}
            </Stack>
            <Button
              sx={{ mt: 2 }}
              variant="contained"
              startIcon={<SaveIcon />}
              disabled={saving}
              onClick={() => void saveSkills()}
            >
              Save skills
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {tab === 'activity' ? (
        <Card variant="outlined">
          <CardContent>
            {activity.length === 0 ? (
              <Typography color="text.secondary">No recent activity for this agent.</Typography>
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Time</TableCell>
                    <TableCell>Event</TableCell>
                    <TableCell>Session</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {activity.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>{new Date(row.createdAt).toLocaleString()}</TableCell>
                      <TableCell>{row.eventType}</TableCell>
                      <TableCell>{row.sessionId ?? '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : null}
    </Box>
  );
}
