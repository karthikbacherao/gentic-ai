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
import Skeleton from '@mui/material/Skeleton';

import StatCard from '@repo/ui/dashboard/ai-agent/components/StatCard';
import AgentCard from '@repo/ui/dashboard/ai-agent/components/AgentCard';
import { useRouter } from 'next/navigation';

interface AgentsData {
  stats: {
    totalAgents: number;
    activeAgents: number;
    draftAgents: number;
    totalConversations: number;
    avgResponseTime: number;
    satisfactionRate: number;
    monthlyGrowth: number;
  };
  agents: any[];
  totalCount: number;
  hasMore: boolean;
  categories: string[];
  statuses: string[];
  types: string[];
}

interface AgentsClientProps {
  data: AgentsData;
}

export default function AgentsClient({ data }: AgentsClientProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState('All Categories');
  const [selectedStatus, setSelectedStatus] = React.useState('All Status');
  const [selectedType, setSelectedType] = React.useState('All Types');
  const [viewMode, setViewMode] = React.useState<'grid' | 'list'>('grid');

  // Create stats data for the cards
  const statsData = [
    {
      title: 'Total Agents',
      value: data.stats.totalAgents.toString(),
      interval: 'All time',
      trend: 'up' as const,
      trendValue: `+${data.stats.monthlyGrowth}%`,
      data: Array.from({ length: 30 }, () => Math.max(1, data.stats.totalAgents)),
      color: '#1976d2',
    },
    {
      title: 'Active Agents',
      value: data.stats.activeAgents.toString(),
      interval: 'Currently',
      trend: 'up' as const,
      trendValue: '+8%',
      data: Array.from({ length: 30 }, () => Math.max(1, data.stats.activeAgents)),
      color: '#2e7d32',
    },
    {
      title: 'Total Conversations',
      value: data.stats.totalConversations.toLocaleString(),
      interval: 'Last 30 days',
      trend: 'up' as const,
      trendValue: '+12%',
      data: Array.from({ length: 30 }, () => Math.max(1, data.stats.totalConversations)),
      color: '#ed6c02',
    },
    {
      title: 'Avg. Satisfaction',
      value: `${data.stats.satisfactionRate}%`,
      interval: 'Last 30 days',
      trend: 'up' as const,
      trendValue: '+3%',
      data: Array.from({ length: 30 }, () => Math.max(1, data.stats.satisfactionRate)),
      color: '#9c27b0',
    },
  ];

  // Filter agents based on search and filters
  const filteredAgents = data.agents.filter(agent => {
    const matchesSearch = agent.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         agent.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         agent.tags.some((tag: string) => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesCategory = selectedCategory === 'All Categories' || 
                           agent.type === selectedCategory.toLowerCase().replace(' ', '-');
    
    const matchesStatus = selectedStatus === 'All Status' || 
                         agent.status === selectedStatus.toLowerCase();
    
    const matchesType = selectedType === 'All Types' || 
                       agent.type === selectedType;

    return matchesSearch && matchesCategory && matchesStatus && matchesType;
  });

  const handleCreateAgent = () => {
    router.push('/ai-agent/create-agent');
  };

  const handleAgentAction = (action: string, agentId: string) => {
    switch (action) {
      case 'edit':
        router.push('/ai-agent/create-agent');
        break;
      case 'preview':
        router.push('/ai-agent/preview');
        break;
      case 'settings':
        router.push('/ai-agent/settings');
        break;
      case 'delete':
        // Handle delete
        console.log('Delete agent:', agentId);
        break;
    }
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Typography component="h2" variant="h6" sx={{ mb: 2 }}>
        Agent Management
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
                placeholder="Search agents..."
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
                <InputLabel>Category</InputLabel>
                <Select
                  value={selectedCategory}
                  label="Category"
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  {data.categories.map((category) => (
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
                  {data.statuses.map((status) => (
                    <MenuItem key={status} value={status}>
                      {status}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel>Type</InputLabel>
                <Select
                  value={selectedType}
                  label="Type"
                  onChange={(e) => setSelectedType(e.target.value)}
                >
                  {data.types.map((type) => (
                    <MenuItem key={type} value={type}>
                      {type === 'All Types' ? 'All Types' : type.replace('-', ' ')}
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
                onClick={handleCreateAgent}
                sx={{ ml: 1 }}
              >
                Create Agent
              </Button>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* Results Summary */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Showing {filteredAgents.length} of {data.totalCount} agents
        </Typography>
        <Chip
          icon={<FilterListIcon />}
          label={`${filteredAgents.length} results`}
          variant="outlined"
          size="small"
        />
      </Box>

      {/* Agents Grid/List */}
      {filteredAgents.length > 0 ? (
        <Grid container spacing={3}>
          {filteredAgents.map((agent) => (
            <Grid
              key={agent.id}
              size={{ 
                xs: viewMode === 'grid' ? 12 : 12,
                sm: viewMode === 'grid' ? 6 : 12,
                lg: viewMode === 'grid' ? 4 : 12
              }}
            >
              <AgentCard
                {...agent}
                onEdit={(id) => handleAgentAction('edit', id)}
                onPreview={(id) => handleAgentAction('preview', id)}
                onSettings={(id) => handleAgentAction('settings', id)}
                onDelete={(id) => handleAgentAction('delete', id)}
              />
            </Grid>
          ))}
        </Grid>
      ) : (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
              No agents found
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Try adjusting your search criteria or create a new agent to get started.
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleCreateAgent}
            >
              Create Your First Agent
            </Button>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
