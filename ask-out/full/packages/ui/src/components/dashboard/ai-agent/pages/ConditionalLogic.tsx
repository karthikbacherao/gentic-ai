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
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Chip from '@mui/material/Chip';
import Avatar from '@mui/material/Avatar';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import PsychologyIcon from '@mui/icons-material/Psychology';
import ToggleOnIcon from '@mui/icons-material/ToggleOn';
import ToggleOffIcon from '@mui/icons-material/ToggleOff';
import { useRouter } from 'next/navigation';
import StatCard from '../components/StatCard';

interface ConditionRule {
  id: string;
  name: string;
  description: string;
  type: 'intent' | 'sentiment' | 'keyword' | 'custom' | 'data';
  conditions: Condition[];
  actions: Action[];
  priority: number;
  isActive: boolean;
  createdAt: string;
  lastUpdated: string;
  executionCount: number;
  successRate: number;
}

interface Condition {
  field: string;
  operator: 'equals' | 'contains' | 'starts_with' | 'ends_with' | 'greater_than' | 'less_than' | 'regex';
  value: string;
  logicalOperator?: 'AND' | 'OR';
}

interface Action {
  type: 'response' | 'redirect' | 'escalate' | 'api_call' | 'set_variable';
  value: string;
  parameters?: Record<string, any>;
}

const conditionTypes = [
  { id: 'intent', name: 'Intent Detection', description: 'Match user intent patterns' },
  { id: 'sentiment', name: 'Sentiment Analysis', description: 'Analyze user sentiment' },
  { id: 'keyword', name: 'Keyword Matching', description: 'Match specific keywords' },
  { id: 'custom', name: 'Custom Logic', description: 'Custom JavaScript conditions' },
  { id: 'data', name: 'Data Conditions', description: 'Conditions based on user data' },
];

const operators = [
  { value: 'equals', label: 'Equals' },
  { value: 'contains', label: 'Contains' },
  { value: 'starts_with', label: 'Starts with' },
  { value: 'ends_with', label: 'Ends with' },
  { value: 'greater_than', label: 'Greater than' },
  { value: 'less_than', label: 'Less than' },
  { value: 'regex', label: 'Regular expression' },
];

const actionTypes = [
  { value: 'response', label: 'Send Response' },
  { value: 'redirect', label: 'Redirect to Flow' },
  { value: 'escalate', label: 'Escalate to Human' },
  { value: 'api_call', label: 'Make API Call' },
  { value: 'set_variable', label: 'Set Variable' },
];

const demoRules: ConditionRule[] = [
  {
    id: 'rule-001',
    name: 'Lead Qualification Rule',
    description: 'Automatically qualify leads based on company size and budget',
    type: 'intent',
    conditions: [
      { field: 'intent', operator: 'contains', value: 'pricing' },
      { field: 'company_size', operator: 'greater_than', value: '50', logicalOperator: 'AND' },
      { field: 'budget', operator: 'greater_than', value: '10000', logicalOperator: 'AND' },
    ],
    actions: [
      { type: 'response', value: 'Thank you for your interest! I\'ll connect you with our sales team.' },
      { type: 'api_call', value: 'create_lead', parameters: { priority: 'high' } },
    ],
    priority: 1,
    isActive: true,
    createdAt: '2024-01-10T09:00:00Z',
    lastUpdated: '2024-01-15T10:30:00Z',
    executionCount: 1250,
    successRate: 87,
  },
  {
    id: 'rule-002',
    name: 'Negative Sentiment Escalation',
    description: 'Escalate conversations with negative sentiment to human agents',
    type: 'sentiment',
    conditions: [
      { field: 'sentiment_score', operator: 'less_than', value: '0.3' },
      { field: 'message_count', operator: 'greater_than', value: '2', logicalOperator: 'AND' },
    ],
    actions: [
      { type: 'escalate', value: 'human_agent', parameters: { reason: 'negative_sentiment' } },
    ],
    priority: 2,
    isActive: true,
    createdAt: '2024-01-08T14:30:00Z',
    lastUpdated: '2024-01-14T16:45:00Z',
    executionCount: 89,
    successRate: 95,
  },
  {
    id: 'rule-003',
    name: 'Technical Support Keywords',
    description: 'Route technical support queries to appropriate resources',
    type: 'keyword',
    conditions: [
      { field: 'message', operator: 'contains', value: 'error' },
      { field: 'message', operator: 'contains', value: 'bug', logicalOperator: 'OR' },
      { field: 'message', operator: 'contains', value: 'crash', logicalOperator: 'OR' },
    ],
    actions: [
      { type: 'response', value: 'I understand you\'re experiencing technical issues. Let me help you troubleshoot.' },
      { type: 'redirect', value: 'technical_support_flow' },
    ],
    priority: 3,
    isActive: true,
    createdAt: '2024-01-05T13:45:00Z',
    lastUpdated: '2024-01-12T09:15:00Z',
    executionCount: 320,
    successRate: 78,
  },
  {
    id: 'rule-004',
    name: 'Return Policy Inquiry',
    description: 'Handle return policy questions with automated responses',
    type: 'keyword',
    conditions: [
      { field: 'message', operator: 'contains', value: 'return' },
      { field: 'message', operator: 'contains', value: 'refund', logicalOperator: 'OR' },
    ],
    actions: [
      { type: 'response', value: 'Our return policy allows returns within 30 days of purchase. Would you like me to help you start a return?' },
    ],
    priority: 4,
    isActive: false,
    createdAt: '2024-01-03T16:20:00Z',
    lastUpdated: '2024-01-11T15:30:00Z',
    executionCount: 0,
    successRate: 0,
  },
];

