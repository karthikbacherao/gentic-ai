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
import TextField from '@mui/material/TextField';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Switch from '@mui/material/Switch';
import LinearProgress from '@mui/material/LinearProgress';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import RefreshIcon from '@mui/icons-material/Refresh';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import ErrorIcon from '@mui/icons-material/Error';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SyncIcon from '@mui/icons-material/Sync';
import { useWebsiteAgentContext } from '../context/WebsiteAgentContext';
import StatCard from '../components/StatCard';
import { websiteCrawlStats, websiteCrawls, syncFrequencies, crawlDepths, WebsiteCrawl } from './demo-data/websiteCrawlingData';

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'active':
      return <CheckCircleIcon color="success" />;
    case 'syncing':
      return <SyncIcon color="primary" />;
    case 'error':
      return <ErrorIcon color="error" />;
    case 'inactive':
      return <PauseIcon color="disabled" />;
    default:
      return <CheckCircleIcon />;
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'active':
      return 'success';
    case 'syncing':
      return 'primary';
    case 'error':
      return 'error';
    case 'inactive':
      return 'default';
    default:
      return 'default';
  }
};

export default function WebsiteCrawling() {
  const { setSelectedPage } = useWebsiteAgentContext();
  const [addDialogOpen, setAddDialogOpen] = React.useState(false);
  const [editDialogOpen, setEditDialogOpen] = React.useState(false);
  const [selectedWebsite, setSelectedWebsite] = React.useState<WebsiteCrawl | null>(null);
  const [snackbar, setSnackbar] = React.useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'info',
  });

  const handleAddWebsite = () => {
    setAddDialogOpen(true);
  };

  const handleEditWebsite = (website: WebsiteCrawl) => {
    setSelectedWebsite(website);
    setEditDialogOpen(true);
  };

  const handleDeleteWebsite = (website: WebsiteCrawl) => {
    setSnackbar({
      open: true,
      message: `Website "${website.name}" removed`,
      severity: 'success',
    });
  };

  const handleSyncWebsite = (website: WebsiteCrawl) => {
    setSnackbar({
      open: true,
      message: `Syncing "${website.name}"...`,
      severity: 'info',
    });
  };

  const handleToggleWebsite = (website: WebsiteCrawl) => {
    const newStatus = website.status === 'active' ? 'inactive' : 'active';
    setSnackbar({
      open: true,
      message: `Website "${website.name}" ${newStatus === 'active' ? 'activated' : 'deactivated'}`,
      severity: 'success',
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const formatFileSize = (bytes: number) => {
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  const stats = [
    {
      title: 'Total Websites',
      value: websiteCrawlStats.totalWebsites.toString(),
      trend: 'up',
      trendValue: '+2',
      interval: 'this month',
      data: [6, 7, 8, 8, 8, 8, 8],
    },
    {
      title: 'Active Websites',
      value: websiteCrawlStats.activeWebsites.toString(),
      trend: 'up',
      trendValue: '+1',
      interval: 'this month',
      data: [4, 5, 5, 6, 6, 6, 6],
    },
    {
      title: 'Total Pages',
      value: websiteCrawlStats.totalPages.toLocaleString(),
      trend: 'up',
      trendValue: '+156',
      interval: 'this month',
      data: [1000, 1100, 1150, 1200, 1220, 1240, 1247],
    },
    {
      title: 'Sync Errors',
      value: websiteCrawlStats.syncErrors.toString(),
      trend: 'down',
      trendValue: '-1',
      interval: 'this week',
      data: [3, 2, 2, 1, 1, 1, 1],
    },
  ] as const;

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Website Crawling
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Connect and manage websites for automatic content crawling and synchronization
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
      <Box sx={{ mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAddWebsite}
        >
          Add Website
        </Button>
        
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={() => setSnackbar({ open: true, message: 'Refreshing all websites...', severity: 'info' })}
        >
          Refresh All
        </Button>

        <Typography variant="body2" color="text.secondary" sx={{ ml: 'auto' }}>
          Last sync: {formatDate(websiteCrawlStats.lastSync)}
        </Typography>
      </Box>

      {/* Websites Table */}
      <TableContainer component={Paper} sx={{ mb: 3 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Website</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Pages</TableCell>
              <TableCell>Last Sync</TableCell>
              <TableCell>Next Sync</TableCell>
              <TableCell>Frequency</TableCell>
              <TableCell>Depth</TableCell>
              <TableCell>Options</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {websiteCrawls.map((website) => (
              <TableRow key={website.id} hover>
                <TableCell>
                  <Box>
                    <Typography variant="subtitle2" gutterBottom>
                      {website.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {website.url}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {getStatusIcon(website.status)}
                    <Chip
                      label={website.status}
                      size="small"
                      color={getStatusColor(website.status)}
                      variant="outlined"
                    />
                  </Box>
                  {website.status === 'syncing' && website.syncProgress && (
                    <Box sx={{ mt: 1 }}>
                      <LinearProgress
                        variant="determinate"
                        value={website.syncProgress}
                      />
                      <Typography variant="caption" color="text.secondary">
                        {website.syncProgress}%
                      </Typography>
                    </Box>
                  )}
                  {website.status === 'error' && website.errorMessage && (
                    <Typography variant="caption" color="error" display="block">
                      {website.errorMessage}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {website.pagesCrawled.toLocaleString()}
                  </Typography>
                  {website.totalPages > website.pagesCrawled && (
                    <Typography variant="caption" color="text.secondary">
                      of {website.totalPages.toLocaleString()}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {formatDate(website.lastSync)}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {formatDate(website.nextSync)}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip
                    label={website.syncFrequency}
                    size="small"
                    variant="outlined"
                  />
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    Level {website.depth}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                    <Chip
                      label={website.includeImages ? 'Images' : 'No Images'}
                      size="small"
                      variant="outlined"
                      color={website.includeImages ? 'primary' : 'default'}
                    />
                    <Chip
                      label={website.includePdfs ? 'PDFs' : 'No PDFs'}
                      size="small"
                      variant="outlined"
                      color={website.includePdfs ? 'primary' : 'default'}
                    />
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Tooltip title="Edit website">
                      <IconButton
                        size="small"
                        onClick={() => handleEditWebsite(website)}
                      >
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={website.status === 'active' ? 'Pause' : 'Activate'}>
                      <IconButton
                        size="small"
                        onClick={() => handleToggleWebsite(website)}
                        color={website.status === 'active' ? 'warning' : 'success'}
                      >
                        {website.status === 'active' ? <PauseIcon /> : <PlayArrowIcon />}
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Sync now">
                      <IconButton
                        size="small"
                        onClick={() => handleSyncWebsite(website)}
                        disabled={website.status === 'syncing'}
                      >
                        <RefreshIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete website">
                      <IconButton
                        size="small"
                        onClick={() => handleDeleteWebsite(website)}
                        color="error"
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add Website Dialog */}
      <Dialog open={addDialogOpen} onClose={() => setAddDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Add Website</DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Website Name"
                placeholder="e.g., Company Website"
                required
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Website URL"
                placeholder="https://example.com"
                required
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Sync Frequency</InputLabel>
                <Select label="Sync Frequency" defaultValue="Daily">
                  {syncFrequencies.map((frequency) => (
                    <MenuItem key={frequency} value={frequency}>
                      {frequency}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Crawl Depth</InputLabel>
                <Select label="Crawl Depth" defaultValue={3}>
                  {crawlDepths.map((depth) => (
                    <MenuItem key={depth} value={depth}>
                      Level {depth}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <FormControlLabel
                  control={<Checkbox defaultChecked />}
                  label="Include Images"
                />
                <FormControlLabel
                  control={<Checkbox />}
                  label="Include PDFs"
                />
                <FormControlLabel
                  control={<Switch defaultChecked />}
                  label="Active"
                />
              </Box>
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Custom CSS Selectors (optional)"
                placeholder=".content, .main, #article"
                multiline
                rows={2}
                helperText="Specify CSS selectors to target specific content areas"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddDialogOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              setAddDialogOpen(false);
              setSnackbar({
                open: true,
                message: 'Website added successfully',
                severity: 'success',
              });
            }}
            variant="contained"
          >
            Add Website
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Website Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Edit Website</DialogTitle>
        <DialogContent>
          {selectedWebsite && (
            <Grid container spacing={3} sx={{ mt: 1 }}>
                                                     <Grid size={{ xs: 12, sm: 6 }}>
               <TextField
                 fullWidth
                 label="Website Name"
                 defaultValue={selectedWebsite.name}
                 required
               />
             </Grid>
             <Grid size={{ xs: 12, sm: 6 }}>
               <TextField
                 fullWidth
                 label="Website URL"
                 defaultValue={selectedWebsite.url}
                 required
               />
             </Grid>
             <Grid size={{ xs: 12, sm: 6 }}>
               <FormControl fullWidth>
                 <InputLabel>Sync Frequency</InputLabel>
                 <Select label="Sync Frequency" defaultValue={selectedWebsite.syncFrequency}>
                   {syncFrequencies.map((frequency) => (
                     <MenuItem key={frequency} value={frequency}>
                       {frequency}
                     </MenuItem>
                   ))}
                 </Select>
               </FormControl>
             </Grid>
             <Grid size={{ xs: 12, sm: 6 }}>
               <FormControl fullWidth>
                 <InputLabel>Crawl Depth</InputLabel>
                 <Select label="Crawl Depth" defaultValue={selectedWebsite.depth}>
                   {crawlDepths.map((depth) => (
                     <MenuItem key={depth} value={depth}>
                       Level {depth}
                     </MenuItem>
                   ))}
                 </Select>
               </FormControl>
             </Grid>
             <Grid size={{ xs: 12 }}>
               <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                 <FormControlLabel
                   control={<Checkbox defaultChecked={selectedWebsite.includeImages} />}
                   label="Include Images"
                 />
                 <FormControlLabel
                   control={<Checkbox defaultChecked={selectedWebsite.includePdfs} />}
                   label="Include PDFs"
                 />
                 <FormControlLabel
                   control={<Switch defaultChecked={selectedWebsite.status === 'active'} />}
                   label="Active"
                 />
               </Box>
             </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              setEditDialogOpen(false);
              setSnackbar({
                open: true,
                message: 'Website updated successfully',
                severity: 'success',
              });
            }}
            variant="contained"
          >
            Update Website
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