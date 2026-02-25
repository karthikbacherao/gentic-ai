"use client";

import * as React from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';

const WORKFLOW_CONFIG_OPTIONS = [
  { key: 'leadsGeneration', label: 'Leads Generation config' },
  { key: 'peopleGeneration', label: 'People Generation config' },
] as const;

type WorkflowConfigKey = (typeof WORKFLOW_CONFIG_OPTIONS)[number]['key'];

export default function DebugPromptPage() {
  const [workflowConfigKey, setWorkflowConfigKey] =
    React.useState<WorkflowConfigKey>('leadsGeneration');
  const [prompt, setPrompt] = React.useState<string>('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<any | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const res = await fetch(
        '/api/internal/company-dashboard/debug/prompt',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ workflowConfigKey, prompt }),
        }
      );

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(
          data.error || data.details || 'Failed to run debug prompt'
        );
      }

      const data = await res.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Typography variant="h4" gutterBottom>
        Workflow AI Debug Prompt
      </Typography>
      <Typography variant="body1" color="text.secondary">
        Internal debug tool: choose one of the workflow AI configs, provide a
        prompt, and see the raw model response and config that was used.
      </Typography>

      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}
      >
        <FormControl fullWidth>
          <InputLabel id="workflow-config-label">Workflow config</InputLabel>
          <Select
            labelId="workflow-config-label"
            label="Workflow config"
            value={workflowConfigKey}
            onChange={(e) =>
              setWorkflowConfigKey(e.target.value as WorkflowConfigKey)
            }
          >
            {WORKFLOW_CONFIG_OPTIONS.map((opt) => (
              <MenuItem key={opt.key} value={opt.key}>
                {opt.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <TextField
          label="Prompt"
          multiline
          minRows={4}
          fullWidth
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
        />

        <Button
          type="submit"
          variant="contained"
          disabled={loading || !prompt.trim()}
        >
          {loading ? 'Running…' : 'Run debug prompt'}
        </Button>
      </Box>

      {error && (
        <Typography variant="body2" color="error">
          {error}
        </Typography>
      )}

      {result && (
        <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Box>
            <Typography variant="subtitle1" gutterBottom>
              Used config
            </Typography>
            <Box
              component="pre"
              sx={{
                p: 2,
                borderRadius: 1,
                border: '1px solid',
                borderColor: 'divider',
                fontSize: 12,
                maxHeight: 240,
                overflow: 'auto',
                bgcolor: 'background.paper',
              }}
            >
              {JSON.stringify(
                {
                  workflowConfigKey: result.workflowConfigKey,
                  modelId: result.modelId,
                  generationConfig: result.generationConfig,
                },
                null,
                2
              )}
            </Box>
          </Box>

          <Box>
            <Typography variant="subtitle1" gutterBottom>
              Model output (text)
            </Typography>
            <Box
              component="pre"
              sx={{
                p: 2,
                borderRadius: 1,
                border: '1px solid',
                borderColor: 'divider',
                fontSize: 12,
                maxHeight: 240,
                overflow: 'auto',
                bgcolor: 'background.paper',
              }}
            >
              {result.outputText || ''}
            </Box>
          </Box>

          <Box>
            <Typography variant="subtitle1" gutterBottom>
              Raw response (JSON)
            </Typography>
            <Box
              component="pre"
              sx={{
                p: 2,
                borderRadius: 1,
                border: '1px solid',
                borderColor: 'divider',
                fontSize: 12,
                maxHeight: 320,
                overflow: 'auto',
                bgcolor: 'background.paper',
              }}
            >
              {JSON.stringify(result.raw, null, 2)}
            </Box>
          </Box>
        </Box>
      )}
    </Box>
  );
}

