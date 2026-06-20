// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Avatar from '@mui/material/Avatar';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import LinearProgress from '@mui/material/LinearProgress';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PsychologyIcon from '@mui/icons-material/Psychology';
import SupportIcon from '@mui/icons-material/Support';
import ApiIcon from '@mui/icons-material/Api';
import ScheduleIcon from '@mui/icons-material/Schedule';
import { useRouter } from 'next/navigation';
import { StatCard } from '@repo/ui/dashboard/ai-agent';
import { computeWorkflowStats } from '@/lib/gentic/workflow/map-workflows';
import { useWorkflowOps } from '@/lib/gentic/workflow/use-workflow-ops';
import WorkflowEditorPanel from './workflow-editor-panel';
import { WorkflowHubSkeleton } from '@/lib/ui/loading-states';

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case 'active':
      return 'success';
    case 'draft':
      return 'warning';
    case 'archived':
      return 'default';
    default:
      return 'default';
  }
};

export default function WorkflowsHubClient() {
  const router = useRouter();
  const ops = useWorkflowOps();
  const { cards, totalWorkflows, activeWorkflows, draftWorkflows, totalExecutions } =
    computeWorkflowStats(ops.definitions);

  const stats = [
    {
      title: 'Total Workflows',
      value: totalWorkflows.toString(),
      trend: 'up',
      trendValue: '—',
      interval: 'registered',
      data: Array.from({ length: 7 }, () => totalWorkflows),
    },
    {
      title: 'Active Workflows',
      value: activeWorkflows.toString(),
      trend: 'up',
      trendValue: '—',
      interval: 'published',
      data: Array.from({ length: 7 }, () => activeWorkflows),
    },
    {
      title: 'Draft Workflows',
      value: draftWorkflows.toString(),
      trend: 'neutral',
      trendValue: '—',
      interval: 'draft',
      data: Array.from({ length: 7 }, () => draftWorkflows),
    },
    {
      title: 'Manual runs',
      value: totalExecutions.toString(),
      trend: 'neutral',
      trendValue: '—',
      interval: 'this session',
      data: Array.from({ length: 7 }, () => totalExecutions),
    },
  ] as const;

  const scrollToEditor = (def?: { definitionKey: string; definitionVersion: string; sourceMarkdown?: string }) => {
    if (def) {
      ops.loadDefinition({
        definitionKey: def.definitionKey,
        definitionVersion: def.definitionVersion,
        sourceMarkdown: def.sourceMarkdown,
      });
    }
    document.getElementById('workflow-editor')?.scrollIntoView({ behavior: 'smooth' });
  };

  if (ops.authLoading || ops.loading) {
    return <WorkflowHubSkeleton />;
  }

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Workflows & Rules
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Author Markdown workflows, register with Workflow Manager, and schedule automated runs
        </Typography>
      </Box>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        {stats.map((stat, index) => (
          <Grid key={index} size={{ xs: 12, sm: 6, lg: 3 }}>
            <StatCard {...stat} data={[...stat.data]} />
          </Grid>
        ))}
      </Grid>

      <Box sx={{ mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          Quick Actions
        </Typography>
        <Grid container spacing={2}>
          {[
            {
              title: 'Create workflow',
              subtitle: 'Open the Markdown author',
              icon: <AddIcon />,
              color: 'primary.main',
              onClick: () => scrollToEditor(),
            },
            {
              title: 'Schedules',
              subtitle: 'Manage cron and one-time runs',
              icon: <ScheduleIcon />,
              color: 'info.main',
              onClick: () => router.push('/workflows/schedules'),
            },
            {
              title: 'Conditional Logic',
              subtitle: 'Rules and branching (demo)',
              icon: <PsychologyIcon />,
              color: 'secondary.main',
              onClick: () => router.push('/workflows/logic'),
            },
            {
              title: 'API Triggers',
              subtitle: 'External triggers (demo)',
              icon: <ApiIcon />,
              color: 'warning.main',
              onClick: () => router.push('/workflows/api-triggers'),
            },
          ].map((action) => (
            <Grid key={action.title} size={{ xs: 12, sm: 6, md: 3 }}>
              <Card
                sx={{
                  cursor: 'pointer',
                  '&:hover': { boxShadow: (theme) => theme.shadows[4], transform: 'translateY(-2px)', transition: 'all 0.2s' },
                }}
                onClick={action.onClick}
              >
                <CardContent sx={{ textAlign: 'center', py: 3 }}>
                  <Avatar sx={{ bgcolor: action.color, mx: 'auto', mb: 2 }}>{action.icon}</Avatar>
                  <Typography variant="h6" gutterBottom>
                    {action.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {action.subtitle}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>

      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">Registered workflows</Typography>
          <Button variant="outlined" onClick={() => scrollToEditor()} startIcon={<AddIcon />}>
            New workflow
          </Button>
        </Box>

        {cards.length === 0 ? (
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 6 }}>
              <Typography color="text.secondary" sx={{ mb: 2 }}>
                No workflows registered yet. Use the author below to compile and register your first workflow.
              </Typography>
              <Button variant="contained" onClick={() => scrollToEditor()}>
                Open workflow author
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Grid container spacing={3}>
            {cards.slice(0, 9).map((workflow) => {
              const def = ops.definitions.find(
                (d) =>
                  d.definitionKey === workflow.definitionKey &&
                  d.definitionVersion === workflow.definitionVersion,
              );
              return (
                <Grid key={workflow.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                  <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                    <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 2 }}>
                        <Avatar sx={{ bgcolor: 'primary.main', mr: 2, mt: 0.5 }}>
                          <AccountTreeIcon />
                        </Avatar>
                        <Box sx={{ flexGrow: 1 }}>
                          <Typography variant="h6" gutterBottom>
                            {workflow.name}
                          </Typography>
                          <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
                            <Chip label={`v${workflow.definitionVersion}`} size="small" variant="outlined" />
                            <Chip
                              label={workflow.status}
                              size="small"
                              color={getStatusColor(workflow.status)}
                            />
                          </Stack>
                        </Box>
                        <Tooltip title="Edit in author">
                          <IconButton
                            size="small"
                            onClick={() => def && scrollToEditor(def)}
                          >
                            <EditIcon />
                          </IconButton>
                        </Tooltip>
                      </Box>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2, flexGrow: 1 }}>
                        {workflow.description}
                      </Typography>
                      <LinearProgress
                        variant="determinate"
                        value={workflow.successRate}
                        sx={{ height: 4, borderRadius: 2, mb: 2 }}
                      />
                      <Divider sx={{ my: 1 }} />
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="caption" color="text.secondary">
                          Updated {new Date(workflow.lastUpdated).toLocaleDateString()}
                        </Typography>
                        <Button
                          size="small"
                          startIcon={<PlayArrowIcon />}
                          disabled={ops.busy}
                          onClick={() => {
                            if (def) {
                              void ops.runWorkflow({
                                definitionKey: def.definitionKey,
                                definitionVersion: def.definitionVersion,
                              });
                            }
                          }}
                        >
                          Run
                        </Button>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )}
      </Box>

      <WorkflowEditorPanel ops={ops} />
    </Box>
  );
}
