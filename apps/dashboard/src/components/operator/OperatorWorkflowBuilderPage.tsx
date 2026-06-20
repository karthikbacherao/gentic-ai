'use client';

import * as React from 'react';
import Link from 'next/link';
import { OutlinedField } from '@repo/ui/components/forms/OutlinedField';
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  Link as MuiLink,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SaveIcon from '@mui/icons-material/Save';
import { PageHeader } from '@repo/ui/dashboard';
import { CompiledWorkflowGraph } from '@repo/ui/components/workflow/CompiledWorkflowGraph';
import { genticWorkflowBuilderPage } from '@/cms/gentic-dashboard';
import { useWorkflowOps } from '@/lib/gentic/workflow/use-workflow-ops';
import { WorkflowBuilderSkeleton } from '@/lib/ui/loading-states';

function StepDetailPanel({
  step,
}: {
  step: ReturnType<typeof useWorkflowOps>['selectedStep'];
}) {
  if (!step) {
    return (
      <Typography variant="body2" color="text.secondary">
        {genticWorkflowBuilderPage.stepDetailEmpty}
      </Typography>
    );
  }

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle1">{step.title ?? step.stepId}</Typography>
      <Chip size="small" label={step.kind} />
      <Typography variant="body2" color="text.secondary">
        Order {step.order}
      </Typography>
      {step.agentId ? (
        <Typography variant="body2">Agent: {step.agentId}</Typography>
      ) : null}
      {step.task?.instructions ? (
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
          {step.task.instructions}
        </Typography>
      ) : null}
      {step.kind === 'human_approval' && step.timeoutSeconds ? (
        <Typography variant="caption" color="text.secondary">
          Timeout: {step.timeoutSeconds}s · on timeout: {step.onTimeout ?? 'reject'}
        </Typography>
      ) : null}
      {step.kind === 'parallelMap' && step.parallelMap ? (
        <Typography variant="caption" color="text.secondary">
          Max shards: {step.parallelMap.maxShards} · join: {step.parallelMap.joinPolicy}
        </Typography>
      ) : null}
    </Stack>
  );
}

export default function OperatorWorkflowBuilderPage() {
  const ops = useWorkflowOps();

  if (ops.authLoading || ops.loading) {
    return <WorkflowBuilderSkeleton />;
  }

  return (
    <Box>
      <PageHeader
        title={genticWorkflowBuilderPage.title}
        subtitle={genticWorkflowBuilderPage.subtitle}
        actionButton={
          <Button component={Link} href="/workflows" variant="outlined">
            Workflows hub
          </Button>
        }
      />

      {ops.message ? (
        <Alert severity={ops.message.type} sx={{ mb: 2 }}>
          {ops.message.text}
          {ops.message.type === 'success' && ops.lastInstanceUrl ? (
            <Box sx={{ mt: 1 }}>
              <MuiLink href={ops.lastInstanceUrl} target="_blank" rel="noopener noreferrer">
                Open run in Workflow Manager <OpenInNewIcon sx={{ fontSize: 14, verticalAlign: 'middle' }} />
              </MuiLink>
            </Box>
          ) : null}
        </Alert>
      ) : null}

      {ops.validationIssues.length > 0 ? (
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
      ) : null}

      {ops.compileDiagnostics.length > 0 ? (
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
      ) : null}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Registered workflows
            </Typography>
            <Stack spacing={1} sx={{ maxHeight: 200, overflow: 'auto', mb: 2 }}>
              {ops.definitions.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No workflows registered yet.
                </Typography>
              ) : (
                ops.definitions.map((d) => (
                  <Box
                    key={`${d.definitionKey}-${d.definitionVersion}`}
                    onClick={() => ops.loadDefinition(d)}
                    sx={{
                      p: 1,
                      border: 1,
                      borderColor:
                        ops.definitionKey === d.definitionKey &&
                        ops.definitionVersion === d.definitionVersion
                          ? 'primary.main'
                          : 'divider',
                      borderRadius: 1,
                      cursor: 'pointer',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                  >
                    <Typography variant="body2" fontWeight={600}>
                      {d.definitionKey}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      v{d.definitionVersion}
                    </Typography>
                  </Box>
                ))
              )}
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
              <OutlinedField
                label="Definition key"
                size="small"
                value={ops.definitionKey}
                onChange={(e) => ops.setDefinitionKey(e.target.value)}
                fullWidth
              />
              <OutlinedField
                label="Version"
                size="small"
                value={ops.definitionVersion}
                onChange={(e) => ops.setDefinitionVersion(e.target.value)}
                sx={{ minWidth: 120 }}
              />
            </Stack>

            <OutlinedField
              label="Workflow source (Markdown)"
              multiline
              minRows={16}
              value={ops.workflowSource}
              onChange={(e) => ops.setWorkflowSource(e.target.value)}
              fullWidth
            />

            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 2 }}>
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
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 7 }}>
          <Typography variant="subtitle1" sx={{ mb: 1 }}>
            Compiled graph (read-only)
          </Typography>
          <CompiledWorkflowGraph
            graph={ops.compiledGraph}
            selectedStepId={ops.selectedStepId}
            onStepSelect={ops.setSelectedStepId}
            height={480}
          />
          <Paper variant="outlined" sx={{ p: 2, mt: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Step detail
            </Typography>
            <StepDetailPanel step={ops.selectedStep} />
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
