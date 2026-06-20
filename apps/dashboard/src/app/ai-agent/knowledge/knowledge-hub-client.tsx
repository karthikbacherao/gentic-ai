// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import InputAdornment from '@mui/material/InputAdornment';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import AddIcon from '@mui/icons-material/Add';
import ViewListIcon from '@mui/icons-material/ViewList';
import ViewModuleIcon from '@mui/icons-material/ViewModule';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import RefreshIcon from '@mui/icons-material/Refresh';
import { useRouter } from 'next/navigation';

import { StatCard, KnowledgeSourceCard } from '@repo/ui/dashboard/ai-agent';

const knowledgeSourceCategories = [
  'All Types',
  'Website',
  'Document',
  'Database',
  'API',
  'CRM',
  'Knowledge Base',
];

const knowledgeSourceStatuses = ['All Status', 'Active', 'Syncing', 'Error', 'Inactive'];
import { CollectionPicker } from './collection-picker';
import { CollectionManager } from './collection-manager';
import {
  computeKnowledgeStats,
  mapBindingToKnowledgeSource,
} from '@/lib/gentic/knowledge/map-sources';
import { useKnowledgeOps } from '@/lib/gentic/knowledge/use-knowledge-ops';
import KnowledgeQueryTracesPanel from './knowledge-query-traces-panel';
import { KnowledgeHubSkeleton } from '@/lib/ui/loading-states';

export default function KnowledgeHubClient() {
  const router = useRouter();
  const ops = useKnowledgeOps();
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState('All Types');
  const [selectedStatus, setSelectedStatus] = React.useState('All Status');
  const [viewMode, setViewMode] = React.useState<'grid' | 'list'>('grid');

  const sources = React.useMemo(
    () =>
      ops.bindings.map((b) =>
        mapBindingToKnowledgeSource(b, ops.collections, ops.runningBindingIds),
      ),
    [ops.bindings, ops.collections, ops.runningBindingIds],
  );

  const stats = computeKnowledgeStats(ops.bindings, ops.collections);

  const statsData = [
    {
      title: 'Total Sources',
      value: stats.totalSources.toString(),
      interval: 'All time',
      trend: 'up' as const,
      trendValue: '—',
      data: Array.from({ length: 30 }, () => Math.max(0, stats.totalSources)),
      color: '#1976d2',
    },
    {
      title: 'Active Sources',
      value: stats.activeSources.toString(),
      interval: 'Currently',
      trend: 'up' as const,
      trendValue: '—',
      data: Array.from({ length: 30 }, () => Math.max(0, stats.activeSources)),
      color: '#2e7d32',
    },
    {
      title: 'Total Documents',
      value: stats.totalDocuments.toLocaleString(),
      interval: 'Indexed',
      trend: 'up' as const,
      trendValue: '—',
      data: Array.from({ length: 30 }, () => Math.max(0, stats.totalDocuments)),
      color: '#ed6c02',
    },
    {
      title: 'Sync Success Rate',
      value: `${stats.syncSuccessRate}%`,
      interval: 'Sources',
      trend: 'up' as const,
      trendValue: '—',
      data: Array.from({ length: 30 }, () => stats.syncSuccessRate),
      color: '#9c27b0',
    },
  ];

  const filteredSources = sources.filter((source) => {
    const matchesSearch =
      source.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      source.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      source.tags.some((tag) => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory =
      selectedCategory === 'All Types' ||
      source.type === selectedCategory.toLowerCase().replace(' ', '-');
    const matchesStatus =
      selectedStatus === 'All Status' || source.status === selectedStatus.toLowerCase();
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleSync = async (bindingId: string) => {
    const binding = ops.bindings.find((b) => b.id === bindingId);
    if (binding) await ops.syncBinding(binding);
  };

  if (ops.authLoading || ops.loading) {
    return <KnowledgeHubSkeleton />;
  }

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Typography component="h2" variant="h6" sx={{ mb: 2 }}>
        Knowledge Source Management
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack spacing={2}>
            <CollectionPicker
              collections={ops.collections}
              collectionId={ops.collectionId}
              onChange={ops.setCollectionId}
              disabled={ops.submitting}
            />
            <CollectionManager
              collections={ops.collections}
              selectedCollectionId={ops.collectionId}
              disabled={ops.submitting}
              onCreate={ops.createCollection}
              onUpdate={ops.updateCollection}
              onArchive={ops.archiveCollection}
            />
          </Stack>
        </CardContent>
      </Card>

      <Grid container spacing={2} sx={{ mb: 4 }}>
        {statsData.map((stat, index) => (
          <Grid key={index} size={{ xs: 12, sm: 6, lg: 3 }}>
            <StatCard {...stat} />
          </Grid>
        ))}
      </Grid>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems="center">
            <Box sx={{ flex: 1, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <TextField
                size="small"
                placeholder="Search knowledge sources..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                }}
                sx={{ minWidth: 200 }}
              />
              <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel>Type</InputLabel>
                <Select
                  value={selectedCategory}
                  label="Type"
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  {knowledgeSourceCategories.map((category) => (
                    <MenuItem key={category} value={category}>
                      {category}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel>Status</InputLabel>
                <Select
                  value={selectedStatus}
                  label="Status"
                  onChange={(e) => setSelectedStatus(e.target.value)}
                >
                  {knowledgeSourceStatuses.map((status) => (
                    <MenuItem key={status} value={status}>
                      {status}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <ToggleButtonGroup
                value={viewMode}
                exclusive
                onChange={(_, newMode) => newMode && setViewMode(newMode)}
                size="small"
              >
                <ToggleButton value="grid">
                  <ViewModuleIcon />
                </ToggleButton>
                <ToggleButton value="list">
                  <ViewListIcon />
                </ToggleButton>
              </ToggleButtonGroup>
              <Button
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={() => void ops.refresh()}
                disabled={ops.submitting}
              >
                Refresh
              </Button>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => router.push('/knowledge/website')}
              >
                Add Source
              </Button>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Showing {filteredSources.length} of {sources.length} knowledge sources
        </Typography>
        <Chip
          icon={<FilterListIcon />}
          label={`${filteredSources.length} results`}
          variant="outlined"
          size="small"
        />
      </Box>

      {filteredSources.length > 0 ? (
        <Grid container spacing={3}>
          {filteredSources.map((source) => (
            <Grid
              key={source.id}
              size={{
                xs: 12,
                sm: viewMode === 'grid' ? 6 : 12,
                lg: viewMode === 'grid' ? 4 : 12,
              }}
            >
              <KnowledgeSourceCard
                {...source}
                onEdit={() =>
                  router.push(
                    source.type === 'website' ? '/knowledge/website' : '/knowledge/documents',
                  )
                }
                onView={() =>
                  router.push(
                    source.type === 'website' ? '/knowledge/website' : '/knowledge/documents',
                  )
                }
                onSettings={() => router.push('/settings')}
                onSync={(id) => void handleSync(id)}
              />
            </Grid>
          ))}
        </Grid>
      ) : (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
              No knowledge sources found
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Add a website crawl or upload documents to populate your knowledge collections.
            </Typography>
            <Stack direction="row" spacing={2} justifyContent="center">
              <Button variant="contained" onClick={() => router.push('/knowledge/website')}>
                Add Website
              </Button>
              <Button variant="outlined" onClick={() => router.push('/knowledge/documents')}>
                Upload Documents
              </Button>
            </Stack>
          </CardContent>
        </Card>
      )}

      <KnowledgeQueryTracesPanel />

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
