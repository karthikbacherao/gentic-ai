"use client";

import React from 'react';
import {
  Box,
  Container,
  TextField,
  Button,
  Typography,
  Paper,
  Stack,
  Alert,
  CircularProgress,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
} from '@mui/material';

const LANGUAGE_OPTIONS = [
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
];

export default function CreateAgentPage() {
  const [id, setId] = React.useState<string>('');
  const [name, setName] = React.useState<string>('');
  const [tenantId, setTenantId] = React.useState<string>('');
  const [userId, setUserId] = React.useState<string>('');
  const [type, setType] = React.useState<string>('qna');
  const [systemPrompt, setSystemPrompt] = React.useState<string>('');
  const [languageCode, setLanguageCode] = React.useState<string>('en');
  const [status, setStatus] = React.useState<string>('draft');
  const [knowledgeSourceIds, setKnowledgeSourceIds] = React.useState<string>('');
  const [loading, setLoading] = React.useState<boolean>(false);
  const [response, setResponse] = React.useState<any>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<boolean>(false);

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

    if (!systemPrompt.trim()) {
      setError('System prompt is required');
      return;
    }

    setLoading(true);
    setError(null);
    setResponse(null);
    setSuccess(false);

    try {
      // Parse knowledgeSourceIds as comma-separated array
      const knowledgeSourceIdsArray = knowledgeSourceIds
        .split(',')
        .map((id) => id.trim())
        .filter((id) => id.length > 0);

      const res = await fetch('/api/create-agent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...(id.trim() && { id: id.trim() }),
          name: name.trim(),
          tenantId: tenantId.trim(),
          userId: userId.trim(),
          type: type,
          status: status,
          configuration: {
            systemPrompt: systemPrompt.trim(),
            languageCode: languageCode || undefined,
          },
          knowledgeSourceIds: knowledgeSourceIdsArray,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || `Error: ${res.status} ${res.statusText}`);
        setResponse(data);
        setSuccess(false);
      } else {
        setResponse(data);
        setError(null);
        setSuccess(true);
        // Clear form on success
        setId('');
        setName('');
        setTenantId('');
        setUserId('');
        setSystemPrompt('');
        setLanguageCode('en');
        setKnowledgeSourceIds('');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to create agent');
      setResponse(null);
      setSuccess(false);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Paper elevation={3} sx={{ p: 4, borderRadius: 3 }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4" gutterBottom>
              Create Agent (Test Page)
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Create a new agent for phone call agents. This is a test page for creating agents with multilingual support.
              <br />
              <br />
              <strong>Note:</strong> This endpoint only allows creating new agents. Updates and modifications to existing agents are not supported.
            </Typography>
          </Box>

          <TextField
            label="Agent ID (Optional)"
            fullWidth
            value={id}
            onChange={(e) => setId(e.target.value)}
            placeholder="e.g. customer-support-hindi"
            helperText="Human-readable ID for the agent (optional). If not provided, a unique ID will be auto-generated. Use lowercase letters, numbers, hyphens, and underscores only."
            disabled={loading}
            onKeyPress={handleKeyPress}
          />

          <TextField
            label="Agent Name"
            fullWidth
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Customer Support Agent"
            helperText="A descriptive name for the agent"
            disabled={loading}
            onKeyPress={handleKeyPress}
          />

          <TextField
            label="Tenant ID"
            fullWidth
            required
            value={tenantId}
            onChange={(e) => setTenantId(e.target.value)}
            placeholder="e.g. test-tenant-001"
            helperText="The tenant ID for multi-tenancy support"
            disabled={loading}
            onKeyPress={handleKeyPress}
          />

          <TextField
            label="User ID"
            fullWidth
            required
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            placeholder="e.g. user-001"
            helperText="The user ID who owns this agent"
            disabled={loading}
            onKeyPress={handleKeyPress}
          />

          <FormControl fullWidth>
            <InputLabel>Agent Type</InputLabel>
            <Select
              value={type}
              label="Agent Type"
              onChange={(e) => setType(e.target.value)}
              disabled={loading}
            >
              {AGENT_TYPES.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            label="System Prompt"
            fullWidth
            required
            multiline
            rows={6}
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            placeholder="Enter the system prompt for the agent..."
            helperText="The system prompt that defines the agent's behavior and personality"
            disabled={loading}
            onKeyPress={handleKeyPress}
          />

          <FormControl fullWidth>
            <InputLabel>Language Code</InputLabel>
            <Select
              value={languageCode}
              label="Language Code"
              onChange={(e) => setLanguageCode(e.target.value)}
              disabled={loading}
            >
              {LANGUAGE_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel>Status</InputLabel>
            <Select
              value={status}
              label="Status"
              onChange={(e) => setStatus(e.target.value)}
              disabled={loading}
            >
              <MenuItem value="draft">Draft</MenuItem>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="inactive">Inactive</MenuItem>
            </Select>
          </FormControl>

          <TextField
            label="Knowledge Source IDs (Optional)"
            fullWidth
            value={knowledgeSourceIds}
            onChange={(e) => setKnowledgeSourceIds(e.target.value)}
            placeholder="e.g. source-1, source-2, source-3"
            helperText="Comma-separated list of knowledge source IDs"
            disabled={loading}
            onKeyPress={handleKeyPress}
          />

          <Button
            variant="contained"
            color="primary"
            onClick={handleSubmit}
            disabled={
              loading ||
              !name.trim() ||
              !tenantId.trim() ||
              !userId.trim() ||
              !systemPrompt.trim()
            }
            fullWidth
            sx={{ py: 1.5 }}
          >
            {loading ? (
              <>
                <CircularProgress size={20} sx={{ mr: 1 }} />
                Creating Agent...
              </>
            ) : (
              'Create Agent'
            )}
          </Button>

          {error && (
            <Alert severity="error">
              <Typography variant="body2" fontWeight="bold">
                Error
              </Typography>
              <Typography variant="body2">{error}</Typography>
              {response && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="caption" component="pre" sx={{ whiteSpace: 'pre-wrap' }}>
                    {JSON.stringify(response, null, 2)}
                  </Typography>
                </Box>
              )}
            </Alert>
          )}

          {success && response && (
            <Alert severity="success">
              <Typography variant="body2" fontWeight="bold">
                Agent Created Successfully
              </Typography>
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" gutterBottom>
                  <strong>Agent ID:</strong> {response.data?.id || 'N/A'}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Name:</strong> {response.data?.name || 'N/A'}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Type:</strong> {response.data?.type || 'N/A'}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Status:</strong> {response.data?.status || 'N/A'}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Language Code:</strong>{' '}
                  {response.data?.configuration?.languageCode || 'en'}
                </Typography>
                <Typography variant="body2" sx={{ mt: 1 }}>
                  The agent has been created and can now be used for phone call agents.
                </Typography>
              </Box>
            </Alert>
          )}

          <Box sx={{ mt: 2 }}>
            <Typography variant="caption" color="text.secondary">
              <strong>How it works:</strong>
              <br />
              • The agent configuration includes a systemPrompt and optional languageCode field.
              <br />
              • When a phone call is made, the system will use the languageCode from the agent
              configuration to build the multilingual system prompt.
              <br />
              • The languageCode can be overridden by custom parameters in Exotel calls, but the agent
              configuration provides the default language.
              <br />
              • Supported languages: English, Hindi, Marathi, Tamil, Telugu, Bengali, Kannada,
              Malayalam, German, Thai.
            </Typography>
          </Box>
        </Stack>
      </Paper>
    </Container>
  );
}