export default function ConditionalLogic() {
  const router = useRouter();
  const [rules, setRules] = React.useState<ConditionRule[]>(demoRules);
  const [selectedRule, setSelectedRule] = React.useState<ConditionRule | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = React.useState(false);
  const [editDialogOpen, setEditDialogOpen] = React.useState(false);
  const [snackbar, setSnackbar] = React.useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'info',
  });

  const ruleStats = {
    totalRules: rules.length,
    activeRules: rules.filter(r => r.isActive).length,
    totalExecutions: rules.reduce((sum, r) => sum + r.executionCount, 0),
    averageSuccessRate: Math.round(rules.reduce((sum, r) => sum + r.successRate, 0) / rules.length),
  };

  const stats = [
    {
      title: 'Total Rules',
      value: ruleStats.totalRules.toString(),
      trend: 'up',
      trendValue: '+2',
      interval: 'this month',
      data: [8, 10, 12, 15, 18, 20, 22],
    },
    {
      title: 'Active Rules',
      value: ruleStats.activeRules.toString(),
      trend: 'up',
      trendValue: '+1',
      interval: 'this month',
      data: [6, 7, 8, 9, 10, 11, 12],
    },
    {
      title: 'Total Executions',
      value: ruleStats.totalExecutions.toLocaleString(),
      trend: 'up',
      trendValue: '+25%',
      interval: 'this month',
      data: [1000, 1200, 1400, 1600, 1800, 2000, 2200],
    },
    {
      title: 'Success Rate',
      value: `${ruleStats.averageSuccessRate}%`,
      trend: 'up',
      trendValue: '+3%',
      interval: 'this month',
      data: [75, 78, 80, 82, 85, 87, 89],
    },
  ] as const;

  const handleCreateRule = () => {
    setCreateDialogOpen(true);
  };

  const handleEditRule = (rule: ConditionRule) => {
    setSelectedRule(rule);
    setEditDialogOpen(true);
  };

  const handleToggleRule = (rule: ConditionRule) => {
    const updatedRules = rules.map(r => 
      r.id === rule.id ? { ...r, isActive: !r.isActive } : r
    );
    setRules(updatedRules);
    setSnackbar({
      open: true,
      message: `Rule "${rule.name}" ${rule.isActive ? 'deactivated' : 'activated'}`,
      severity: 'success',
    });
  };

  const handleDeleteRule = (rule: ConditionRule) => {
    const updatedRules = rules.filter(r => r.id !== rule.id);
    setRules(updatedRules);
    setSnackbar({
      open: true,
      message: `Rule "${rule.name}" deleted`,
      severity: 'success',
    });
  };

  const handleCopyRule = (rule: ConditionRule) => {
    setSnackbar({
      open: true,
      message: `Rule "${rule.name}" copied`,
      severity: 'success',
    });
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'intent':
        return <PsychologyIcon />;
      case 'sentiment':
        return <PsychologyIcon />;
      case 'keyword':
        return <PsychologyIcon />;
      case 'custom':
        return <PsychologyIcon />;
      case 'data':
        return <PsychologyIcon />;
      default:
        return <PsychologyIcon />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'intent':
        return 'primary';
      case 'sentiment':
        return 'secondary';
      case 'keyword':
        return 'success';
      case 'custom':
        return 'warning';
      case 'data':
        return 'info';
      default:
        return 'default';
    }
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Conditional Logic
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Set up rules and conditions that dictate agent behavior and responses based on user input or data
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

      {/* Controls */}
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6">
          Condition Rules
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleCreateRule}
        >
          Create Rule
        </Button>
      </Box>

      {/* Rules List */}
      <Grid container spacing={3}>
        {rules.map((rule) => (
          <Grid key={rule.id} size={{ xs: 12, lg: 6 }}>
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
                      bgcolor: `${getTypeColor(rule.type)}.main`,
                      mr: 2,
                      mt: 0.5,
                    }}
                  >
                    {getTypeIcon(rule.type)}
                  </Avatar>
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="h6" component="h3" gutterBottom>
                      {rule.name}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <Chip
                        label={conditionTypes.find(t => t.id === rule.type)?.name}
                        size="small"
                        color={getTypeColor(rule.type)}
                        variant="outlined"
                      />
                      <Chip
                        label={`Priority ${rule.priority}`}
                        size="small"
                        color="primary"
                        variant="outlined"
                      />
                      <FormControlLabel
                        control={
                          <Switch
                            checked={rule.isActive}
                            onChange={() => handleToggleRule(rule)}
                            size="small"
                          />
                        }
                        label={rule.isActive ? 'Active' : 'Inactive'}
                        sx={{ ml: 1 }}
                      />
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Tooltip title="Edit rule">
                      <IconButton
                        size="small"
                        onClick={() => handleEditRule(rule)}
                        color="primary"
                      >
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Copy rule">
                      <IconButton
                        size="small"
                        onClick={() => handleCopyRule(rule)}
                      >
                        <ContentCopyIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete rule">
                      <IconButton
                        size="small"
                        onClick={() => handleDeleteRule(rule)}
                        color="error"
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>

                {/* Description */}
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2, flexGrow: 1 }}>
                  {rule.description}
                </Typography>

                {/* Conditions */}
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Conditions:
                  </Typography>
                  <Stack spacing={1}>
                    {rule.conditions.map((condition, index) => (
                      <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="caption" color="text.secondary">
                          {condition.field} {condition.operator} "{condition.value}"
                        </Typography>
                        {condition.logicalOperator && (
                          <Chip label={condition.logicalOperator} size="small" variant="outlined" />
                        )}
                      </Box>
                    ))}
                  </Stack>
                </Box>

                {/* Actions */}
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Actions:
                  </Typography>
                  <Stack spacing={1}>
                    {rule.actions.map((action, index) => (
                      <Typography key={index} variant="caption" color="text.secondary">
                        • {action.type}: {action.value}
                      </Typography>
                    ))}
                  </Stack>
                </Box>

                <Divider sx={{ my: 2 }} />

                {/* Footer */}
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Executions: {rule.executionCount.toLocaleString()}
                    </Typography>
                    <Typography variant="caption" display="block" color="text.secondary">
                      Success Rate: {rule.successRate}%
                    </Typography>
                  </Box>
                  <Typography variant="caption" color="text.secondary">
                    Updated: {new Date(rule.lastUpdated).toLocaleDateString()}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Create Rule Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Create Condition Rule
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Rule Name"
                fullWidth
                sx={{ mb: 2 }}
              />
              <TextField
                label="Description"
                multiline
                rows={3}
                fullWidth
                sx={{ mb: 2 }}
              />
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Rule Type</InputLabel>
                <Select label="Rule Type">
                  {conditionTypes.map((type) => (
                    <MenuItem key={type.id} value={type.id}>
                      {type.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                label="Priority"
                type="number"
                defaultValue={1}
                fullWidth
                sx={{ mb: 2 }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="h6" gutterBottom>
                Conditions
              </Typography>
              <Stack spacing={2}>
                <Box sx={{ p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    Add conditions to trigger this rule
                  </Typography>
                  <Button size="small" startIcon={<AddIcon />} sx={{ mt: 1 }}>
                    Add Condition
                  </Button>
                </Box>
              </Stack>

              <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
                Actions
              </Typography>
              <Stack spacing={2}>
                <Box sx={{ p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    Define actions to take when conditions are met
                  </Typography>
                  <Button size="small" startIcon={<AddIcon />} sx={{ mt: 1 }}>
                    Add Action
                  </Button>
                </Box>
              </Stack>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>
            Cancel
          </Button>
          <Button onClick={() => setCreateDialogOpen(false)} variant="contained">
            Create Rule
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
} 