// @ts-nocheck
"use client";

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

import StatCard from '../components/StatCard';
import KnowledgeSourceCard from '../components/KnowledgeSourceCard';
import { 
  allKnowledgeSources, 
  knowledgeStats, 
  knowledgeSourceCategories, 
  knowledgeSourceStatuses 
} from './demo-data/knowledgeData';
import { useRouter } from 'next/navigation';

export default function Knowledge() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState('All Types');
  const [selectedStatus, setSelectedStatus] = React.useState('All Status');
  const [viewMode, setViewMode] = React.useState<'grid' | 'list'>('grid');
  const [snackbar, setSnackbar] = React.useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info';
  }>({ open: false, message: '', severity: 'info' });

  // Create stats data for the cards
  const statsData = [
    {
      title: 'Total Sources',
      value: knowledgeStats.totalSources.toString(),
      interval: 'All time',
      trend: 'up' as const,
      trendValue: '+12%',
      data: [5, 6, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8],
      color: '#1976d2',
    },
    {
      title: 'Active Sources',
      value: knowledgeStats.activeSources.toString(),
      interval: 'Currently',
      trend: 'up' as const,
      trendValue: '+8%',
      data: [4, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6],
      color: '#2e7d32',
    },
    {
      title: 'Total Documents',
      value: knowledgeStats.totalDocuments.toLocaleString(),
      interval: 'Last 30 days',
      trend: 'up' as const,
      trendValue: '+15%',
      data: [800, 850, 900, 950, 1000, 1050, 1100, 1150, 1200, 1250, 1300, 1250, 1200, 1150, 1100, 1050, 1000, 950, 900, 850, 800, 750, 700, 650, 600, 550, 500, 450, 400, 350],
      color: '#ed6c02',
    },
    {
      title: 'Sync Success Rate',
      value: `${knowledgeStats.syncSuccessRate}%`,
      interval: 'Last 30 days',
      trend: 'up' as const,
      trendValue: '+2%',
      data: [90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 99, 98, 97, 96, 95, 94, 93, 92, 91, 90, 89, 88, 87, 86, 85, 84, 83, 82, 81],
      color: '#9c27b0',
    },
  ];

  // Filter knowledge sources based on search and filters
  const filteredSources = allKnowledgeSources.filter(source => {
    const matchesSearch = source.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         source.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         source.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesCategory = selectedCategory === 'All Types' || 
                           source.type === selectedCategory.toLowerCase().replace(' ', '-');
    
    const matchesStatus = selectedStatus === 'All Status' || 
                         source.status === selectedStatus.toLowerCase();

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleCreateSource = () => {
    router.push('/website-agent/knowledge/documents');
  };

  const handleSourceAction = (action: string, sourceId: string) => {
    switch (action) {
      case 'edit':
        router.push('/website-agent/knowledge/documents');
        break;
      case 'view':
        router.push('/website-agent/knowledge/documents');
        break;
      case 'settings':
        router.push('/website-agent/settings');
        break;
      case 'delete':
        setSnackbar({
          open: true,
          message: 'Knowledge source deleted successfully',
          severity: 'success'
        });
        break;
      case 'sync':
        setSnackbar({
          open: true,
          message: 'Sync started for knowledge source',
          severity: 'info'
        });
        break;
    }
  };

  const handleSnackbarClose = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Typography component="h2" variant="h6" sx={{ mb: 2 }}>
        Knowledge Source Management
      </Typography>

      {/* Stats Cards */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        {statsData.map((stat, index) => (
          <Grid key={index} size={{ xs: 12, sm: 6, lg: 3 }}>
            <StatCard {...stat} />
          </Grid>
        ))}
      </Grid>

      {/* Controls */}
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
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handleCreateSource}
                sx={{ ml: 1 }}
              >
                Add Source
              </Button>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* Results Summary */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Showing {filteredSources.length} of {allKnowledgeSources.length} knowledge sources
        </Typography>
        <Chip
          icon={<FilterListIcon />}
          label={`${filteredSources.length} results`}
          variant="outlined"
          size="small"
        />
      </Box>

      {/* Knowledge Sources Grid/List */}
      {filteredSources.length > 0 ? (
        <Grid container spacing={3}>
          {filteredSources.map((source) => (
            <Grid
              key={source.id}
              size={{ 
                xs: viewMode === 'grid' ? 12 : 12,
                sm: viewMode === 'grid' ? 6 : 12,
                lg: viewMode === 'grid' ? 4 : 12
              }}
            >
              <KnowledgeSourceCard
                {...source}
                onEdit={(id) => handleSourceAction('edit', id)}
                onView={(id) => handleSourceAction('view', id)}
                onSettings={(id) => handleSourceAction('settings', id)}
                onDelete={(id) => handleSourceAction('delete', id)}
                onSync={(id) => handleSourceAction('sync', id)}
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
              Try adjusting your search criteria or add a new knowledge source to get started.
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleCreateSource}
            >
              Add Your First Knowledge Source
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={handleSnackbarClose} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
} 