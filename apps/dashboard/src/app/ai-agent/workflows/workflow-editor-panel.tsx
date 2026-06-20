// @ts-nocheck
'use client';

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  Link,
  List,
  ListItem,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SaveIcon from '@mui/icons-material/Save';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { genticWorkflowsPage } from '@/cms/gentic-dashboard';
import type { WorkflowDefinition } from '@/lib/gentic/workflow/types';
import { useWorkflowOps } from '@/lib/gentic/workflow/use-workflow-ops';
import { ListSkeleton } from '@/lib/ui/loading-states';

type WorkflowEditorPanelProps = {
  ops: ReturnType<typeof useWorkflowOps>;
};

export default function WorkflowEditorPanel({ ops }: WorkflowEditorPanelProps) {
  const formatRevisionDate = (value?: string) => {
    if (!value) return '—';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? value : d.toLocaleString();
  };

  return (
    <Box id="workflow-editor" sx={{ mt: 4 }}>
      <Typography variant="h6" gutterBottom>
        Workflow author
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Compile, register, and run tenant workflows via Workflow Manager.
      </Typography>

      {ops.message && (
        <Alert severity={ops.message.type} sx={{ mb: 2 }}>
          {ops.message.text}
          {ops.message.type === 'success' && ops.lastInstanceUrl && (
            <Box sx={{ mt: 1 }}>
              <Link href={ops.lastInstanceUrl} target="_blank" rel="noopener noreferrer">
                Open run in Workflow Manager{' '}
                <OpenInNewIcon sx={{ fontSize: 14, verticalAlign: 'middle' }} />
              </Link>
            </Box>
          )}
        </Alert>
      )}

      {ops.validationIssues.length > 0 && (
        <Alert severity="error" sx={{ mb: 2 }}>
          <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
            Dependency validation
          </Typography>
          <List dense disablePadding>
            {ops.validationIssues.map((issue) => (
              <ListItem key={`${issue.code}-${issue.stepId ?? 'global'}-${issue.message}`} disableGutters>
                <ListItemText
                  primary={issue.message}
                  secondary={issue.stepId ? `Step: ${issue.stepId} · ${issue.code}` : issue.code}
                />
              </ListItem>
            ))}
          </List>
        </Alert>
      )}

      {ops.compileDiagnostics.length > 0 && (
        <Alert
          severity={ops.compileDiagnostics.some((d) => d.level === 'error') ? 'error' : 'warning'}
          sx={{ mb: 2 }}
        >
          <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
            Compiler diagnostics
          </Typography>
          <List dense disablePadding>
            {ops.compileDiagnostics.map((diag, index) => (
              <ListItem key={`${diag.level ?? 'info'}-${index}-${diag.message ?? ''}`} disableGutters>
                <ListItemText
                  primary={diag.message ?? 'Validation issue'}
                  secondary={diag.level ? `Level: ${diag.level}` : undefined}
                />
              </ListItem>
            ))}
          </List>
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Typography variant="subtitle1" sx={{ mb: 1 }}>
            Registered workflows
          </Typography>
          <Stack spacing={1}>
            {ops.loading && <ListSkeleton itemCount={3} itemHeight={56} />}
            {!ops.loading && ops.definitions.length === 0 && (
              <Typography variant="body2" color="text.secondary">No workflows yet</Typography>
            )}
            {ops.definitions.map((d: WorkflowDefinition) => (
              <Box
                key={`${d.definitionKey}-${d.definitionVersion}`}
                sx={{
                  p: 1.5,
                  border: 1,
                  borderColor:
                    ops.selectedKey === d.definitionKey &&
                    ops.definitionVersion === d.definitionVersion
                      ? 'primary.main'
                      : 'divider',
                  borderRadius: 1,
                  cursor: 'pointer',
                  '&:hover': { bgcolor: 'action.hover' },
                }}
                onClick={() => ops.loadDefinition(d)}
              >
                <Typography variant="subtitle2">{d.definitionKey}</Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  v{d.definitionVersion}
                  {d.status ? ` · ${d.status}` : ''}
                </Typography>
              </Box>
            ))}
          </Stack>

          {ops.selectedKey && ops.versionsForKey.length > 0 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Revision history
              </Typography>
              <Stack spacing={0.5}>
                {ops.versionsForKey.map((v) => (
                  <Box
                    key={v.definitionVersion}
                    sx={{
                      p: 1,
                      borderRadius: 1,
                      border: 1,
                      borderColor:
                        ops.definitionVersion === v.definitionVersion ? 'primary.light' : 'divider',
                      cursor: 'pointer',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                    onClick={() => ops.loadDefinition(v)}
                  >
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip size="small" label={`v${v.definitionVersion}`} />
                      {v.status && <Chip size="small" variant="outlined" label={v.status} />}
                    </Stack>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                      Updated {formatRevisionDate(v.updatedAt ?? v.createdAt)}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Box>
          )}
        </Grid>

        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={2}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Definition key"
                value={ops.definitionKey}
                onChange={(e) => ops.setDefinitionKey(e.target.value)}
                fullWidth
              />
              <TextField
                label="Version"
                value={ops.definitionVersion}
                onChange={(e) => ops.setDefinitionVersion(e.target.value)}
                sx={{ minWidth: 140 }}
              />
            </Stack>

            <TextField
              label="Workflow source (Markdown)"
              multiline
              minRows={14}
              value={ops.workflowSource}
              onChange={(e) => ops.setWorkflowSource(e.target.value)}
              fullWidth
            />

            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              <Button variant="outlined" disabled={ops.busy} onClick={() => void ops.compile()}>
                Compile & validate
              </Button>
              <Button
                variant="contained"
                startIcon={<SaveIcon />}
                disabled={ops.busy}
                onClick={() => void ops.register()}
              >
                Register
              </Button>
              <Button
                variant="contained"
                color="secondary"
                startIcon={<PlayArrowIcon />}
                disabled={ops.busy}
                onClick={() => void ops.runWorkflow()}
              >
                Run
              </Button>
            </Stack>
            <Typography variant="caption" color="text.secondary">
              {genticWorkflowsPage.compileSuccessMessage}
            </Typography>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
}
