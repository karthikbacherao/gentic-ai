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
import Slider from '@mui/material/Slider';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import SupportIcon from '@mui/icons-material/Support';
import PersonIcon from '@mui/icons-material/Person';
import GroupIcon from '@mui/icons-material/Group';
import ScheduleIcon from '@mui/icons-material/Schedule';
import PriorityHighIcon from '@mui/icons-material/PriorityHigh';
import { useRouter } from 'next/navigation';
import StatCard from '../components/StatCard';

interface EscalationRule {
  id: string;
  name: string;
  description: string;
  type: 'sentiment' | 'complexity' | 'keyword' | 'timeout' | 'manual' | 'priority';
  conditions: EscalationCondition[];
  escalationConfig: EscalationConfig;
  priority: number;
  isActive: boolean;
  createdAt: string;
  lastUpdated: string;
  escalationCount: number;
  averageResolutionTime: number;
  satisfactionScore: number;
}

interface EscalationCondition {
  field: string;
  operator: 'equals' | 'contains' | 'greater_than' | 'less_than' | 'regex';
  value: string | number;
  logicalOperator?: 'AND' | 'OR';
}

interface EscalationConfig {
  targetType: 'agent' | 'team' | 'department';
  targetId: string;
  targetName: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  autoAssign: boolean;
  notifyManager: boolean;
  timeoutMinutes: number;
  fallbackAction: 'queue' | 'email' | 'callback';
}

const escalationTypes = [
  { id: 'sentiment', name: 'Sentiment-Based', description: 'Escalate based on user sentiment analysis' },
  { id: 'complexity', name: 'Complexity-Based', description: 'Escalate complex queries automatically' },
  { id: 'keyword', name: 'Keyword-Based', description: 'Escalate based on specific keywords' },
  { id: 'timeout', name: 'Timeout-Based', description: 'Escalate after conversation timeout' },
  { id: 'manual', name: 'Manual Escalation', description: 'Allow manual escalation by agent' },
  { id: 'priority', name: 'Priority-Based', description: 'Escalate high-priority customers' },
];

const targetTypes = [
  { value: 'agent', label: 'Specific Agent' },
  { value: 'team', label: 'Team' },
  { value: 'department', label: 'Department' },
];

const priorityLevels = [
  { value: 'low', label: 'Low', color: 'success' },
  { value: 'medium', label: 'Medium', color: 'warning' },
  { value: 'high', label: 'High', color: 'error' },
  { value: 'urgent', label: 'Urgent', color: 'error' },
];

