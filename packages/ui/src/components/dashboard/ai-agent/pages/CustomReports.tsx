// @ts-nocheck
'use client';
import React from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  Stack,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  IconButton,
  Tooltip,
  Divider,
  Switch,
  FormControlLabel,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  Download,
  Share,
  Schedule,
  Visibility,
  BarChart,
  PieChart,
  ShowChart,
  TableChart,
  Description,
  Settings,
  Save,
  Close,
  Refresh,
  FilterList,
  DateRange,
  People,
  TrendingUp,
  Assessment,
} from '@mui/icons-material';
import StatCard from '../components/StatCard';
import { analyticsData, type AnalyticsData } from './demo-data/analyticsData';
import { mergeAnalyticsData, type ShellPageProps } from './shell-page-props';

export type CustomReportsProps = ShellPageProps & {
  data?: Partial<AnalyticsData>;
  summaryNote?: string;
};

export default function CustomReports({
  title = 'Custom Reports',
  subtitle = 'Build and export cross-surface analytics reports',
  data: dataOverride,
  summaryNote,
}: CustomReportsProps = {}) {
  const analytics = mergeAnalyticsData(analyticsData, dataOverride);
  const [createDialogOpen, setCreateDialogOpen] = React.useState(false);
  const [selectedReport, setSelectedReport] = React.useState<any>(null);
  const [reportName, setReportName] = React.useState('');
  const [reportType, setReportType] = React.useState('');
  const [selectedMetrics, setSelectedMetrics] = React.useState<string[]>([]);
  const [timeRange, setTimeRange] = React.useState('30d');

  const reportTemplates = [
    {
      id: 'template-1',
      name: 'Performance Overview',
      description: 'Comprehensive performance metrics and trends',
      type: 'Dashboard',
      metrics: ['conversations', 'response_time', 'satisfaction', 'resolution_rate'],
      lastRun: '2024-01-15',
      schedule: 'Weekly',
    },
    {
      id: 'template-2',
      name: 'Lead Generation Report',
      description: 'Lead metrics and conversion analysis',
      type: 'Analytics',
      metrics: ['leads', 'conversion_rate', 'lead_sources', 'pipeline'],
      lastRun: '2024-01-14',
      schedule: 'Daily',
    },
    {
      id: 'template-3',
      name: 'Agent Performance',
      description: 'Individual agent performance metrics',
      type: 'Performance',
      metrics: ['agent_conversations', 'agent_satisfaction', 'agent_resolution'],
      lastRun: '2024-01-13',
      schedule: 'Weekly',
    },
  ];

  const customReports = [
    {
      id: 'report-1',
      name: 'Monthly Performance Summary',
      description: 'Monthly performance overview for stakeholders',
      type: 'Custom',
      createdBy: 'John Smith',
      lastModified: '2024-01-15',
      schedule: 'Monthly',
      status: 'Active',
    },
    {
      id: 'report-2',
      name: 'Weekly Lead Analysis',
      description: 'Weekly lead generation and conversion report',
      type: 'Custom',
      createdBy: 'Sarah Johnson',
      lastModified: '2024-01-14',
      schedule: 'Weekly',
      status: 'Active',
    },
    {
      id: 'report-3',
      name: 'Customer Satisfaction Trends',
      description: 'Customer satisfaction trends and insights',
      type: 'Custom',
      createdBy: 'Mike Davis',
      lastModified: '2024-01-13',
      schedule: 'Daily',
      status: 'Draft',
    },
  ];

  const availableMetrics = [
    { id: 'conversations', name: 'Total Conversations', category: 'Volume' },
    { id: 'response_time', name: 'Average Response Time', category: 'Performance' },
    { id: 'satisfaction', name: 'Customer Satisfaction', category: 'Quality' },
    { id: 'resolution_rate', name: 'Resolution Rate', category: 'Performance' },
    { id: 'leads', name: 'Lead Generation', category: 'Sales' },
    { id: 'conversion_rate', name: 'Conversion Rate', category: 'Sales' },
    { id: 'lead_sources', name: 'Lead Sources', category: 'Sales' },
    { id: 'pipeline', name: 'Sales Pipeline', category: 'Sales' },
    { id: 'agent_conversations', name: 'Agent Conversations', category: 'Performance' },
    { id: 'agent_satisfaction', name: 'Agent Satisfaction', category: 'Quality' },
    { id: 'agent_resolution', name: 'Agent Resolution Rate', category: 'Performance' },
  ];

  const handleCreateReport = () => {
    setCreateDialogOpen(true);
  };

  const handleSaveReport = () => {
    // Save report logic here
    setCreateDialogOpen(false);
    setReportName('');
    setReportType('');
    setSelectedMetrics([]);
  };

  const handleMetricToggle = (metricId: string) => {
    setSelectedMetrics(prev => 
      prev.includes(metricId) 
        ? prev.filter(id => id !== metricId)
        : [...prev, metricId]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active': return 'success';
      case 'Draft': return 'warning';
      case 'Inactive': return 'default';
      default: return 'default';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'Dashboard': return <BarChart />;
      case 'Analytics': return <ShowChart />;
      case 'Performance': return <TrendingUp />;
      case 'Custom': return <Assessment />;
      default: return <Description />;
    }
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Custom Reports
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          Create, manage, and schedule custom reports and analytics
        </Typography>
        
        <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={handleCreateReport}
          >
            Create Report
          </Button>
          
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Time Range</InputLabel>
            <Select
              value={timeRange}
              label="Time Range"
              onChange={(e) => setTimeRange(e.target.value)}
            >
              <MenuItem value="7d">Last 7 days</MenuItem>
              <MenuItem value="30d">Last 30 days</MenuItem>
              <MenuItem value="90d">Last 90 days</MenuItem>
              <MenuItem value="1y">Last year</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </Box>

      {/* Report Templates */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          Report Templates
        </Typography>
        <Grid container spacing={3}>
          {reportTemplates.map((template) => (
            <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={template.id}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {getTypeIcon(template.type)}
                      <Typography variant="h6">{template.name}</Typography>
                    </Box>
                    <Chip label={template.type} size="small" />
                  </Box>
                  
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {template.description}
                  </Typography>
                  
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="caption" color="text.secondary">
                      Metrics: {template.metrics.length}
                    </Typography>
                  </Box>
                  
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="caption" color="text.secondary">
                      Last run: {template.lastRun}
                    </Typography>
                    <Chip label={template.schedule} size="small" variant="outlined" />
                  </Box>
                  
                  <Stack direction="row" spacing={1}>
                    <Button size="small" variant="outlined" startIcon={<Add />}>
                      Use Template
                    </Button>
                    <Button size="small" variant="outlined" startIcon={<Visibility />}>
                      Preview
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Custom Reports */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          Your Reports
        </Typography>
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Report Name</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Created By</TableCell>
                <TableCell>Last Modified</TableCell>
                <TableCell>Schedule</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {customReports.map((report) => (
                <TableRow key={report.id}>
                  <TableCell>
                    <Box>
                      <Typography variant="body2" fontWeight="medium">
                        {report.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {report.description}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {getTypeIcon(report.type)}
                      <Typography variant="body2">{report.type}</Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{report.createdBy}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{report.lastModified}</Typography>
                  </TableCell>
                  <TableCell>
                    <Chip label={report.schedule} size="small" variant="outlined" />
                  </TableCell>
                  <TableCell>
                    <Chip 
                      label={report.status} 
                      size="small" 
                      color={getStatusColor(report.status) as any}
                    />
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1}>
                      <Tooltip title="Edit">
                        <IconButton size="small">
                          <Edit />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Download">
                        <IconButton size="small">
                          <Download />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Share">
                        <IconButton size="small">
                          <Share />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Schedule">
                        <IconButton size="small">
                          <Schedule />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" color="error">
                          <Delete />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      {/* Create Report Dialog */}
      <Dialog 
        open={createDialogOpen} 
        onClose={() => setCreateDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">Create Custom Report</Typography>
            <IconButton onClick={() => setCreateDialogOpen(false)}>
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Report Name"
                value={reportName}
                onChange={(e) => setReportName(e.target.value)}
                placeholder="Enter report name"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Report Type</InputLabel>
                <Select
                  value={reportType}
                  label="Report Type"
                  onChange={(e) => setReportType(e.target.value)}
                >
                  <MenuItem value="dashboard">Dashboard</MenuItem>
                  <MenuItem value="analytics">Analytics</MenuItem>
                  <MenuItem value="performance">Performance</MenuItem>
                  <MenuItem value="custom">Custom</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Description"
                multiline
                rows={3}
                placeholder="Describe your report"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Typography variant="h6" gutterBottom>
                Select Metrics
              </Typography>
              <Box sx={{ maxHeight: 300, overflow: 'auto' }}>
                <List>
                  {availableMetrics.map((metric) => (
                    <ListItem key={metric.id} dense>
                      <ListItemIcon>
                        <Switch
                          checked={selectedMetrics.includes(metric.id)}
                          onChange={() => handleMetricToggle(metric.id)}
                          size="small"
                        />
                      </ListItemIcon>
                      <ListItemText
                        primary={metric.name}
                        secondary={metric.category}
                      />
                    </ListItem>
                  ))}
                </List>
              </Box>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Schedule</InputLabel>
                <Select
                  defaultValue=""
                  label="Schedule"
                >
                  <MenuItem value="manual">Manual</MenuItem>
                  <MenuItem value="daily">Daily</MenuItem>
                  <MenuItem value="weekly">Weekly</MenuItem>
                  <MenuItem value="monthly">Monthly</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Format</InputLabel>
                <Select
                  defaultValue="pdf"
                  label="Format"
                >
                  <MenuItem value="pdf">PDF</MenuItem>
                  <MenuItem value="excel">Excel</MenuItem>
                  <MenuItem value="csv">CSV</MenuItem>
                  <MenuItem value="json">JSON</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>
            Cancel
          </Button>
          <Button 
            variant="contained" 
            onClick={handleSaveReport}
            startIcon={<Save />}
          >
            Create Report
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
} 