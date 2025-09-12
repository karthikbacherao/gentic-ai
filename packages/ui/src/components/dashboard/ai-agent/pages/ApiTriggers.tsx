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
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ApiIcon from '@mui/icons-material/Api';
import HttpIcon from '@mui/icons-material/Http';
import SecurityIcon from '@mui/icons-material/Security';
import CodeIcon from '@mui/icons-material/Code';
import { useRouter } from 'next/navigation';
import StatCard from '../components/StatCard';

interface ApiTrigger {
  id: string;
  name: string;
  description: string;
  type: 'webhook' | 'rest' | 'graphql' | 'custom';
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  url: string;
  headers: Record<string, string>;
  body: string;
  authentication: AuthenticationConfig;
  triggers: TriggerCondition[];
  isActive: boolean;
  createdAt: string;
  lastUpdated: string;
  executionCount: number;
  successRate: number;
  averageResponseTime: number;
}

interface AuthenticationConfig {
  type: 'none' | 'basic' | 'bearer' | 'api_key' | 'oauth2';
  credentials: Record<string, string>;
}

interface TriggerCondition {
  field: string;
  operator: 'equals' | 'contains' | 'greater_than' | 'less_than' | 'regex';
  value: string;
  logicalOperator?: 'AND' | 'OR';
}

const apiTypes = [
  { id: 'webhook', name: 'Webhook', description: 'Simple webhook endpoint' },
  { id: 'rest', name: 'REST API', description: 'RESTful API endpoint' },
  { id: 'graphql', name: 'GraphQL', description: 'GraphQL API endpoint' },
  { id: 'custom', name: 'Custom', description: 'Custom API integration' },
];

const httpMethods = [
  { value: 'GET', label: 'GET' },
  { value: 'POST', label: 'POST' },
  { value: 'PUT', label: 'PUT' },
  { value: 'DELETE', label: 'DELETE' },
  { value: 'PATCH', label: 'PATCH' },
];

const authTypes = [
  { value: 'none', label: 'No Authentication' },
  { value: 'basic', label: 'Basic Auth' },
  { value: 'bearer', label: 'Bearer Token' },
  { value: 'api_key', label: 'API Key' },
  { value: 'oauth2', label: 'OAuth 2.0' },
];

const demoApiTriggers: ApiTrigger[] = [
  {
    id: 'api-001',
    name: 'CRM Lead Creation',
    description: 'Create new leads in Salesforce when qualified through conversation',
    type: 'rest',
    method: 'POST',
    url: 'https://api.salesforce.com/services/data/v52.0/sobjects/Lead',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer {{salesforce_token}}',
    },
    body: JSON.stringify({
      FirstName: '{{user.first_name}}',
      LastName: '{{user.last_name}}',
      Email: '{{user.email}}',
      Company: '{{user.company}}',
      LeadSource: 'Website Chat',
      Status: 'New',
    }, null, 2),
    authentication: {
      type: 'bearer',
      credentials: {
        token: '{{salesforce_token}}',
      },
    },
    triggers: [
      { field: 'intent', operator: 'contains', value: 'pricing' },
      { field: 'company_size', operator: 'greater_than', value: '50', logicalOperator: 'AND' },
    ],
    isActive: true,
    createdAt: '2024-01-10T09:00:00Z',
    lastUpdated: '2024-01-15T10:30:00Z',
    executionCount: 125,
    successRate: 92,
    averageResponseTime: 850,
  },
  {
    id: 'api-002',
    name: 'Email Notification',
    description: 'Send email notifications to support team for urgent issues',
    type: 'webhook',
    method: 'POST',
    url: 'https://api.sendgrid.com/v3/mail/send',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer {{sendgrid_api_key}}',
    },
    body: JSON.stringify({
      personalizations: [{
        to: [{ email: 'support@company.com' }],
        subject: 'Urgent Support Request - {{user.email}}',
      }],
      from: { email: 'noreply@company.com' },
      content: [{
        type: 'text/plain',
        value: 'Customer {{user.email}} has an urgent support request: {{message}}',
      }],
    }, null, 2),
    authentication: {
      type: 'bearer',
      credentials: {
        token: '{{sendgrid_api_key}}',
      },
    },
    triggers: [
      { field: 'sentiment_score', operator: 'less_than', value: '0.3' },
      { field: 'urgency_keywords', operator: 'contains', value: 'urgent', logicalOperator: 'OR' },
    ],
    isActive: true,
    createdAt: '2024-01-08T14:30:00Z',
    lastUpdated: '2024-01-14T16:45:00Z',
    executionCount: 23,
    successRate: 100,
    averageResponseTime: 1200,
  },
  {
    id: 'api-003',
    name: 'Calendar Booking',
    description: 'Create calendar appointments when users request meetings',
    type: 'rest',
    method: 'POST',
    url: 'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer {{google_calendar_token}}',
    },
    body: JSON.stringify({
      summary: 'Meeting with {{user.name}}',
      description: 'Meeting requested via website chat: {{message}}',
      start: {
        dateTime: '{{meeting_time}}',
        timeZone: '{{user_timezone}}',
      },
      end: {
        dateTime: '{{meeting_end_time}}',
        timeZone: '{{user_timezone}}',
      },
      attendees: [
        { email: '{{user.email}}' },
        { email: 'sales@company.com' },
      ],
    }, null, 2),
    authentication: {
      type: 'oauth2',
      credentials: {
        access_token: '{{google_calendar_token}}',
        refresh_token: '{{google_refresh_token}}',
      },
    },
    triggers: [
      { field: 'intent', operator: 'contains', value: 'meeting' },
      { field: 'intent', operator: 'contains', value: 'schedule', logicalOperator: 'OR' },
    ],
    isActive: true,
    createdAt: '2024-01-05T13:45:00Z',
    lastUpdated: '2024-01-12T09:15:00Z',
    executionCount: 67,
    successRate: 88,
    averageResponseTime: 950,
  },
  {
    id: 'api-004',
    name: 'Slack Notification',
    description: 'Send notifications to Slack channel for new leads',
    type: 'webhook',
    method: 'POST',
    url: 'https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXXXXXX',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text: '🎯 New lead from website chat!',
      attachments: [{
        fields: [
          { title: 'Name', value: '{{user.name}}', short: true },
          { title: 'Email', value: '{{user.email}}', short: true },
          { title: 'Company', value: '{{user.company}}', short: true },
          { title: 'Message', value: '{{message}}', short: false },
        ],
      }],
    }, null, 2),
    authentication: {
      type: 'none',
      credentials: {},
    },
    triggers: [
      { field: 'lead_score', operator: 'greater_than', value: '7' },
    ],
    isActive: false,
    createdAt: '2024-01-03T16:20:00Z',
    lastUpdated: '2024-01-11T15:30:00Z',
    executionCount: 0,
    successRate: 0,
    averageResponseTime: 0,
  },
];

