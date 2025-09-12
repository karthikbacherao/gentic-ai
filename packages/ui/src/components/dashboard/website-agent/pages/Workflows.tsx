// @ts-nocheck
"use client";

import * as React from 'react';
import { styled } from '@mui/material/styles';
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
import Alert from '@mui/material/Alert';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import SettingsIcon from '@mui/icons-material/Settings';
import PsychologyIcon from '@mui/icons-material/Psychology';
import SupportIcon from '@mui/icons-material/Support';
import ApiIcon from '@mui/icons-material/Api';
import { useRouter } from 'next/navigation';
import StatCard from '../components/StatCard';
import { workflowData } from './demo-data/workflowData';

const getWorkflowIcon = (type: string) => {
  switch (type.toLowerCase()) {
    case 'lead qualification':
      return <PsychologyIcon />;
    case 'customer support':
      return <SupportIcon />;
    case 'api integration':
      return <ApiIcon />;
    default:
      return <AccountTreeIcon />;
  }
};

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case 'active':
      return 'success';
    case 'draft':
      return 'warning';
    case 'paused':
      return 'error';
    case 'archived':
      return 'default';
    default:
      return 'default';
  }
};

export default function Workflows() {
  const router = useRouter();
  const [selectedWorkflow, setSelectedWorkflow] = React.useState<any>(null);

  const handleCreateWorkflow = () => {
    router.push('/website-agent/workflows/builder');
  };

  const handleEditWorkflow = (workflow: any) => {
    router.push(`/website-agent/workflows/builder?id=${workflow.id}`);
  };

  const handleToggleWorkflow = (workflow: any) => {
    // Toggle workflow status
    console.log('Toggle workflow:', workflow.id);
  };

  const handleDeleteWorkflow = (workflow: any) => {
    // Delete workflow
    console.log('Delete workflow:', workflow.id);
  };

  const handleCopyWorkflow = (workflow: any) => {
    // Copy workflow
    console.log('Copy workflow:', workflow.id);
  };

  const workflowStats = {
    totalWorkflows: workflowData.length,
    activeWorkflows: workflowData.filter(w => w.status === 'Active').length,
    draftWorkflows: workflowData.filter(w => w.status === 'Draft').length,
    totalExecutions: workflowData.reduce((sum, w) => sum + (w.executionCount || 0), 0),
  };

  const stats = [
    {
      title: 'Total Workflows',
      value: workflowStats.totalWorkflows.toString(),
      trend: 'up',
      trendValue: '+3',
      interval: 'this month',
      data: [5, 7, 9, 12, 15, 18, 22],
    },
    {
      title: 'Active Workflows',
      value: workflowStats.activeWorkflows.toString(),
      trend: 'up',
      trendValue: '+2',
      interval: 'this month',
      data: [3, 4, 5, 6, 7, 8, 9],
    },
    {
      title: 'Draft Workflows',
      value: workflowStats.draftWorkflows.toString(),
      trend: 'neutral',
      trendValue: '0',
      interval: 'this month',
      data: [2, 3, 4, 6, 8, 10, 13],
    },
    {
      title: 'Total Executions',
      value: workflowStats.totalExecutions.toLocaleString(),
      trend: 'up',
      trendValue: '+15%',
      interval: 'this month',
      data: [1000, 1200, 1400, 1600, 1800, 2000, 2200],
    },
  ] as const;

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Workflows & Rules
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Create and manage conversational flows, conditional logic, and automated actions for your agents
        </Typography>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {stats.map((stat, index) => (
          <Grid key={index} size={{ xs: 12, sm: 6, lg: 3 }}>
            <StatCard {...stat} data={[...stat.data]} />
          </Grid>
        ))}
      </Grid>

      {/* Quick Actions */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          Quick Actions
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card
              sx={{
                cursor: 'pointer',
                '&:hover': {
                  boxShadow: (theme) => theme.shadows[4],
                  transform: 'translateY(-2px)',
                  transition: 'all 0.2s ease-in-out',
                },
              }}
              onClick={() => router.push('/website-agent/workflows/builder')}
            >
              <CardContent sx={{ textAlign: 'center', py: 3 }}>
                <Avatar sx={{ bgcolor: 'primary.main', mx: 'auto', mb: 2 }}>
                  <AddIcon />
                </Avatar>
                <Typography variant="h6" gutterBottom>
                  Create New Workflow
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Build a new conversational flow from scratch
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card
              sx={{
                cursor: 'pointer',
                '&:hover': {
                  boxShadow: (theme) => theme.shadows[4],
                  transform: 'translateY(-2px)',
                  transition: 'all 0.2s ease-in-out',
                },
              }}
              onClick={() => router.push('/website-agent/workflows/logic')}
            >
              <CardContent sx={{ textAlign: 'center', py: 3 }}>
                <Avatar sx={{ bgcolor: 'secondary.main', mx: 'auto', mb: 2 }}>
                  <PsychologyIcon />
                </Avatar>
                <Typography variant="h6" gutterBottom>
                  Conditional Logic
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Set up rules and conditions for agent behavior
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card
              sx={{
                cursor: 'pointer',
                '&:hover': {
                  boxShadow: (theme) => theme.shadows[4],
                  transform: 'translateY(-2px)',
                  transition: 'all 0.2s ease-in-out',
                },
              }}
              onClick={() => router.push('/website-agent/workflows/escalation')}
            >
              <CardContent sx={{ textAlign: 'center', py: 3 }}>
                <Avatar sx={{ bgcolor: 'warning.main', mx: 'auto', mb: 2 }}>
                  <SupportIcon />
                </Avatar>
                <Typography variant="h6" gutterBottom>
                  Human Escalation
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Configure handoff protocols to human agents
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card
              sx={{
                cursor: 'pointer',
                '&:hover': {
                  boxShadow: (theme) => theme.shadows[4],
                  transform: 'translateY(-2px)',
                  transition: 'all 0.2s ease-in-out',
                },
              }}
              onClick={() => router.push('/website-agent/workflows/api-triggers')}
            >
              <CardContent sx={{ textAlign: 'center', py: 3 }}>
                <Avatar sx={{ bgcolor: 'info.main', mx: 'auto', mb: 2 }}>
                  <ApiIcon />
                </Avatar>
                <Typography variant="h6" gutterBottom>
                  API Triggers
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Set up external API integrations and actions
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>

      {/* Recent Workflows */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">
            Recent Workflows
          </Typography>
          <Button
            variant="outlined"
            onClick={() => router.push('/website-agent/workflows/builder')}
            startIcon={<AddIcon />}
          >
            Create Workflow
          </Button>
        </Box>

        <Grid container spacing={3}>
          {workflowData.slice(0, 6).map((workflow) => (
            <Grid key={workflow.id} size={{ xs: 12, sm: 6, lg: 4 }}>
              <Card
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  '&:hover': {
                    boxShadow: (theme) => theme.shadows[4],
                    transform: 'translateY(-2px)',
                    transition: 'all 0.2s ease-in-out',
                  },
                }}
              >
                <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                  {/* Header */}
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 2 }}>
                    <Avatar
                      sx={{
                        bgcolor: 'primary.main',
                        mr: 2,
                        mt: 0.5,
                      }}
                    >
                      {getWorkflowIcon(workflow.type)}
                    </Avatar>
                    <Box sx={{ flexGrow: 1 }}>
                      <Typography variant="h6" component="h3" gutterBottom>
                        {workflow.name}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <Chip
                          label={workflow.type}
                          size="small"
                          color="primary"
                          variant="outlined"
                        />
                        <Chip
                          label={workflow.status}
                          size="small"
                          color={getStatusColor(workflow.status)}
                          variant="filled"
                        />
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      <Tooltip title={workflow.status === 'Active' ? 'Pause workflow' : 'Activate workflow'}>
                        <IconButton
                          size="small"
                          onClick={() => handleToggleWorkflow(workflow)}
                          color={workflow.status === 'Active' ? 'warning' : 'success'}
                        >
                          {workflow.status === 'Active' ? <PauseIcon /> : <PlayArrowIcon />}
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit workflow">
                        <IconButton
                          size="small"
                          onClick={() => handleEditWorkflow(workflow)}
                          color="primary"
                        >
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Copy workflow">
                        <IconButton
                          size="small"
                          onClick={() => handleCopyWorkflow(workflow)}
                        >
                          <ContentCopyIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete workflow">
                        <IconButton
                          size="small"
                          onClick={() => handleDeleteWorkflow(workflow)}
                          color="error"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Box>

                  {/* Description */}
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2, flexGrow: 1 }}>
                    {workflow.description}
                  </Typography>

                  {/* Stats */}
                  <Box sx={{ mb: 2 }}>
                    <Stack direction="row" spacing={2} sx={{ mb: 1 }}>
                      <Typography variant="caption" color="text.secondary">
                        Nodes: {workflow.nodeCount}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Executions: {workflow.executionCount?.toLocaleString() || 0}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Success Rate: {workflow.successRate}%
                      </Typography>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={workflow.successRate}
                      sx={{ height: 4, borderRadius: 2 }}
                    />
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  {/* Footer */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="caption" color="text.secondary">
                      Last updated: {new Date(workflow.lastUpdated).toLocaleDateString()}
                    </Typography>
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => handleEditWorkflow(workflow)}
                    >
                      Edit Workflow
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Workflow Templates */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          Workflow Templates
        </Typography>
        <Grid container spacing={2}>
          {[
            {
              name: 'Lead Qualification',
              description: 'Automatically qualify leads based on conversation patterns',
              icon: <PsychologyIcon />,
              color: 'primary.main',
            },
            {
              name: 'Customer Support',
              description: 'Handle common support queries with escalation paths',
              icon: <SupportIcon />,
              color: 'secondary.main',
            },
            {
              name: 'Appointment Booking',
              description: 'Guide users through booking appointments',
              icon: <SettingsIcon />,
              color: 'success.main',
            },
            {
              name: 'Product Recommendations',
              description: 'Provide personalized product suggestions',
              icon: <AccountTreeIcon />,
              color: 'warning.main',
            },
          ].map((template, index) => (
            <Grid key={index} size={{ xs: 12, sm: 6, md: 3 }}>
              <Card
                sx={{
                  cursor: 'pointer',
                  '&:hover': {
                    boxShadow: (theme) => theme.shadows[4],
                    transform: 'translateY(-2px)',
                    transition: 'all 0.2s ease-in-out',
                  },
                }}
                onClick={() => router.push('/website-agent/workflows/builder?template=' + template.name.toLowerCase().replace(/\s+/g, '-'))}
              >
                <CardContent sx={{ textAlign: 'center', py: 3 }}>
                  <Avatar sx={{ bgcolor: template.color, mx: 'auto', mb: 2 }}>
                    {template.icon}
                  </Avatar>
                  <Typography variant="h6" gutterBottom>
                    {template.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {template.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>
    </Box>
  );
} 