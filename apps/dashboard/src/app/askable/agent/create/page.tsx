"use client";

import * as React from 'react';
import { Box, Button, Step, StepLabel, Stepper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography, Chip, Skeleton } from '@mui/material';
import { PageHeader } from '@repo/ui/dashboard';
import { useAuth } from '@/contexts/AuthContext';

const steps = ['Name & Website', 'Select Knowledge Sources', 'Choose Template', 'Review & Create'];

export default function CreateAgentPage() {
  const { getAuthHeaders } = useAuth();
  const [activeStep, setActiveStep] = React.useState(0);
  const [name, setName] = React.useState('My Website Agent');
  const [website, setWebsite] = React.useState('https://example.com');
  const [selectedSources, setSelectedSources] = React.useState<string[]>([]);
  const [template, setTemplate] = React.useState<'qna' | 'support'>('qna');
  const [availableSources, setAvailableSources] = React.useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const authHeaders = getAuthHeaders();
    // Only make API calls if we have auth headers
    if (Object.keys(authHeaders).length === 0) {
      setLoading(false);
      return;
    }
    
    fetch('/api/db/ops?table=askb-knowledge-sources&operation=list&take=50', { 
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders
      }
    })
      .then((r) => r.json())
      .then((j) => {
        if (j?.success && Array.isArray(j.data)) {
          setAvailableSources(j.data.map((d: any) => ({ id: d.id, name: d.name })));
        }
        setLoading(false);
      })
      .catch((error) => {
        console.error('Error loading knowledge sources:', error);
        setLoading(false);
      });
  }, [getAuthHeaders]);

  const [creating, setCreating] = React.useState(false);
  const [created, setCreated] = React.useState(false);

  const canNext = () => {
    if (activeStep === 0) return Boolean(name && website);
    if (activeStep === 1) return selectedSources.length > 0;
    if (activeStep === 2) return Boolean(template);
    return true;
  };

  return (
    <>
      <PageHeader title="Create Agent" subtitle="A quick wizard to launch your agent." />
      <Stack spacing={3}>
        <Stepper activeStep={activeStep} alternativeLabel>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        {activeStep === 0 && (
          <Stack spacing={2}>
            <TextField label="Agent name" value={name} onChange={(e) => setName(e.target.value)} sx={{ maxWidth: 480 }} />
            <TextField label="Primary website URL" value={website} onChange={(e) => setWebsite(e.target.value)} sx={{ maxWidth: 480 }} />
          </Stack>
        )}

        {activeStep === 1 && (
          <Stack spacing={1}>
            <Typography variant="body2" color="text.secondary">Pick sources already connected.</Typography>
            {loading ? (
              <Stack spacing={1}>
                <Skeleton variant="rounded" width={300} height={32} />
                <Skeleton variant="rounded" width={360} height={32} />
                <Skeleton variant="rounded" width={280} height={32} />
              </Stack>
            ) : (
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              {availableSources.map((s) => {
                const selected = selectedSources.includes(s.id);
                return (
                  <Chip
                    key={s.id}
                    label={s.name}
                    color={selected ? 'primary' : 'default'}
                    variant={selected ? 'filled' : 'outlined'}
                    onClick={() =>
                      setSelectedSources((prev) => (prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id]))
                    }
                  />
                );
              })}
            </Stack>)}
          </Stack>
        )}

        {activeStep === 2 && (
          <Stack spacing={1}>
            <Typography variant="body2" color="text.secondary">Choose a template.</Typography>
            <ToggleButtonGroup
              exclusive
              value={template}
              onChange={(_, v) => v && setTemplate(v)}
              sx={{ maxWidth: 480 }}
            >
              <ToggleButton value="qna">QnA Agent</ToggleButton>
              <ToggleButton value="support">Customer Service Agent</ToggleButton>
            </ToggleButtonGroup>
          </Stack>
        )}

        {activeStep === 3 && (
          <Box>
            <Typography variant="subtitle1" sx={{ mb: 1 }}>Review</Typography>
            <Typography variant="body2">Name: {name}</Typography>
            <Typography variant="body2">Website: {website}</Typography>
            <Typography variant="body2">Sources: {selectedSources.join(', ') || 'None'}</Typography>
            <Typography variant="body2">Template: {template === 'qna' ? 'QnA Agent' : 'Customer Service Agent'}</Typography>
          </Box>
        )}

        <Stack direction="row" spacing={1}>
          <Button disabled={activeStep === 0} onClick={() => setActiveStep((s) => Math.max(0, s - 1))}>Back</Button>
          {activeStep < steps.length - 1 ? (
            <Button variant="contained" onClick={() => setActiveStep((s) => s + 1)} disabled={!canNext()}>Next</Button>
          ) : (
            <Button
              variant="contained"
              color="success"
              onClick={async () => {
                try {
                  setCreating(true);
                  setCreated(false);
                  const response = await fetch('/api/db/ops', {
                    method: 'POST',
                    headers: { 
                      'Content-Type': 'application/json',
                      ...getAuthHeaders()
                    },
                    body: JSON.stringify({
                      operation: 'create',
                      table: 'askb-agents',
                      data: {
                        name,
                        type: template === 'qna' ? 'qna' : 'support',
                        status: 'active',
                        knowledgeSourceIds: selectedSources,
                        configuration: { website },
                      },
                    }),
                  });
                  if (response.ok) {
                    setCreated(true);
                  }
                } finally {
                  setCreating(false);
                }
              }}
              disabled={creating}
              color={created ? 'success' : 'success'}
            >
              {creating ? 'Creating…' : created ? 'Done!' : 'Create'}
            </Button>
          )}
        </Stack>
      </Stack>
    </>
  );
}