export default function ApiTriggers() {
  const router = useRouter();
  const [triggers, setTriggers] = React.useState<ApiTrigger[]>(demoApiTriggers);
  const [selectedTrigger, setSelectedTrigger] = React.useState<ApiTrigger | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = React.useState(false);
  const [editDialogOpen, setEditDialogOpen] = React.useState(false);
  const [testDialogOpen, setTestDialogOpen] = React.useState(false);
  const [snackbar, setSnackbar] = React.useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'info',
  });

  const triggerStats = {
    totalTriggers: triggers.length,
    activeTriggers: triggers.filter(t => t.isActive).length,
    totalExecutions: triggers.reduce((sum, t) => sum + t.executionCount, 0),
    averageSuccessRate: Math.round(triggers.reduce((sum, t) => sum + t.successRate, 0) / triggers.length),
  };

  const stats = [
    {
      title: 'Total Triggers',
      value: triggerStats.totalTriggers.toString(),
      trend: 'up',
      trendValue: '+2',
      interval: 'this month',
      data: [8, 10, 12, 15, 18, 20, 22],
    },
    {
      title: 'Active Triggers',
      value: triggerStats.activeTriggers.toString(),
      trend: 'up',
      trendValue: '+1',
      interval: 'this month',
      data: [6, 7, 8, 9, 10, 11, 12],
    },
    {
      title: 'Total Executions',
      value: triggerStats.totalExecutions.toString(),
      trend: 'up',
      trendValue: '+35%',
      interval: 'this month',
      data: [150, 180, 210, 240, 270, 300, 330],
    },
    {
      title: 'Success Rate',
      value: `${triggerStats.averageSuccessRate}%`,
      trend: 'up',
      trendValue: '+2%',
      interval: 'this month',
      data: [85, 87, 89, 91, 93, 95, 97],
    },
  ] as const;

  const handleCreateTrigger = () => {
    setCreateDialogOpen(true);
  };

  const handleEditTrigger = (trigger: ApiTrigger) => {
    setSelectedTrigger(trigger);
    setEditDialogOpen(true);
  };

  const handleTestTrigger = (trigger: ApiTrigger) => {
    setSelectedTrigger(trigger);
    setTestDialogOpen(true);
  };

  const handleToggleTrigger = (trigger: ApiTrigger) => {
    const updatedTriggers = triggers.map(t => 
      t.id === trigger.id ? { ...t, isActive: !t.isActive } : t
    );
    setTriggers(updatedTriggers);
    setSnackbar({
      open: true,
      message: `API trigger "${trigger.name}" ${trigger.isActive ? 'deactivated' : 'activated'}`,
      severity: 'success',
    });
  };

  const handleDeleteTrigger = (trigger: ApiTrigger) => {
    const updatedTriggers = triggers.filter(t => t.id !== trigger.id);
    setTriggers(updatedTriggers);
    setSnackbar({
      open: true,
      message: `API trigger "${trigger.name}" deleted`,
      severity: 'success',
    });
  };

  const handleCopyTrigger = (trigger: ApiTrigger) => {
    setSnackbar({
      open: true,
      message: `API trigger "${trigger.name}" copied`,
      severity: 'success',
    });
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'webhook':
        return <HttpIcon />;
      case 'rest':
        return <ApiIcon />;
      case 'graphql':
        return <CodeIcon />;
      case 'custom':
        return <CodeIcon />;
      default:
        return <ApiIcon />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'webhook':
        return 'primary';
      case 'rest':
        return 'secondary';
      case 'graphql':
        return 'success';
      case 'custom':
        return 'warning';
      default:
        return 'default';
    }
  };

  const getMethodColor = (method: string) => {
    switch (method) {
      case 'GET':
        return 'success';
      case 'POST':
        return 'primary';
      case 'PUT':
        return 'warning';
      case 'DELETE':
        return 'error';
      case 'PATCH':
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
          API Triggers
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Configure external API integrations to perform actions like booking appointments or updating CRM records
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
          API Triggers
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleCreateTrigger}
        >
          Create API Trigger
        </Button>
      </Box>

      {/* Triggers List */}
      <Grid container spacing={3}>
        {triggers.map((trigger) => (
          <Grid key={trigger.id} size={{ xs: 12, lg: 6 }}>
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
                  <Chip
                    label={apiTypes.find(t => t.id === trigger.type)?.name}
                    size="small"
                    color={getTypeColor(trigger.type)}
                    variant="outlined"
                  />
                  <Chip
                    label={trigger.method}
                    size="small"
                    color={getMethodColor(trigger.method)}
                    variant="filled"
                  />
                  <Chip
                    label={trigger.authentication.type}
                    size="small"
                    color="info"
                    variant="outlined"
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={trigger.isActive}
                        onChange={() => handleToggleTrigger(trigger)}
                        size="small"
                      />
                    }
                    label={trigger.isActive ? 'Active' : 'Inactive'}
                    sx={{ ml: 1 }}
                  />
                </Box>

                {/* Description */}
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2, flexGrow: 1 }}>
                  {trigger.description}
                </Typography>

                {/* API Details */}
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    API Endpoint:
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                    {trigger.method} {trigger.url}
                  </Typography>
                </Box>

                {/* Triggers */}
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Trigger Conditions:
                  </Typography>
                  <Stack spacing={1}>
                    {trigger.triggers.map((condition, index) => (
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

                <Divider sx={{ my: 2 }} />

                {/* Footer */}
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Executions: {trigger.executionCount}
                    </Typography>
                    <Typography variant="caption" display="block" color="text.secondary">
                      Success Rate: {trigger.successRate}%
                    </Typography>
                    <Typography variant="caption" display="block" color="text.secondary">
                      Avg Response: {trigger.averageResponseTime}ms
                    </Typography>
                  </Box>
                  <Typography variant="caption" color="text.secondary">
                    Updated: {new Date(trigger.lastUpdated).toLocaleDateString()}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Create Trigger Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          Create API Trigger
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Trigger Name"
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
                <InputLabel>API Type</InputLabel>
                <Select label="API Type">
                  {apiTypes.map((type) => (
                    <MenuItem key={type.id} value={type.id}>
                      {type.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>HTTP Method</InputLabel>
                <Select label="HTTP Method">
                  {httpMethods.map((method) => (
                    <MenuItem key={method.value} value={method.value}>
                      {method.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                label="API URL"
                fullWidth
                sx={{ mb: 2 }}
                placeholder="https://api.example.com/endpoint"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="h6" gutterBottom>
                Authentication
              </Typography>
              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Auth Type</InputLabel>
                <Select label="Auth Type">
                  {authTypes.map((auth) => (
                    <MenuItem key={auth.value} value={auth.value}>
                      {auth.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              
              <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
                Request Body
              </Typography>
              <TextField
                label="Request Body (JSON)"
                multiline
                rows={6}
                fullWidth
                sx={{ mb: 2 }}
                placeholder='{"key": "value"}'
              />

              <Typography variant="h6" gutterBottom>
                Trigger Conditions
              </Typography>
              <Box sx={{ p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Add conditions to trigger this API call
                </Typography>
                <Button size="small" startIcon={<AddIcon />} sx={{ mt: 1 }}>
                  Add Condition
                </Button>
              </Box>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>
            Cancel
          </Button>
          <Button onClick={() => setCreateDialogOpen(false)} variant="contained">
            Create Trigger
          </Button>
        </DialogActions>
      </Dialog>

      {/* Test Trigger Dialog */}
      <Dialog open={testDialogOpen} onClose={() => setTestDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Test API Trigger
        </DialogTitle>
        <DialogContent>
          {selectedTrigger && (
            <Box sx={{ mt: 1 }}>
              <Typography variant="body1" gutterBottom>
                Test the "{selectedTrigger.name}" API trigger with sample data.
              </Typography>
              <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Sample Request:
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                  {selectedTrigger.method} {selectedTrigger.url}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace', mt: 1 }}>
                  Headers: {JSON.stringify(selectedTrigger.headers, null, 2)}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace', mt: 1 }}>
                  Body: {selectedTrigger.body}
                </Typography>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTestDialogOpen(false)}>
            Cancel
          </Button>
          <Button onClick={() => setTestDialogOpen(false)} variant="contained" color="success">
            Test Trigger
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