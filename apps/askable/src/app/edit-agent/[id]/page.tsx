"use client";

import React from 'react';
import {
  Box,
  Container,
  TextField,
  Typography,
  Paper,
  Stack,
  Alert,
  CircularProgress,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Button,
  Divider,
  FormGroup,
  FormControlLabel,
  Checkbox,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import { useParams, useRouter } from 'next/navigation';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

const LANGUAGE_OPTIONS = [
  { value: 'en-IN', label: 'English (India)' },
  { value: 'en', label: 'English (US)' },
  { value: 'hi', label: 'Hindi' },
  { value: 'mr', label: 'Marathi' },
  { value: 'ta', label: 'Tamil' },
  { value: 'te', label: 'Telugu' },
  { value: 'bn', label: 'Bengali' },
  { value: 'kn', label: 'Kannada' },
  { value: 'ml', label: 'Malayalam' },
  { value: 'de', label: 'German' },
  { value: 'th', label: 'Thai' },
];

const AGENT_TYPES = [
  { value: 'qna', label: 'Q&A Agent' },
  { value: 'support', label: 'Support Agent' },
  { value: 'leads-qual', label: 'LeadsQual Agent' },
  { value: 'presales', label: 'PreSales Agent' },
];

const ROLE_OPTIONS = [
  { value: 'sales', label: 'Sales' },
  { value: 'customer_support', label: 'Customer Support' },
];

const INDUSTRY_OPTIONS = [
  { value: 'bfsi', label: 'BFSI' },
  { value: 'indian_real_estate', label: 'Indian Real Estate' },
  { value: 'e_commerce', label: 'E-commerce' },
  { value: 'travel_and_tourism', label: 'Travel & Tourism' },
];

const CATEGORY_OPTIONS: Record<string, { value: string; label: string }[]> = {
  bfsi: [
    { value: 'banking', label: 'Banking' },
    { value: 'financial_services', label: 'Financial Services' },
    { value: 'wealth_management', label: 'Wealth Management' },
    { value: 'insurance', label: 'Insurance' },
  ],
  indian_real_estate: [
    { value: 'residential', label: 'Residential' },
    { value: 'commercial_leasing', label: 'Commercial Leasing' },
    { value: 'property_management', label: 'Property Management' },
  ],
  e_commerce: [
    { value: 'fashion_and_apparel', label: 'Fashion & Apparel' },
    { value: 'high_value_electronics', label: 'High Value Electronics' },
    { value: 'd2c_and_speciality_goods', label: 'D2C & Speciality Goods' },
  ],
  travel_and_tourism: [
    { value: 'otas', label: 'OTAs' },
    { value: 'hospitality', label: 'Hospitality' },
    { value: 'airlines', label: 'Airlines' },
  ],
};

const VALUE_OPTIONS = [
  'south_indian', 'north_indian', 'chennaite', 'mumbaikar', 'keralite',
  'soft_spoken', 'compelling_narratives', 'aggressive', 'pushy',
  'high_professional_communication', 'casual_yet_result_oriented',
  'progress_oriented', 'proactivity', 'goal_oriented', 'bias_for_action', 'flexibility',
];

type WorkflowStep = { name: string; type: string; questions: string[]; guidelines: string };

export default function EditAgentPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const agentId = params?.id ?? '';

  const [name, setName] = React.useState('');
  const [tenantId, setTenantId] = React.useState('');
  const [userId, setUserId] = React.useState('');
  const [type, setType] = React.useState('qna');
  const [status, setStatus] = React.useState('draft');
  const [languageCode, setLanguageCode] = React.useState('en');
  const [knowledgeSourceIds, setKnowledgeSourceIds] = React.useState('');
  const [role, setRole] = React.useState('');
  const [industry, setIndustry] = React.useState('');
  const [category, setCategory] = React.useState('');
  const [valueSettings, setValueSettings] = React.useState<string[]>([]);
  const [complianceEnabled, setComplianceEnabled] = React.useState(false);
  const [systemPromptOverride, setSystemPromptOverride] = React.useState('');
  const [qualifyingQuestions, setQualifyingQuestions] = React.useState<string[]>(['']);
  const [minAnswers, setMinAnswers] = React.useState<number | ''>('');
  const [leadsQualGuidelines, setLeadsQualGuidelines] = React.useState('');
  const [summaryEmailRecipients, setSummaryEmailRecipients] = React.useState('');
  const [crmEnabled, setCrmEnabled] = React.useState(false);
  const [pushLeadUrl, setPushLeadUrl] = React.useState('');
  const [updateStatusUrl, setUpdateStatusUrl] = React.useState('');
  const [mqlStatusValue, setMqlStatusValue] = React.useState('MQL');
  const [presalesOutcomes, setPresalesOutcomes] = React.useState<('schedule_call' | 'transfer_to_agent')[]>(['transfer_to_agent']);
  const [presalesWorkflowSteps, setPresalesWorkflowSteps] = React.useState<WorkflowStep[]>([{ name: '', type: 'questions', questions: [''], guidelines: '' }]);
  const [configurationBlob, setConfigurationBlob] = React.useState('{}');

  const [loading, setLoading] = React.useState(false);
  const [fetching, setFetching] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);

  const isLeadsQual = type === 'leads-qual';
  const isPresales = type === 'presales';
  const hasPromptBuilder = role || industry || category || valueSettings.length > 0 || complianceEnabled;
  const categoryOptions = industry ? (CATEGORY_OPTIONS[industry] ?? []) : [];

  React.useEffect(() => {
    if (!agentId) return;

    const loadAgent = async () => {
      setFetching(true);
      setError(null);
      try {
        const res = await fetch(`/api/agents/${agentId}`);
        const data = await res.json();
        if (!res.ok) {
          setError(data?.error || `Failed to load agent (${res.status})`);
          return;
        }

        const agent = data?.data;
        const config = (agent?.configuration ?? {}) as Record<string, unknown>;
        const leadsQualConfig = (config?.leadsQualConfig ?? {}) as Record<string, unknown>;
        const leadsQualCrmConfig = (config?.leadsQualCrmConfig ?? {}) as Record<string, unknown>;
        const preSalesConfig = (config?.preSalesConfig ?? {}) as Record<string, unknown>;
        const preSalesWorkflows = Array.isArray(preSalesConfig?.workflows) ? (preSalesConfig.workflows as Record<string, unknown>[]) : [];
        const outcomes = Array.isArray(preSalesConfig?.outcomes)
          ? (preSalesConfig.outcomes.filter((o) => o === 'schedule_call' || o === 'transfer_to_agent') as ('schedule_call' | 'transfer_to_agent')[])
          : [];

        setName(agent?.name ?? '');
        setTenantId(agent?.tenantId ?? '');
        setUserId(agent?.userId ?? '');
        setType(agent?.type ?? 'qna');
        setStatus(agent?.status ?? 'draft');
        setLanguageCode(typeof config?.languageCode === 'string' ? config.languageCode : 'en');
        setKnowledgeSourceIds(Array.isArray(agent?.knowledgeSourceIds) ? agent.knowledgeSourceIds.join(', ') : '');
        setRole(typeof config?.role === 'string' ? config.role : '');
        setIndustry(typeof config?.industry === 'string' ? config.industry : '');
        setCategory(typeof config?.category === 'string' ? config.category : '');
        setValueSettings(Array.isArray(config?.valueSettings) ? config.valueSettings.filter((v): v is string => typeof v === 'string') : []);
        setComplianceEnabled(config?.complianceEnabled === true);
        setSystemPromptOverride(typeof config?.systemPromptOverride === 'string' ? config.systemPromptOverride : '');
        setQualifyingQuestions(
          Array.isArray(leadsQualConfig?.qualifyingQuestions) && leadsQualConfig.qualifyingQuestions.length > 0
            ? leadsQualConfig.qualifyingQuestions.filter((q): q is string => typeof q === 'string')
            : ['']
        );
        setMinAnswers(typeof leadsQualConfig?.minAnswers === 'number' ? leadsQualConfig.minAnswers : '');
        setLeadsQualGuidelines(typeof leadsQualConfig?.guidelines === 'string' ? leadsQualConfig.guidelines : '');
        setSummaryEmailRecipients(typeof config?.summaryEmailRecipients === 'string' ? config.summaryEmailRecipients : '');
        setCrmEnabled(leadsQualCrmConfig?.enabled === true);
        setPushLeadUrl(typeof leadsQualCrmConfig?.pushLeadUrl === 'string' ? leadsQualCrmConfig.pushLeadUrl : '');
        setUpdateStatusUrl(typeof leadsQualCrmConfig?.updateStatusUrl === 'string' ? leadsQualCrmConfig.updateStatusUrl : '');
        setMqlStatusValue(typeof leadsQualCrmConfig?.mqlStatusValue === 'string' ? leadsQualCrmConfig.mqlStatusValue : 'MQL');
        setPresalesOutcomes(outcomes.length ? outcomes : ['transfer_to_agent']);
        setPresalesWorkflowSteps(
          preSalesWorkflows.length
            ? preSalesWorkflows.map((step) => ({
                name: typeof step?.name === 'string' ? step.name : '',
                type: typeof step?.type === 'string' ? step.type : 'questions',
                questions: Array.isArray(step?.questions) ? step.questions.filter((q): q is string => typeof q === 'string') : [''],
                guidelines: typeof step?.guidelines === 'string' ? step.guidelines : '',
              }))
            : [{ name: '', type: 'questions', questions: [''], guidelines: '' }]
        );
        setConfigurationBlob(JSON.stringify(config ?? {}, null, 2));
      } catch (err: any) {
        setError(err?.message || 'Failed to load agent');
      } finally {
        setFetching(false);
      }
    };

    void loadAgent();
  }, [agentId]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError('Agent name is required');
      return;
    }
    if (!tenantId.trim()) {
      setError('Tenant ID is required');
      return;
    }
    if (!userId.trim()) {
      setError('User ID is required');
      return;
    }
    if (hasPromptBuilder === false) {
      setError('Select at least one prompt builder option (role, industry, category, or values).');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const knowledgeSourceIdsArray = knowledgeSourceIds
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      // Keep form fields as defaults, but let developer-edited JSON blob override.
      const formConfiguration: Record<string, unknown> = {
        languageCode: languageCode || undefined,
        role: role || undefined,
        industry: industry || undefined,
        category: category || undefined,
        valueSettings: valueSettings.length ? valueSettings : undefined,
        complianceEnabled: complianceEnabled || undefined,
        systemPromptOverride: systemPromptOverride.trim() || undefined,
      };

      if (isLeadsQual) {
        formConfiguration.summaryEmailRecipients = summaryEmailRecipients.trim() || undefined;
        formConfiguration.leadsQualConfig = {
          qualifyingQuestions: qualifyingQuestions.filter((q) => q.trim()),
          minAnswers: minAnswers === '' ? undefined : Number(minAnswers),
          guidelines: leadsQualGuidelines.trim() || undefined,
        };
        formConfiguration.leadsQualCrmConfig = crmEnabled
          ? {
              enabled: true,
              pushLeadUrl: pushLeadUrl.trim() || undefined,
              updateStatusUrl: updateStatusUrl.trim() || undefined,
              mqlStatusValue: mqlStatusValue.trim() || undefined,
            }
          : undefined;
      }

      if (isPresales) {
        if (presalesOutcomes.length === 0) {
          setError('PreSales agents require at least one outcome: Schedule call and/or Transfer to agent');
          setLoading(false);
          return;
        }
        formConfiguration.summaryEmailRecipients = summaryEmailRecipients.trim() || undefined;
        formConfiguration.preSalesConfig = {
          outcomes: presalesOutcomes,
          workflows: presalesWorkflowSteps
            .filter((s) => s.name.trim() || s.questions.some((q) => q.trim()) || s.guidelines.trim())
            .map((s) => ({
              name: s.name.trim() || undefined,
              type: s.type === 'questions' || s.type === 'nurture' || s.type === 'objection_handling' ? s.type : undefined,
              questions: s.questions.filter((q) => q.trim()),
              guidelines: s.guidelines.trim() || undefined,
            })),
        };
      }

      let blobConfiguration: Record<string, unknown>;
      try {
        const parsed = JSON.parse(configurationBlob);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          setError('Configuration blob must be a valid JSON object.');
          setLoading(false);
          return;
        }
        blobConfiguration = parsed as Record<string, unknown>;
      } catch {
        setError('Configuration blob is not valid JSON.');
        setLoading(false);
        return;
      }

      const configuration: Record<string, unknown> = {
        ...formConfiguration,
        ...blobConfiguration,
      };

      const res = await fetch(`/api/agents/${agentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          tenantId: tenantId.trim(),
          userId: userId.trim(),
          type,
          status,
          configuration,
          knowledgeSourceIds: knowledgeSourceIdsArray,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || `Error: ${res.status}`);
      } else {
        setSuccess(true);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to update agent');
    } finally {
      setLoading(false);
    }
  };

  const addQuestion = () => setQualifyingQuestions((q) => [...q, '']);
  const updateQuestion = (index: number, value: string) => {
    setQualifyingQuestions((q) => {
      const next = [...q];
      next[index] = value;
      return next;
    });
  };
  const removeQuestion = (index: number) => {
    setQualifyingQuestions((q) => q.filter((_, i) => i !== index));
  };

  const toggleValue = (v: string) => {
    setValueSettings((prev) =>
      prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]
    );
  };

  if (fetching) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Paper elevation={3} sx={{ p: 4, borderRadius: 3 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <CircularProgress size={20} />
            <Typography>Loading agent…</Typography>
          </Stack>
        </Paper>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Paper elevation={3} sx={{ p: 4, borderRadius: 3 }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4" gutterBottom>
              Edit Agent
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Update agent config and database metadata for this developer tool page.
            </Typography>
          </Box>

          <TextField label="Agent ID" fullWidth value={agentId} disabled />
          <TextField label="Agent Name" fullWidth required value={name} onChange={(e) => setName(e.target.value)} disabled={loading} />
          <TextField label="Tenant ID" fullWidth required value={tenantId} onChange={(e) => setTenantId(e.target.value)} disabled={loading} />
          <TextField label="User ID" fullWidth required value={userId} onChange={(e) => setUserId(e.target.value)} disabled={loading} />

          <FormControl fullWidth>
            <InputLabel>Agent Type</InputLabel>
            <Select value={type} label="Agent Type" onChange={(e) => setType(e.target.value)} disabled={loading}>
              {AGENT_TYPES.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel>Status</InputLabel>
            <Select value={status} label="Status" onChange={(e) => setStatus(e.target.value)} disabled={loading}>
              <MenuItem value="draft">Draft</MenuItem>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="inactive">Inactive</MenuItem>
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel>Language</InputLabel>
            <Select value={languageCode} label="Language" onChange={(e) => setLanguageCode(e.target.value)} disabled={loading}>
              {LANGUAGE_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField label="Knowledge Source IDs (optional)" fullWidth value={knowledgeSourceIds} onChange={(e) => setKnowledgeSourceIds(e.target.value)} placeholder="id1, id2" disabled={loading} />

          <Divider sx={{ my: 2 }} />
          <Typography variant="h6">Prompt builder</Typography>

          <FormControl fullWidth>
            <InputLabel>Role</InputLabel>
            <Select value={role} label="Role" onChange={(e) => setRole(e.target.value)} disabled={loading}>
              <MenuItem value="">—</MenuItem>
              {ROLE_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel>Industry</InputLabel>
            <Select value={industry} label="Industry" onChange={(e) => { setIndustry(e.target.value); setCategory(''); }} disabled={loading}>
              <MenuItem value="">—</MenuItem>
              {INDUSTRY_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </Select>
          </FormControl>

          {categoryOptions.length > 0 && (
            <FormControl fullWidth>
              <InputLabel>Category</InputLabel>
              <Select value={category} label="Category" onChange={(e) => setCategory(e.target.value)} disabled={loading}>
                <MenuItem value="">—</MenuItem>
                {categoryOptions.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          <Box>
            <Typography variant="subtitle2" gutterBottom>Values (optional)</Typography>
            <Stack direction="row" flexWrap="wrap" gap={0.5}>
              {VALUE_OPTIONS.map((v) => (
                <Chip key={v} label={v} onClick={() => toggleValue(v)} color={valueSettings.includes(v) ? 'primary' : 'default'} variant={valueSettings.includes(v) ? 'filled' : 'outlined'} size="small" />
              ))}
            </Stack>
          </Box>

          <FormGroup>
            <FormControlLabel control={<Checkbox checked={complianceEnabled} onChange={(e) => setComplianceEnabled(e.target.checked)} disabled={loading} />} label="Include compliance section" />
          </FormGroup>

          <TextField
            label="System prompt override (optional)"
            fullWidth
            multiline
            minRows={6}
            value={systemPromptOverride}
            onChange={(e) => setSystemPromptOverride(e.target.value)}
            placeholder="Appended after built prompt"
            disabled={loading}
          />

          <Accordion disableGutters elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography variant="subtitle2">Configuration Blob (JSON)</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <TextField
                fullWidth
                multiline
                minRows={4}
                maxRows={12}
                value={configurationBlob}
                onChange={(e) => setConfigurationBlob(e.target.value)}
                helperText="Editable JSON. This is pretty-printed from DB and applied during update."
                disabled={loading}
              />
            </AccordionDetails>
          </Accordion>

          {isLeadsQual && (
            <>
              <Divider sx={{ my: 2 }} />
              <Typography variant="h6">LeadsQual</Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>Qualifying questions and workflow (lead → MQL).</Typography>

              {qualifyingQuestions.map((q, i) => (
                <Stack key={i} direction="row" spacing={1} alignItems="center">
                  <TextField fullWidth size="small" value={q} onChange={(e) => updateQuestion(i, e.target.value)} placeholder="e.g. What is your budget range?" disabled={loading} />
                  <Button size="small" onClick={() => removeQuestion(i)} disabled={loading || qualifyingQuestions.length <= 1}>Remove</Button>
                </Stack>
              ))}
              <Button size="small" onClick={addQuestion} disabled={loading}>Add question</Button>

              <TextField type="number" label="Min answers before MQL (optional)" fullWidth value={minAnswers} onChange={(e) => setMinAnswers(e.target.value === '' ? '' : parseInt(e.target.value, 10))} inputProps={{ min: 0 }} disabled={loading} />
              <TextField label="Guidelines for when to mark MQL (optional)" fullWidth multiline rows={2} value={leadsQualGuidelines} onChange={(e) => setLeadsQualGuidelines(e.target.value)} disabled={loading} />
              <TextField label="Summary email recipients (comma-separated)" fullWidth value={summaryEmailRecipients} onChange={(e) => setSummaryEmailRecipients(e.target.value)} placeholder="admin@example.com" disabled={loading} />

              <FormGroup>
                <FormControlLabel control={<Checkbox checked={crmEnabled} onChange={(e) => setCrmEnabled(e.target.checked)} disabled={loading} />} label="Enable CRM push (optional)" />
              </FormGroup>
              {crmEnabled && (
                <Stack spacing={2}>
                  <TextField label="Push lead URL (webhook)" fullWidth value={pushLeadUrl} onChange={(e) => setPushLeadUrl(e.target.value)} disabled={loading} />
                  <TextField label="Update status URL" fullWidth value={updateStatusUrl} onChange={(e) => setUpdateStatusUrl(e.target.value)} disabled={loading} />
                  <TextField label="MQL status value" fullWidth value={mqlStatusValue} onChange={(e) => setMqlStatusValue(e.target.value)} disabled={loading} />
                </Stack>
              )}
            </>
          )}

          {isPresales && (
            <>
              <Divider sx={{ my: 2 }} />
              <Typography variant="h6">PreSales</Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>Outbound pre-sales for SQLs: workflows and outcomes (schedule call and/or transfer to agent).</Typography>

              <Box>
                <Typography variant="subtitle2" gutterBottom>Outcomes (at least one)</Typography>
                <Stack direction="row" flexWrap="wrap" gap={1}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={presalesOutcomes.includes('schedule_call')}
                        onChange={(e) =>
                          setPresalesOutcomes((o) =>
                            e.target.checked ? [...o, 'schedule_call'] : o.filter((x) => x !== 'schedule_call')
                          )
                        }
                        disabled={loading}
                      />
                    }
                    label="Schedule call for real agent"
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={presalesOutcomes.includes('transfer_to_agent')}
                        onChange={(e) =>
                          setPresalesOutcomes((o) =>
                            e.target.checked ? [...o, 'transfer_to_agent'] : o.filter((x) => x !== 'transfer_to_agent')
                          )
                        }
                        disabled={loading}
                      />
                    }
                    label="Transfer to real agent (warm handoff)"
                  />
                </Stack>
              </Box>

              <Typography variant="subtitle2" sx={{ mt: 2 }}>Pre-sales workflow steps (optional)</Typography>
              {presalesWorkflowSteps.map((step, idx) => (
                <Paper key={idx} variant="outlined" sx={{ p: 2, mb: 2 }}>
                  <Stack spacing={2}>
                    <TextField size="small" label="Step name" value={step.name} onChange={(e) => setPresalesWorkflowSteps((s) => { const n = [...s]; n[idx] = { ...n[idx], name: e.target.value }; return n; })} disabled={loading} />
                    <FormControl size="small" fullWidth>
                      <InputLabel>Type</InputLabel>
                      <Select value={step.type} label="Type" onChange={(e) => setPresalesWorkflowSteps((s) => { const n = [...s]; n[idx] = { ...n[idx], type: e.target.value }; return n; })} disabled={loading}>
                        <MenuItem value="questions">Questions</MenuItem>
                        <MenuItem value="nurture">Nurture</MenuItem>
                        <MenuItem value="objection_handling">Objection handling</MenuItem>
                      </Select>
                    </FormControl>
                    <TextField size="small" label="Guidelines (optional)" fullWidth multiline value={step.guidelines} onChange={(e) => setPresalesWorkflowSteps((s) => { const n = [...s]; n[idx] = { ...n[idx], guidelines: e.target.value }; return n; })} disabled={loading} />
                    <Button size="small" onClick={() => setPresalesWorkflowSteps((s) => s.filter((_, i) => i !== idx))} disabled={loading || presalesWorkflowSteps.length <= 1}>Remove step</Button>
                  </Stack>
                </Paper>
              ))}
              <Button size="small" onClick={() => setPresalesWorkflowSteps((s) => [...s, { name: '', type: 'questions', questions: [''], guidelines: '' }])} disabled={loading}>Add workflow step</Button>

              <TextField label="Summary email recipients (optional)" fullWidth value={summaryEmailRecipients} onChange={(e) => setSummaryEmailRecipients(e.target.value)} placeholder="admin@example.com" sx={{ mt: 2 }} disabled={loading} />
            </>
          )}

          <Button variant="contained" color="primary" onClick={handleSubmit} disabled={loading || !name.trim() || !tenantId.trim() || !userId.trim() || !hasPromptBuilder} fullWidth sx={{ py: 1.5 }}>
            {loading ? <><CircularProgress size={20} sx={{ mr: 1 }} /> Updating…</> : 'Update Agent'}
          </Button>

          <Stack direction="row" spacing={1}>
            <Button variant="outlined" onClick={() => router.push('/create-agent')} disabled={loading}>Create new agent</Button>
            <Button variant="outlined" onClick={() => router.push(`/agents/${agentId}`)} disabled={loading}>Open agent page</Button>
          </Stack>

          {error && <Alert severity="error">{error}</Alert>}
          {success && <Alert severity="success">Agent updated successfully.</Alert>}
        </Stack>
      </Paper>
    </Container>
  );
}
