"use client";

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Checkbox,
  Chip,
  FormControl,
  FormControlLabel,
  FormGroup,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
} from '@mui/material';
import { PageHeader } from '@repo/ui/dashboard';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import {
  AGENT_ROLES,
  AGENT_CHANNEL_TYPES,
  AGENT_INDUSTRIES,
  AGENT_CATEGORIES,
  AGENT_VALUE_SETTINGS,
  ROLE_UX_FIELDS,
  INDUSTRY_UX_FIELDS,
  ROLE_PANEL_COPY,
  AGENT_IDENTITY_FIELD_COPY,
  LANGUAGE_OPTIONS,
  type AgentRoleId,
  type AgentChannelType,
  type AgentIndustryId,
  type AgentUxFieldDef,
} from '@/cms/agent-taxonomy';
import { askableAgentWizard } from '@/cms/askable-dashboard';
import { adminFetch, adminKnowledgeCollectionsPath } from '@/lib/admin/admin-fetch';
import { mergeWebsiteCollection, markWebsiteOnboarding } from '@/lib/admin/onboarding-state';

type KnowledgeCollection = {
  id: string;
  key: string;
  name: string;
  isDefault: boolean;
};

type SourceBinding = {
  id: string;
  canonicalUrl: string | null;
  sourceType: string;
  knowledgeCollectionId: string | null;
};

function allowedDomainsFromBindings(bindings: SourceBinding[]): string[] {
  const domains = new Set<string>();
  for (const binding of bindings) {
    if (!binding.canonicalUrl) continue;
    try {
      const host = new URL(binding.canonicalUrl).hostname.toLowerCase();
      if (!host) continue;
      domains.add(host);
      if (host.startsWith('www.')) {
        domains.add(host.slice(4));
      }
    } catch {
      // skip invalid URLs
    }
  }
  return [...domains];
}

/** Operator-facing copy for how a field affects agent behavior — never internal prompts (P1X-2c–d). */
function UsageExplanation({ text }: { text: string }) {
  return (
    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
      {text}
    </Typography>
  );
}