const demoEscalationRules: EscalationRule[] = [
  {
    id: 'esc-001',
    name: 'Negative Sentiment Escalation',
    description: 'Automatically escalate conversations with negative sentiment to senior support agents',
    type: 'sentiment',
    conditions: [
      { field: 'sentiment_score', operator: 'less_than', value: 0.3 },
      { field: 'message_count', operator: 'greater_than', value: 2, logicalOperator: 'AND' },
    ],
    escalationConfig: {
      targetType: 'team',
      targetId: 'senior-support',
      targetName: 'Senior Support Team',
      message: 'Customer appears frustrated. Please provide immediate assistance.',
      priority: 'high',
      autoAssign: true,
      notifyManager: true,
      timeoutMinutes: 5,
      fallbackAction: 'email',
    },
    priority: 1,
    isActive: true,
    createdAt: '2024-01-10T09:00:00Z',
    lastUpdated: '2024-01-15T10:30:00Z',
    escalationCount: 45,
    averageResolutionTime: 12,
    satisfactionScore: 4.2,
  },
  {
    id: 'esc-002',
    name: 'Technical Issue Escalation',
    description: 'Route technical issues to specialized technical support team',
    type: 'keyword',
    conditions: [
      { field: 'message', operator: 'contains', value: 'error' },
      { field: 'message', operator: 'contains', value: 'bug', logicalOperator: 'OR' },
      { field: 'message', operator: 'contains', value: 'crash', logicalOperator: 'OR' },
    ],
    escalationConfig: {
      targetType: 'team',
      targetId: 'technical-support',
      targetName: 'Technical Support Team',
      message: 'Technical issue detected. Customer needs specialized assistance.',
      priority: 'medium',
      autoAssign: true,
      notifyManager: false,
      timeoutMinutes: 10,
      fallbackAction: 'queue',
    },
    priority: 2,
    isActive: true,
    createdAt: '2024-01-08T14:30:00Z',
    lastUpdated: '2024-01-14T16:45:00Z',
    escalationCount: 89,
    averageResolutionTime: 18,
    satisfactionScore: 4.5,
  },
  {
    id: 'esc-003',
    name: 'VIP Customer Escalation',
    description: 'Immediately escalate VIP customers to dedicated support agents',
    type: 'priority',
    conditions: [
      { field: 'customer_tier', operator: 'equals', value: 'vip' },
    ],
    escalationConfig: {
      targetType: 'agent',
      targetId: 'vip-agent-1',
      targetName: 'VIP Support Agent',
      message: 'VIP customer requires immediate attention.',
      priority: 'urgent',
      autoAssign: true,
      notifyManager: true,
      timeoutMinutes: 2,
      fallbackAction: 'callback',
    },
    priority: 1,
    isActive: true,
    createdAt: '2024-01-05T13:45:00Z',
    lastUpdated: '2024-01-12T09:15:00Z',
    escalationCount: 12,
    averageResolutionTime: 8,
    satisfactionScore: 4.8,
  },
  {
    id: 'esc-004',
    name: 'Conversation Timeout',
    description: 'Escalate conversations that have been inactive for too long',
    type: 'timeout',
    conditions: [
      { field: 'inactive_minutes', operator: 'greater_than', value: 15 },
    ],
    escalationConfig: {
      targetType: 'team',
      targetId: 'general-support',
      targetName: 'General Support Team',
      message: 'Conversation has been inactive. Please follow up with customer.',
      priority: 'medium',
      autoAssign: false,
      notifyManager: false,
      timeoutMinutes: 30,
      fallbackAction: 'email',
    },
    priority: 3,
    isActive: false,
    createdAt: '2024-01-03T16:20:00Z',
    lastUpdated: '2024-01-11T15:30:00Z',
    escalationCount: 0,
    averageResolutionTime: 0,
    satisfactionScore: 0,
  },
];

