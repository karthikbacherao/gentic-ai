"use client";

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { PageHeader } from '@repo/ui/dashboard';
import { useAuth } from '@/contexts/AuthContext';
import { listBaseSkills, resolveSkillWithEnhancement } from '@/lib/skills/registry';
import { getSkillEnhancement, saveSkillEnhancement } from '@/lib/skills/enhancements';
import { askbAgents } from '@/lib/db/operations';
import type { SkillDefinition } from '@/lib/skills/types';

type AskableAgent = {
  id: string;
  name?: string;
  type?: string;
  configuration?: {
    skillBindings?: string[];
    [key: string]: unknown;
  };
};

export default function AskableAdminSkillsPage() {
  const { getAuthHeaders } = useAuth();
  const [authHeaders, setAuthHeaders] = React.useState<Record<string, string>>(
    {}
  );
  const [hasAuth, setHasAuth] = React.useState(false);
  const [skills] = React.useState<SkillDefinition[]>(() => listBaseSkills());
  const [selectedSkillKey, setSelectedSkillKey] = React.useState<string>(skills[0]?.skillKey ?? '');
  const [enhancementMarkdown, setEnhancementMarkdown] = React.useState('');
  const [agents, setAgents] = React.useState<AskableAgent[]>([]);
  const [selectedAgentId, setSelectedAgentId] = React.useState('');
  const [agentSkillBindings, setAgentSkillBindings] = React.useState<string[]>([]);
  const [agentsLoading, setAgentsLoading] = React.useState(false);
  const [bindingsSaving, setBindingsSaving] = React.useState(false);
  const [bindingsSaved, setBindingsSaved] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  const selectedSkill = React.useMemo(
    () => skills.find((skill) => skill.skillKey === selectedSkillKey) ?? null,
    [skills, selectedSkillKey]
  );

  const resolvedSkill = React.useMemo(
    () => (selectedSkill ? resolveSkillWithEnhancement(selectedSkill.skillKey, enhancementMarkdown) : null),
    [selectedSkill, enhancementMarkdown]
  );

  const selectedAgent = React.useMemo(
    () => agents.find((agent) => agent.id === selectedAgentId) ?? null,
    [agents, selectedAgentId]
  );

  React.useEffect(() => {
    try {
      const headers = getAuthHeaders();
      const hasAny = headers && Object.keys(headers).length > 0;
      setAuthHeaders(hasAny ? headers : {});
      setHasAuth(hasAny);
    } catch {
      setAuthHeaders({});
      setHasAuth(false);
    }
  }, [getAuthHeaders]);

  const loadEnhancement = React.useCallback(async () => {
    if (!selectedSkillKey) {
      return;
    }
    if (!hasAuth) {
      setEnhancementMarkdown('');
      return;
    }
    setLoading(true);
    setSaved(false);
    try {
      const markdown = await getSkillEnhancement(selectedSkillKey, authHeaders);
      setEnhancementMarkdown(markdown);
    } finally {
      setLoading(false);
    }
  }, [authHeaders, hasAuth, selectedSkillKey]);

  React.useEffect(() => {
    loadEnhancement();
  }, [loadEnhancement]);

  const loadAgents = React.useCallback(async () => {
    if (!hasAuth) {
      const localAgent: AskableAgent = {
        id: 'local-agent',
        name: 'Local Demo Agent',
        type: 'local',
        configuration: { skillBindings: [] },
      };
      setAgents([localAgent]);
      setSelectedAgentId((prev) => prev || localAgent.id);
      return;
    }
    setAgentsLoading(true);
    try {
      const rows = await askbAgents.list({ take: 100 }, authHeaders);
      const list = Array.isArray(rows) ? (rows as AskableAgent[]) : [];
      setAgents(list);
      if (list.length > 0) {
        const firstId = list[0]?.id ?? '';
        setSelectedAgentId((prev) => prev || firstId);
      }
    } finally {
      setAgentsLoading(false);
    }
  }, [authHeaders, hasAuth]);

  React.useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  React.useEffect(() => {
    const bindings = selectedAgent?.configuration?.skillBindings;
    setAgentSkillBindings(Array.isArray(bindings) ? bindings : []);
    setBindingsSaved(false);
  }, [selectedAgent]);

  const toggleAgentSkillBinding = React.useCallback((skillKey: string) => {
    setAgentSkillBindings((prev) =>
      prev.includes(skillKey) ? prev.filter((item) => item !== skillKey) : [...prev, skillKey]
    );
    setBindingsSaved(false);
  }, []);

  return (
    <Box sx={{ px: { xs: 2, md: 3 }, pb: 2 }}>
      <PageHeader
        title="Skills Registry Admin"
        subtitle="Base skills are code-defined and read-only. Add tenant enhancement
markdown for prompt-level customization."
      />
      <Stack spacing={3}>
        <Alert severity="info">
          Base skill definitions and tool contracts are not editable in this UI.
          This page only manages `skill.md` style enhancement instructions
          stored in DB.
        </Alert>
        {!hasAuth && (
          <Alert severity="warning">
            Local mode enabled (no auth). You can explore catalog and bindings,
            but changes are not persisted to the backend.
          </Alert>
        )}

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Stack spacing={2}>
            <Typography variant="h6">Agent skill binding</Typography>
            <Typography variant="body2" color="text.secondary">
              Bind catalog skills to a specific agent. Bindings are saved to the
              agent configuration.
            </Typography>
            <TextField
              select
              label="Agent"
              value={selectedAgentId}
              onChange={(event) => setSelectedAgentId(event.target.value)}
              disabled={agentsLoading || agents.length === 0 || bindingsSaving}
              sx={{ maxWidth: 420 }}
            >
              {agents.map((agent) => (
                <MenuItem key={agent.id} value={agent.id}>
                  {agent.name || agent.id}
                </MenuItem>
              ))}
            </TextField>

            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1}
              useFlexGap
              flexWrap="wrap"
            >
              {skills.map((skill) => {
                const isBound = agentSkillBindings.includes(skill.skillKey);
                return (
                  <Chip
                    key={`bind-${skill.skillKey}`}
                    label={
                      isBound
                        ? `${skill.displayName} (bound)`
                        : skill.displayName
                    }
                    color={isBound ? 'primary' : 'default'}
                    variant={isBound ? 'filled' : 'outlined'}
                    onClick={() => toggleAgentSkillBinding(skill.skillKey)}
                    disabled={!selectedAgentId || bindingsSaving}
                  />
                );
              })}
            </Stack>

            <Stack direction="row" spacing={1}>
              <Button
                variant="outlined"
                disabled={agentsLoading || bindingsSaving}
                onClick={loadAgents}
              >
                {agentsLoading ? 'Loading…' : 'Reload agents'}
              </Button>
              <Button
                variant="contained"
                disabled={!selectedAgentId || bindingsSaving}
                onClick={async () => {
                  if (!selectedAgent) return;
                  setBindingsSaving(true);
                  setBindingsSaved(false);
                  try {
                    if (hasAuth) {
                      await askbAgents.update(
                        selectedAgent.id,
                        {
                          configuration: {
                            ...(selectedAgent.configuration || {}),
                            skillBindings: agentSkillBindings,
                          },
                        },
                        authHeaders
                      );
                    }
                    setAgents((prev) =>
                      prev.map((agent) =>
                        agent.id === selectedAgent.id
                          ? {
                              ...agent,
                              configuration: {
                                ...(agent.configuration || {}),
                                skillBindings: agentSkillBindings,
                              },
                            }
                          : agent
                      )
                    );
                    setBindingsSaved(true);
                  } finally {
                    setBindingsSaving(false);
                  }
                }}
              >
                {bindingsSaving ? 'Saving bindings…' : 'Save agent bindings'}
              </Button>
              {bindingsSaved && (
                <Chip color="success" label="Bindings saved" size="small" />
              )}
            </Stack>
          </Stack>
        </Paper>

        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          useFlexGap
        >
          {skills.map((skill) => (
            <Chip
              key={skill.skillKey}
              label={skill.displayName}
              color={skill.skillKey === selectedSkillKey ? 'primary' : 'default'}
              variant={skill.skillKey === selectedSkillKey ? 'filled' : 'outlined'}
              onClick={() => setSelectedSkillKey(skill.skillKey)}
            />
          ))}
        </Stack>

        {selectedSkill && (
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Stack spacing={2}>
              <Typography variant="h6">{selectedSkill.displayName}</Typography>
              <Stack direction="row" spacing={1}>
                <Chip label={selectedSkill.type} size="small" />
                <Chip label={selectedSkill.skillKey} size="small" />
                <Chip label={`v${selectedSkill.version}`} size="small" />
              </Stack>
              <Typography variant="body2" color="text.secondary">
                Owner: {selectedSkill.owner}
              </Typography>

              <Divider />

              <Typography variant="subtitle2">
                Base agent instructions (read-only)
              </Typography>
              <TextField
                value={selectedSkill.agentInstructions}
                multiline
                minRows={8}
                fullWidth
                InputProps={{ readOnly: true }}
              />

              {selectedSkill.toolCall && (
                <>
                  <Typography variant="subtitle2">
                    Tool contract (read-only)
                  </Typography>
                  <TextField
                    value={JSON.stringify(selectedSkill.toolCall, null, 2)}
                    multiline
                    minRows={8}
                    fullWidth
                    InputProps={{ readOnly: true }}
                  />
                </>
              )}

              <Typography variant="subtitle2">
                Enhancement markdown (editable)
              </Typography>
              <TextField
                value={enhancementMarkdown}
                onChange={(event) => setEnhancementMarkdown(event.target.value)}
                multiline
                minRows={10}
                fullWidth
                placeholder={
                  '## Tenant-specific guidance\n' +
                  '- Add any custom behavior instructions here.'
                }
                disabled={loading || saving}
              />

              <Stack direction="row" spacing={1}>
                <Button
                  variant="outlined"
                  onClick={loadEnhancement}
                  disabled={loading || saving}
                >
                  {loading ? 'Loading…' : 'Reload'}
                </Button>
                <Button
                  variant="contained"
                  disabled={loading || saving}
                  onClick={async () => {
                    if (!selectedSkill) return;
                    setSaving(true);
                    setSaved(false);
                    try {
                      if (hasAuth) {
                        await saveSkillEnhancement(
                          selectedSkill.skillKey,
                          enhancementMarkdown,
                          authHeaders
                        );
                      }
                      setSaved(true);
                    } finally {
                      setSaving(false);
                    }
                  }}
                >
                  {saving ? 'Saving…' : 'Save enhancement'}
                </Button>
                {saved && (
                  <Chip color="success" label="Saved" size="small" />
                )}
              </Stack>

              <Divider />

              <Typography variant="subtitle2">
                Effective instructions preview
              </Typography>
              <Box
                sx={{
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 1,
                  p: 2,
                  backgroundColor: 'background.default',
                  whiteSpace: 'pre-wrap',
                  fontFamily: 'monospace',
                  fontSize: 13,
                }}
              >
                {resolvedSkill?.effectiveInstructions ?? ''}
              </Box>
            </Stack>
          </Paper>
        )}
      </Stack>
    </Box>
  );
}