function RoleOrIndustryUxFields({
  fields,
  values,
  onChange,
}: {
  fields: AgentUxFieldDef[];
  values: Record<string, boolean | string>;
  onChange: React.Dispatch<React.SetStateAction<Record<string, boolean | string>>>;
}) {
  return (
    <FormGroup>
      {fields.map((f) =>
        f.type === 'boolean' ? (
          <Box key={f.key} sx={{ mb: 1.5 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={Boolean(values[f.key])}
                  onChange={(e) => onChange((prev) => ({ ...prev, [f.key]: e.target.checked }))}
                />
              }
              label={f.label}
            />
            {f.usageExplanation && (
              <Typography variant="caption" color="text.secondary" display="block" sx={{ pl: 4 }}>
                {f.usageExplanation}
              </Typography>
            )}
          </Box>
        ) : (
          <TextField
            key={f.key}
            label={f.label}
            helperText={f.usageExplanation}
            value={(values[f.key] as string) ?? ''}
            onChange={(e) => onChange((prev) => ({ ...prev, [f.key]: e.target.value }))}
            fullWidth
            sx={{ mb: 1.5 }}
          />
        ),
      )}
    </FormGroup>
  );
}

export function AgentCreateWizard() {
  const { user, getAuthHeaders, refreshTenants, checkSession, switchTenant } = useAuth();
  const activeTenantId = user?.tenantId ?? '';
  const router = useRouter();
  const [activeStep, setActiveStep] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);
  const [creating, setCreating] = React.useState(false);

  const [name, setName] = React.useState('');
  const [agentId, setAgentId] = React.useState('');
  const [agentIdUsedSuffix, setAgentIdUsedSuffix] = React.useState(false);
  const [agentIdChecking, setAgentIdChecking] = React.useState(false);
  const [role, setRole] = React.useState<AgentRoleId | ''>('');
  const [industry, setIndustry] = React.useState<AgentIndustryId | ''>('');
  const [category, setCategory] = React.useState('');
  const [channelType, setChannelType] = React.useState<AgentChannelType | ''>('');
  const [valueSettings, setValueSettings] = React.useState<string[]>([]);
  const [complianceEnabled, setComplianceEnabled] = React.useState(true);
  const [languageCode, setLanguageCode] = React.useState('en-IN');
  const [brandName, setBrandName] = React.useState('');
  const [businessContext, setBusinessContext] = React.useState('');
  const [handoffEnabled, setHandoffEnabled] = React.useState(false);
  const [handoffPhone, setHandoffPhone] = React.useState('');
  const [roleUx, setRoleUx] = React.useState<Record<string, boolean | string>>({});
  const [industryUx, setIndustryUx] = React.useState<Record<string, boolean | string>>({});
  const [knowledgeCollectionId, setKnowledgeCollectionId] = React.useState('');
  const [collections, setCollections] = React.useState<KnowledgeCollection[]>([]);
  const [bindings, setBindings] = React.useState<SourceBinding[]>([]);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    const headers = getAuthHeaders();
    if (!headers.Authorization || !activeTenantId) return;

    const cached = mergeWebsiteCollection(activeTenantId, []);
    if (cached.length > 0) {
      setCollections(cached);
      setKnowledgeCollectionId(cached[0]?.id ?? '');
    }

    adminFetch<{ collections: KnowledgeCollection[]; bindings?: SourceBinding[] }>(
      adminKnowledgeCollectionsPath(activeTenantId),
      headers,
    )
      .then((data) => {
        const merged = mergeWebsiteCollection(activeTenantId, data.collections ?? []);
        setCollections(merged);
        setBindings(data.bindings ?? []);
        const defaultCol = merged.find((c) => c.isDefault) ?? merged[0];
        setKnowledgeCollectionId(defaultCol?.id ?? '');
      })
      .catch(() => {
        setCollections([]);
        setBindings([]);
        setKnowledgeCollectionId('');
      });
  }, [getAuthHeaders, activeTenantId]);

  React.useEffect(() => {
    const trimmed = name.trim();
    if (!trimmed) {
      setAgentId('');
      setAgentIdUsedSuffix(false);
      return;
    }

    const headers = getAuthHeaders();
    if (!headers.Authorization) return;

    setAgentIdChecking(true);
    const timer = window.setTimeout(() => {
      adminFetch<{ id: string; usedSuffix: boolean }>(
        `/api/askable/admin/agents/suggest-id?name=${encodeURIComponent(trimmed)}`,
        headers,
      )
        .then((data) => {
          setAgentId(data.id ?? '');
          setAgentIdUsedSuffix(Boolean(data.usedSuffix));
        })
        .catch(() => {
          setAgentId('');
          setAgentIdUsedSuffix(false);
        })
        .finally(() => setAgentIdChecking(false));
    }, 300);

    return () => window.clearTimeout(timer);
  }, [name, getAuthHeaders]);

  const canNext = () => {
    if (activeStep === 0) return Boolean(role);
    if (activeStep === 1) return Boolean(industry && category);
    if (activeStep === 2) return Boolean(channelType);
    if (activeStep === 3) return Boolean(name.trim() && agentId && !agentIdChecking);
    if (activeStep === 4) return Boolean(name.trim() && agentId && !agentIdChecking && user);
    return true;
  };

  const handleCreate = async () => {
    if (!user) return;
    setCreating(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const headers = getAuthHeaders();
      const freshId = await adminFetch<{ id: string }>(
        `/api/askable/admin/agents/suggest-id?name=${encodeURIComponent(name.trim())}`,
        headers,
      );
      const resolvedId = freshId.id;
      if (!resolvedId) {
        throw new Error('Could not generate a valid agent ID from this name');
      }

      const agentTypeValue = channelType === 'phone' ? 'phone_call' : 'website';
      const type = role === 'customer_support' ? 'support' : 'qna';

      const promote = await adminFetch<{ tenantId: string; promoted: boolean }>(
        '/api/askable/admin/tenants',
        headers,
        {
          method: 'POST',
          body: JSON.stringify({
            action: 'promote-first-agent',
            brandName: brandName.trim() || undefined,
            agentName: name.trim(),
            agentId: resolvedId,
          }),
        },
      );
      const tenantId = promote.tenantId || user.tenantId;
      if (tenantId !== user.tenantId) {
        await switchTenant(tenantId);
      }

      const configuration: Record<string, unknown> = {
        role,
        industry,
        category,
        agentType: agentTypeValue,
        channelType,
        valueSettings,
        complianceEnabled,
        languageCode,
        configurationVersion: 1,
        actorUserId: user.id,
        roleUx,
        agentUx: {
          brandName: brandName.trim() || undefined,
          handoffEnabled,
          ...(handoffPhone.trim() ? { handoffPhoneNumbers: [handoffPhone.trim()] } : {}),
        },
        enableHandoff: handoffEnabled,
        ...(handoffEnabled
          ? {
              handoffConfig: {
                telephonyProvider: 'twilio' as const,
                handoffPhoneNumbers: handoffPhone.trim() ? [handoffPhone.trim()] : [],
                qualificationConfig: {
                  guidelines:
                    'Hand off when the user asks for a human or shows clear frustration/agitation after you tried to help. Website: request_sales_callback with E.164 phone. Phone: transfer_to_agent with a short summary in the same turn.',
                },
              },
            }
          : {}),
        businessContext: businessContext.trim() || undefined,
        knowledgeCollectionId: knowledgeCollectionId || undefined,
        knowledgeGraphTenantId: tenantId,
        knowledgeGraphUserId: user.id,
      };

      if (industry && INDUSTRY_UX_FIELDS[industry]) {
        configuration.industryUx = industryUx;
      }

      const websiteBindings = bindings.filter((b) => b.sourceType === 'WEBSITE_URL');
      const bindingIdsForCollection = websiteBindings
        .filter((b) => !knowledgeCollectionId || b.knowledgeCollectionId === knowledgeCollectionId)
        .map((b) => b.id);
      const allowedDomains = allowedDomainsFromBindings(websiteBindings);
      if (allowedDomains.length > 0) {
        configuration.allowedDomains = allowedDomains;
      }

      const createData = await adminFetch<{ data?: { id?: string; name?: string } }>(
        '/api/create-agent',
        getAuthHeaders(),
        {
          method: 'POST',
          body: JSON.stringify({
            id: resolvedId,
            name: name.trim(),
            tenantId,
            userId: user.id,
            type,
            status: 'active',
            configuration,
            knowledgeSourceIds: bindingIdsForCollection,
          }),
        },
      );

      await checkSession();
      await refreshTenants();

      const createdId = createData.data?.id ?? resolvedId;
      setSuccessMessage(`Agent "${createData.data?.name ?? name.trim()}" created.`);
      router.push(`/askable/agents?created=${encodeURIComponent(createdId)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Create failed');
    } finally {
      setCreating(false);
    }
  };

  const roleUxFields = role ? ROLE_UX_FIELDS[role] : [];
  const industryUxFields = industry ? (INDUSTRY_UX_FIELDS[industry] ?? []) : [];

  return (
    <>
      <PageHeader title={askableAgentWizard.title} subtitle={askableAgentWizard.subtitle} />
      <Stack spacing={3}>
        <Stepper activeStep={activeStep} alternativeLabel>
          {askableAgentWizard.steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        {error && <Alert severity="error">{error}</Alert>}
        {successMessage && <Alert severity="success">{successMessage}</Alert>}

        {activeStep === 0 && (
          <Stack direction="row" spacing={2} useFlexGap flexWrap="wrap">
            {AGENT_ROLES.map((r) => (
              <Card
                key={r.id}
                variant="outlined"
                sx={{
                  width: { xs: '100%', sm: 280 },
                  borderColor: role === r.id ? 'primary.main' : 'divider',
                  borderWidth: role === r.id ? 2 : 1,
                }}
              >
                <CardActionArea onClick={() => setRole(r.id)}>
                  <CardContent>
                    <Typography variant="h6">{r.label}</Typography>
                    <Typography variant="body2" color="text.secondary">{r.description}</Typography>
                  </CardContent>
                </CardActionArea>
              </Card>
            ))}
          </Stack>
        )}

        {activeStep === 1 && (
          <Stack spacing={2} sx={{ maxWidth: 520 }}>
            <FormControl fullWidth>
              <InputLabel>Industry</InputLabel>
              <Select
                label="Industry"
                value={industry}
                onChange={(e) => {
                  setIndustry(e.target.value as AgentIndustryId);
                  setCategory('');
                }}
              >
                {AGENT_INDUSTRIES.map((i) => (
                  <MenuItem key={i.id} value={i.id}>{i.label}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth disabled={!industry}>
              <InputLabel>Category</InputLabel>
              <Select
                label="Category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {(industry ? AGENT_CATEGORIES[industry] : []).map((c) => (
                  <MenuItem key={c.id} value={c.id}>{c.label}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>
        )}

        {activeStep === 2 && (
          <Stack direction="row" spacing={2} useFlexGap flexWrap="wrap">
            {AGENT_CHANNEL_TYPES.map((c) => (
              <Card
                key={c.id}
                variant="outlined"
                sx={{
                  width: { xs: '100%', sm: 200 },
                  borderColor: channelType === c.id ? 'primary.main' : 'divider',
                  borderWidth: channelType === c.id ? 2 : 1,
                }}
              >
                <CardActionArea onClick={() => setChannelType(c.id)}>
                  <CardContent>
                    <Typography variant="subtitle1">{c.label}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      {c.usageExplanation}
                    </Typography>
                  </CardContent>
                </CardActionArea>
              </Card>
            ))}
          </Stack>
        )}

        {activeStep === 3 && (
          <Stack spacing={3} sx={{ maxWidth: 640 }}>
            <Box>
              <Typography variant="subtitle1" sx={{ mb: 0.5 }}>
                Agent identity
              </Typography>
              <UsageExplanation
                text="Basic identity and tone settings. The agent uses these at runtime; internal system prompts are not shown here."
              />
              <Stack spacing={2}>
                <TextField label="Agent name" value={name} onChange={(e) => setName(e.target.value)} required />
                {agentIdChecking && (
                  <Typography variant="caption" color="text.secondary" sx={{ mt: -1.5, display: 'block' }}>
                    Checking ID availability…
                  </Typography>
                )}
                {!agentIdChecking && agentId && (
                  <Typography variant="caption" color="text.secondary" sx={{ mt: -1.5, display: 'block' }}>
                    Agent ID: {agentId}
                    {agentIdUsedSuffix ? ' (suffix added — base ID already in use)' : ''}
                  </Typography>
                )}
                <FormControl fullWidth>
                  <InputLabel>{AGENT_IDENTITY_FIELD_COPY.languageCode.label}</InputLabel>
                  <Select
                    label={AGENT_IDENTITY_FIELD_COPY.languageCode.label}
                    value={languageCode}
                    onChange={(e) => setLanguageCode(e.target.value)}
                  >
                    {LANGUAGE_OPTIONS.map((l) => (
                      <MenuItem key={l.value} value={l.value}>{l.label}</MenuItem>
                    ))}
                  </Select>
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                    {AGENT_IDENTITY_FIELD_COPY.languageCode.usageExplanation}
                  </Typography>
                </FormControl>
                <TextField
                  label={AGENT_IDENTITY_FIELD_COPY.brandName.label}
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder={askableAgentWizard.brandNamePlaceholder}
                  helperText={AGENT_IDENTITY_FIELD_COPY.brandName.usageExplanation}
                />
              </Stack>
            </Box>

            <Box>
              <Typography variant="subtitle2">{AGENT_IDENTITY_FIELD_COPY.valueSettings.title}</Typography>
              <UsageExplanation text={AGENT_IDENTITY_FIELD_COPY.valueSettings.usageExplanation} />
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                {AGENT_VALUE_SETTINGS.map((v) => {
                  const selected = valueSettings.includes(v.id);
                  return (
                    <Chip
                      key={v.id}
                      label={v.label}
                      color={selected ? 'primary' : 'default'}
                      variant={selected ? 'filled' : 'outlined'}
                      onClick={() =>
                        setValueSettings((prev) =>
                          prev.includes(v.id) ? prev.filter((x) => x !== v.id) : [...prev, v.id],
                        )
                      }
                    />
                  );
                })}
              </Stack>
            </Box>

            <Box>
              <FormControlLabel
                control={
                  <Checkbox checked={complianceEnabled} onChange={(e) => setComplianceEnabled(e.target.checked)} />
                }
                label={AGENT_IDENTITY_FIELD_COPY.complianceEnabled.label}
              />
              <Typography variant="caption" color="text.secondary" display="block" sx={{ pl: 4 }}>
                {AGENT_IDENTITY_FIELD_COPY.complianceEnabled.usageExplanation}
              </Typography>
              <FormControlLabel
                control={
                  <Checkbox checked={handoffEnabled} onChange={(e) => setHandoffEnabled(e.target.checked)} />
                }
                label={AGENT_IDENTITY_FIELD_COPY.handoffEnabled.label}
                sx={{ mt: 1 }}
              />
              <Typography variant="caption" color="text.secondary" display="block" sx={{ pl: 4 }}>
                {AGENT_IDENTITY_FIELD_COPY.handoffEnabled.usageExplanation}
              </Typography>
              {handoffEnabled && (
                <TextField
                  size="small"
                  fullWidth
                  label="Handoff phone (E.164)"
                  placeholder="+918197991999"
                  value={handoffPhone}
                  onChange={(e) => setHandoffPhone(e.target.value)}
                  sx={{ mt: 1, pl: 4, maxWidth: 360 }}
                  helperText="Human agent number for Twilio callbacks and warm transfers (default provider: Twilio)."
                />
              )}
            </Box>

            {role && roleUxFields.length > 0 && (
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="subtitle1" sx={{ mb: 0.5 }}>
                    {ROLE_PANEL_COPY[role].title}
                  </Typography>
                  <UsageExplanation text={ROLE_PANEL_COPY[role].usageExplanation} />
                  <RoleOrIndustryUxFields fields={roleUxFields} values={roleUx} onChange={setRoleUx} />
                </CardContent>
              </Card>
            )}

            {industryUxFields.length > 0 && (
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="subtitle1" sx={{ mb: 0.5 }}>
                    Industry compliance
                  </Typography>
                  <UsageExplanation text="Industry-specific guardrails for this agent. These inform runtime behavior and disclosures — not internal prompt text." />
                  <RoleOrIndustryUxFields fields={industryUxFields} values={industryUx} onChange={setIndustryUx} />
                </CardContent>
              </Card>
            )}
          </Stack>
        )}

        {activeStep === 4 && (
          <Stack spacing={2} sx={{ maxWidth: 720 }}>
            <FormControl fullWidth>
              <InputLabel>Knowledge collection</InputLabel>
              <Select
                label="Knowledge collection"
                value={knowledgeCollectionId}
                onChange={(e) => setKnowledgeCollectionId(e.target.value)}
              >
                {collections.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.name} ({c.key}){c.isDefault ? ' — default' : ''}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label={AGENT_IDENTITY_FIELD_COPY.businessContext.label}
              multiline
              minRows={3}
              value={businessContext}
              onChange={(e) => setBusinessContext(e.target.value)}
              helperText={AGENT_IDENTITY_FIELD_COPY.businessContext.usageExplanation}
            />
            <Typography variant="subtitle1">Review</Typography>
            <UsageExplanation text="Confirm the settings below. This summary does not include internal prompts or system instructions." />
            <Typography variant="body2">Name: {name}</Typography>
            <Typography variant="body2">Agent ID: {agentId || '—'}</Typography>
            <Typography variant="body2">Role: {role}</Typography>
            <Typography variant="body2">Industry: {industry} / {category}</Typography>
            <Typography variant="body2">Channel: {channelType}</Typography>
            <Typography variant="body2">Brand: {brandName || '—'}</Typography>
            <Typography variant="body2">Values: {valueSettings.join(', ') || '—'}</Typography>
            <Box
              sx={{
                p: 2,
                bgcolor: 'action.hover',
                borderRadius: 1,
                border: 1,
                borderColor: 'divider',
              }}
            >
              <Typography variant="subtitle2" gutterBottom>
                Terms &amp; conditions
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-line' }}>
                {askableAgentWizard.agentTermsNotice}
              </Typography>
            </Box>
          </Stack>
        )}

        <Stack direction="row" spacing={1}>
          <Button disabled={activeStep === 0 || creating} onClick={() => setActiveStep((s) => s - 1)}>
            Back
          </Button>
          {activeStep < askableAgentWizard.steps.length - 1 ? (
            <Button variant="contained" disabled={!canNext()} onClick={() => setActiveStep((s) => s + 1)}>
              Next
            </Button>
          ) : (
            <Button variant="contained" disabled={!canNext() || creating} onClick={handleCreate}>
              {creating ? 'Creating…' : 'Create agent'}
            </Button>
          )}
        </Stack>
      </Stack>
    </>
  );
}