export default function HumanEscalation() {
  const router = useRouter();
  const [rules, setRules] = React.useState<EscalationRule[]>(demoEscalationRules);
  const [selectedRule, setSelectedRule] = React.useState<EscalationRule | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = React.useState(false);
  const [editDialogOpen, setEditDialogOpen] = React.useState(false);
  const [snackbar, setSnackbar] = React.useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'info',
  });

  const escalationStats = {
    totalRules: rules.length,
    activeRules: rules.filter(r => r.isActive).length,
    totalEscalations: rules.reduce((sum, r) => sum + r.escalationCount, 0),
    averageResolutionTime: Math.round(rules.reduce((sum, r) => sum + r.averageResolutionTime, 0) / rules.length),
  };

  const stats = [
    {
      title: 'Total Rules',
      value: escalationStats.totalRules.toString(),
      trend: 'up',
      trendValue: '+1',
      interval: 'this month',
      data: [3, 4, 4, 5, 5, 6, 6],
    },
    {
      title: 'Active Rules',
      value: escalationStats.activeRules.toString(),
      trend: 'neutral',
      trendValue: '0',
      interval: 'this month',
      data: [3, 3, 3, 3, 3, 3, 3],
    },
    {
      title: 'Total Escalations',
      value: escalationStats.totalEscalations.toString(),
      trend: 'up',
      trendValue: '+15%',
      interval: 'this month',
      data: [120, 135, 150, 165, 180, 195, 210],
    },
    {
      title: 'Avg Resolution Time',
      value: `${escalationStats.averageResolutionTime} min`,
      trend: 'down',
      trendValue: '-2 min',
      interval: 'this month',
      data: [20, 19, 18, 17, 16, 15, 14],
    },
  ] as const;

  const handleCreateRule = () => {
    setCreateDialogOpen(true);
  };

  const handleEditRule = (rule: EscalationRule) => {
    setSelectedRule(rule);
    setEditDialogOpen(true);
  };

  const handleToggleRule = (rule: EscalationRule) => {
    const updatedRules = rules.map(r => 
      r.id === rule.id ? { ...r, isActive: !r.isActive } : r
    );
    setRules(updatedRules);
    setSnackbar({
      open: true,
      message: `Escalation rule "${rule.name}" ${rule.isActive ? 'deactivated' : 'activated'}`,
      severity: 'success',
    });
  };

  const handleDeleteRule = (rule: EscalationRule) => {
    const updatedRules = rules.filter(r => r.id !== rule.id);
    setRules(updatedRules);
    setSnackbar({
      open: true,
      message: `Escalation rule "${rule.name}" deleted`,
      severity: 'success',
    });
  };

  const handleCopyRule = (rule: EscalationRule) => {
    setSnackbar({
      open: true,
      message: `Escalation rule "${rule.name}" copied`,
      severity: 'success',
    });
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'sentiment':
        return <SupportIcon />;
      case 'complexity':
        return <SupportIcon />;
      case 'keyword':
        return <SupportIcon />;
      case 'timeout':
        return <ScheduleIcon />;
      case 'manual':
        return <PersonIcon />;
      case 'priority':
        return <PriorityHighIcon />;
      default:
        return <SupportIcon />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'sentiment':
        return 'error';
      case 'complexity':
        return 'warning';
      case 'keyword':
        return 'info';
      case 'timeout':
        return 'secondary';
      case 'manual':
        return 'primary';
      case 'priority':
        return 'error';
      default:
        return 'default';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'low':
        return 'success';
      case 'medium':
        return 'warning';
      case 'high':
        return 'error';
      case 'urgent':
        return 'error';
      default:
        return 'default';
    }
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Human Escalation
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Define clear pathways to seamlessly hand off conversations to human agents when queries are too complex or sensitive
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
          Escalation Rules
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleCreateRule}
        >
          Create Escalation Rule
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
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, flexWrap: 'wrap' }}>
                      <Chip
                        label={escalationTypes.find(t => t.id === rule.type)?.name}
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
                      <Chip
                        label={rule.escalationConfig.priority}
                        size="small"
                        color={getPriorityColor(rule.escalationConfig.priority)}
                        variant="filled"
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

                {/* Escalation Target */}
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Escalation Target:
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {rule.escalationConfig.targetType === 'agent' ? (
                      <PersonIcon fontSize="small" />
                    ) : (
                      <GroupIcon fontSize="small" />
                    )}
                    <Typography variant="body2" color="text.secondary">
                      {rule.escalationConfig.targetName}
                    </Typography>
                    <Chip
                      label={rule.escalationConfig.targetType}
                      size="small"
                      variant="outlined"
                    />
                  </Box>
                </Box>

                {/* Conditions */}
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Trigger Conditions:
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

                {/* Configuration */}
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Configuration:
                  </Typography>
                  <Stack spacing={1}>
                    <Typography variant="caption" color="text.secondary">
                      • Auto-assign: {rule.escalationConfig.autoAssign ? 'Yes' : 'No'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      • Notify manager: {rule.escalationConfig.notifyManager ? 'Yes' : 'No'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      • Timeout: {rule.escalationConfig.timeoutMinutes} minutes
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      • Fallback: {rule.escalationConfig.fallbackAction}
                    </Typography>
                  </Stack>
                </Box>

                <Divider sx={{ my: 2 }} />

                {/* Footer */}
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Escalations: {rule.escalationCount}
                    </Typography>
                    <Typography variant="caption" display="block" color="text.secondary">
                      Avg Resolution: {rule.averageResolutionTime} min
                    </Typography>
                    <Typography variant="caption" display="block" color="text.secondary">
                      Satisfaction: {rule.satisfactionScore}/5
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
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          Create Escalation Rule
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
                <InputLabel>Escalation Type</InputLabel>
                <Select label="Escalation Type">
                  {escalationTypes.map((type) => (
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
                Escalation Configuration
              </Typography>
              <Stack spacing={2}>
                <FormControl fullWidth>
                  <InputLabel>Target Type</InputLabel>
                  <Select label="Target Type">
                    {targetTypes.map((type) => (
                      <MenuItem key={type.value} value={type.value}>
                        {type.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <FormControl fullWidth>
                  <InputLabel>Priority Level</InputLabel>
                  <Select label="Priority Level">
                    {priorityLevels.map((level) => (
                      <MenuItem key={level.value} value={level.value}>
                        {level.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField
                  label="Timeout (minutes)"
                  type="number"
                  defaultValue={10}
                  fullWidth
                />
                <FormControlLabel
                  control={<Switch defaultChecked />}
                  label="Auto-assign to agent"
                />
                <FormControlLabel
                  control={<Switch />}
                  label="Notify manager"
                />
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