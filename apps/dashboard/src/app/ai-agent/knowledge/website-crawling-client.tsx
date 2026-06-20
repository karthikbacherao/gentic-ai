// @ts-nocheck
'use client';

import * as React from 'react';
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
import LinearProgress from '@mui/material/LinearProgress';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import ErrorIcon from '@mui/icons-material/Error';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SyncIcon from '@mui/icons-material/Sync';
import PauseIcon from '@mui/icons-material/Pause';
import { StatCard } from '@repo/ui/dashboard/ai-agent';

const syncFrequencies = ['On demand', 'Hourly', 'Daily', 'Weekly', 'Monthly'];
const crawlDepths = [1, 2, 3, 4, 5];
import { CollectionPicker } from './collection-picker';
import { computeWebsiteStats, mapBindingToWebsiteCrawl } from '@/lib/gentic/knowledge/map-sources';
import { useKnowledgeOps } from '@/lib/gentic/knowledge/use-knowledge-ops';
import { KnowledgeHubSkeleton } from '@/lib/ui/loading-states';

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
    default:
      return 'default';
  }
};

export default function WebsiteCrawlingClient() {
  const ops = useKnowledgeOps();
  const [addDialogOpen, setAddDialogOpen] = React.useState(false);
  const [siteUrl, setSiteUrl] = React.useState('');
  const [siteName, setSiteName] = React.useState('');
  const [crawlMode, setCrawlMode] = React.useState<'BASIC' | 'SITEMAP' | 'FULL_SITE'>('BASIC');

  const websiteBindings = React.useMemo(
    () => ops.bindings.filter((b) => b.sourceType.toUpperCase().includes('WEBSITE')),
    [ops.bindings],
  );

  const websites = React.useMemo(
    () => websiteBindings.map((b) => mapBindingToWebsiteCrawl(b, ops.jobs, ops.jobProgress)),
    [websiteBindings, ops.jobs, ops.jobProgress],
  );

  const crawlStats = computeWebsiteStats(websites);

  const stats = [
    {
      title: 'Total Websites',
      value: crawlStats.totalWebsites.toString(),
      trend: 'up',
      trendValue: '—',
      interval: 'indexed',
      data: Array.from({ length: 7 }, () => crawlStats.totalWebsites),
    },
    {
      title: 'Active Websites',
      value: crawlStats.activeWebsites.toString(),
      trend: 'up',
      trendValue: '—',
      interval: 'indexed',
      data: Array.from({ length: 7 }, () => crawlStats.activeWebsites),
    },
    {
      title: 'Total Pages',
      value: crawlStats.totalPages.toLocaleString(),
      trend: 'up',
      trendValue: '—',
      interval: 'crawled',
      data: Array.from({ length: 7 }, () => crawlStats.totalPages),
    },
    {
      title: 'Sync Errors',
      value: crawlStats.syncErrors.toString(),
      trend: 'down',
      trendValue: '—',
      interval: 'recent',
      data: Array.from({ length: 7 }, () => crawlStats.syncErrors),
    },
  ] as const;

  const formatDate = (dateString: string) => {
    const d = new Date(dateString);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
  };

  const handleAddWebsite = async () => {
    const url = siteUrl.trim();
    if (!url) return;
    const ok = await ops.startCrawl({ siteRootUrl: url, crawlMode });
    if (ok) {
      setAddDialogOpen(false);
      setSiteUrl('');
      setSiteName('');
    }
  };

  const handleSyncAll = async () => {
    for (const binding of websiteBindings) {
      await ops.syncBinding(binding);
    }
  };

  if (ops.authLoading || ops.loading) {
    return <KnowledgeHubSkeleton />;
  }

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Website Crawling
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Connect and manage websites for automatic content crawling and synchronization
        </Typography>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <CollectionPicker
            collections={ops.collections}
            collectionId={ops.collectionId}
            onChange={ops.setCollectionId}
            disabled={ops.submitting}
          />
        </CardContent>
      </Card>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        {stats.map((stat, index) => (
          <Grid key={index} size={{ xs: 12, sm: 6, lg: 3 }}>
            <StatCard {...stat} data={[...stat.data]} />
          </Grid>
        ))}
      </Grid>

      <Box sx={{ mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAddDialogOpen(true)}>
          Add Website
        </Button>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={() => void handleSyncAll()}
          disabled={ops.submitting || websiteBindings.length === 0}
        >
          Sync All
        </Button>
        <Button variant="text" onClick={() => void ops.refresh()} disabled={ops.submitting}>
          Reload
        </Button>
      </Box>

      <TableContainer component={Paper} sx={{ mb: 3 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Website</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Pages</TableCell>
              <TableCell>Last Sync</TableCell>
              <TableCell>Crawl mode</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {websites.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                  <Typography color="text.secondary">
                    No websites yet. Add a site URL to start crawling.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              websites.map((website) => {
                const binding = websiteBindings.find((b) => b.id === website.id);
                return (
                  <TableRow key={website.id} hover>
                    <TableCell>
                      <Typography variant="subtitle2">{website.name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {website.url}
                      </Typography>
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
                      {website.status === 'syncing' && website.syncProgress != null && (
                        <Box sx={{ mt: 1 }}>
                          <LinearProgress variant="determinate" value={website.syncProgress} />
                        </Box>
                      )}
                      {website.errorMessage ? (
                        <Typography variant="caption" color="error" display="block">
                          {website.errorMessage}
                        </Typography>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      {website.pagesCrawled.toLocaleString()}
                      {website.totalPages > website.pagesCrawled ? (
                        <Typography variant="caption" color="text.secondary" display="block">
                          of {website.totalPages.toLocaleString()}
                        </Typography>
                      ) : null}
                    </TableCell>
                    <TableCell>{formatDate(website.lastSync)}</TableCell>
                    <TableCell>
                      <Chip label={binding?.crawlMode ?? 'BASIC'} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell>
                      <Tooltip title="Sync now">
                        <IconButton
                          size="small"
                          disabled={ops.submitting || !binding}
                          onClick={() => binding && void ops.syncBinding(binding)}
                        >
                          <RefreshIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={addDialogOpen} onClose={() => setAddDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Add Website</DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Website Name (optional)"
                placeholder="e.g., Company Website"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Website URL"
                placeholder="https://example.com"
                value={siteUrl}
                onChange={(e) => setSiteUrl(e.target.value)}
                required
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Crawl mode</InputLabel>
                <Select
                  label="Crawl mode"
                  value={crawlMode}
                  onChange={(e) => setCrawlMode(e.target.value)}
                >
                  <MenuItem value="BASIC">Basic (single page)</MenuItem>
                  <MenuItem value="SITEMAP">Sitemap</MenuItem>
                  <MenuItem value="FULL_SITE">Full site</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Sync Frequency</InputLabel>
                <Select label="Sync Frequency" defaultValue="On demand" disabled>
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
                <Select label="Crawl Depth" defaultValue={3} disabled>
                  {crawlDepths.map((depth) => (
                    <MenuItem key={depth} value={depth}>
                      Level {depth}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={() => void handleAddWebsite()}
            variant="contained"
            disabled={ops.submitting || !siteUrl.trim()}
          >
            {ops.submitting ? 'Starting…' : 'Add Website'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={Boolean(ops.message)}
        autoHideDuration={6000}
        onClose={() => ops.setMessage(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        {ops.message ? (
          <Alert
            onClose={() => ops.setMessage(null)}
            severity={ops.message.type === 'info' ? 'info' : ops.message.type}
            sx={{ width: '100%' }}
          >
            {ops.message.text}
          </Alert>
        ) : undefined}
      </Snackbar>
    </Box>
  );
}
