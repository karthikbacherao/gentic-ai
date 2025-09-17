"use client";

import * as React from 'react';
import { Button, Stack, Box, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Skeleton } from '@mui/material';
import { PageHeader, OnboardingStepCard } from '@repo/ui/dashboard';
import { useAuth } from '@/contexts/AuthContext';

async function getWebsiteCount(authHeaders: Record<string, string> = {}): Promise<number> {
  const res = await fetch('/api/db/ops?table=askb-websites&operation=list&take=1', { 
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders
    }
  });
  const json = await res.json();
  return json?.metadata?.totalCount || 0;
}

async function getKnowledgeSourceCount(authHeaders: Record<string, string> = {}): Promise<number> {
  const res = await fetch('/api/db/ops?table=askb-knowledge-sources&operation=list&take=1', { 
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders
    }
  });
  const json = await res.json();
  return json?.metadata?.totalCount || 0;
}

async function getAgentCount(authHeaders: Record<string, string> = {}): Promise<number> {
  const res = await fetch('/api/db/ops?table=askb-agents&operation=list&take=1', { 
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders
    }
  });
  const json = await res.json();
  return json?.metadata?.totalCount || 0;
}

export default function AskableHomePage() {
  const { getAuthHeaders } = useAuth();
  const [hasWebsite, setHasWebsite] = React.useState(false);
  const [hasKnowledgeSources, setHasKnowledgeSources] = React.useState(false);
  const [hasAgent, setHasAgent] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [open, setOpen] = React.useState(false);
  const [websiteUrl, setWebsiteUrl] = React.useState('');

  const refresh = React.useCallback(async () => {
    setLoading(true);
    try {
      const authHeaders = getAuthHeaders();
      // Only make API calls if we have auth headers
      if (Object.keys(authHeaders).length === 0) {
        setLoading(false);
        return;
      }
      
      const [websiteCount, knowledgeCount, agentCount] = await Promise.all([
        getWebsiteCount(authHeaders),
        getKnowledgeSourceCount(authHeaders),
        getAgentCount(authHeaders)
      ]);
      setHasWebsite(websiteCount > 0);
      setHasKnowledgeSources(knowledgeCount > 0);
      setHasAgent(agentCount > 0);
    } catch (error) {
      console.error('Error refreshing data:', error);
      // Set defaults on error
      setHasWebsite(false);
      setHasKnowledgeSources(false);
      setHasAgent(false);
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  const steps = [
    { 
      step: '1', 
      title: 'Add a Website', 
      description: 'Enter the primary website URL you want the agent to learn from.', 
      disabled: false,
      completed: hasWebsite
    },
    { 
      step: '2', 
      title: 'Connect Knowledge Sources', 
      description: 'Upload additional files like FAQs, product manuals, or other URLs.', 
      disabled: !hasWebsite,
      completed: hasKnowledgeSources
    },
    { 
      step: '3', 
      title: 'Create Your Agent', 
      description: 'Choose a template and launch your agent on your website.', 
      disabled: !hasWebsite,
      completed: hasAgent
    },
  ];

  if (loading) {
    return (
      <>
        <PageHeader title="Let's Get You Started" subtitle="Follow these simple steps to launch your AI agent." />
        <Stack direction="row" spacing={3} useFlexGap flexWrap="wrap">
          {[1, 2, 3].map((i) => (
            <Box key={i} sx={{ width: { xs: '100%', md: 'calc((100% - 48px) / 3)' } }}>
              <Skeleton variant="rectangular" height={200} />
            </Box>
          ))}
        </Stack>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Let's Get You Started" subtitle="Follow these simple steps to launch your AI agent." />
      <Stack direction="row" spacing={3} useFlexGap flexWrap="wrap">
        {steps.map((s) => (
          <Box key={s.step} sx={{ width: { xs: '100%', md: 'calc((100% - 48px) / 3)' } }}>
            <OnboardingStepCard
              stepNumber={s.step}
              title={s.title}
              description={s.description}
              disabled={s.disabled}
              completed={s.completed}
              ctaComponent={
                s.completed ? (
                  <Button variant="outlined" color="success" disabled>
                    ✓ Completed
                  </Button>
                ) : s.step === '1' ? (
                  <Button variant="contained" onClick={() => setOpen(true)}>
                    {s.title}
                  </Button>
                ) : (
                  <Button variant="contained" disabled={s.disabled} href={s.step === '2' ? '/askable/knowledge' : '/askable/agent/create'}>
                    {s.title}
                  </Button>
                )
              }
            />
          </Box>
        ))}
      </Stack>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Add Website</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Website URL"
            placeholder="https://example.com"
            fullWidth
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={async () => {
              if (!websiteUrl) return;
              await fetch('/api/db/ops', {
                method: 'POST',
                headers: { 
                  'Content-Type': 'application/json',
                  ...getAuthHeaders()
                },
                body: JSON.stringify({
                  operation: 'create',
                  table: 'askb-websites',
                  data: { url: websiteUrl, status: 'active' },
                }),
              });
              setWebsiteUrl('');
              setOpen(false);
              refresh();
            }}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}


