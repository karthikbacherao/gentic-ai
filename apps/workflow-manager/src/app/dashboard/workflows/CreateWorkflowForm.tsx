'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import { createWorkflowDefinition } from './actions';

function slugify(raw: string): string {
  const s = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 127);
  if (!s) return 'workflow';
  if (!/^[a-z0-9]/.test(s)) return `w-${s}`;
  return s;
}

export default function CreateWorkflowForm() {
  const router = useRouter();
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit() {
    setError(null);
    const id = slugify(label);
    start(async () => {
      const r = await createWorkflowDefinition(id);
      if ('error' in r) {
        setError(r.error);
        return;
      }
      const q = r.wmFlash ? `?wmFlash=${encodeURIComponent(r.wmFlash)}` : '';
      router.push(`/dashboard/editor/${r.id}${q}`);
    });
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, maxWidth: 480 }}>
      <Typography variant="subtitle1">New definition</Typography>
      <TextField
        size="small"
        label="Name (slugified to id)"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="e.g. Memory post-process v2"
      />
      <Typography variant="caption" color="text.secondary">
        Slug preview: <code>{slugify(label || 'workflow')}</code>
      </Typography>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Box>
        <Button variant="contained" size="small" disabled={pending} onClick={submit}>
          Create &amp; open editor
        </Button>
      </Box>
    </Box>
  );
}
