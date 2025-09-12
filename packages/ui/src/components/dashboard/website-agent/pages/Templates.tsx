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
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Chip from '@mui/material/Chip';
import Avatar from '@mui/material/Avatar';
import IconButton from '@mui/material/IconButton';
import Badge from '@mui/material/Badge';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import LinearProgress from '@mui/material/LinearProgress';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import ViewModuleIcon from '@mui/icons-material/ViewModule';
import ViewListIcon from '@mui/icons-material/ViewList';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SupportIcon from '@mui/icons-material/Support';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import SchoolIcon from '@mui/icons-material/School';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import WorkIcon from '@mui/icons-material/Work';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { useRouter } from 'next/navigation';
import StatCard from '../components/StatCard';
import { agentTemplates, templateCategories, AgentTemplate } from './demo-data/templatesData';

const getCategoryIcon = (category: string) => {
  switch (category.toLowerCase()) {
    case 'customer support':
      return <SupportIcon />;
    case 'sales & lead generation':
      return <TrendingUpIcon />;
    case 'hr & recruitment':
      return <WorkIcon />;
    case 'e-commerce':
      return <ShoppingCartIcon />;
    case 'healthcare':
      return <HealthAndSafetyIcon />;
    case 'education':
      return <SchoolIcon />;
    default:
      return <SupportIcon />;
  }
};

const getStatusColor = (template: AgentTemplate) => {
  if (template.isCustom) return 'primary';
  if (template.usageCount && template.usageCount > 1000) return 'success';
  if (template.usageCount && template.usageCount > 500) return 'warning';
  return 'default';
};

export default function Templates() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState('All Categories');
  const [viewMode, setViewMode] = React.useState<'grid' | 'list'>('grid');
  const [selectedTemplate, setSelectedTemplate] = React.useState<AgentTemplate | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = React.useState(false);
  const [snackbar, setSnackbar] = React.useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'info',
  });

  // Filter templates based on search and category
  const filteredTemplates = agentTemplates.filter((template) => {
    const matchesSearch = template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All Categories' || template.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleCreateFromTemplate = (template: AgentTemplate) => {
    setSelectedTemplate(template);
    setCreateDialogOpen(true);
  };

  const handleCreateAgent = () => {
    if (selectedTemplate) {
      setCreateDialogOpen(false);
      router.push('/website-agent/create-agent');
      setSnackbar({
        open: true,
        message: `Creating agent from "${selectedTemplate.name}" template...`,
        severity: 'success',
      });
    }
  };

  const handleCopyTemplate = (template: AgentTemplate) => {
    setSnackbar({
      open: true,
      message: `Template "${template.name}" copied to clipboard`,
      severity: 'success',
    });
  };

  const handleDeleteTemplate = (template: AgentTemplate) => {
    setSnackbar({
      open: true,
      message: `Template "${template.name}" deleted`,
      severity: 'success',
    });
  };

  const templateStats = {
    totalTemplates: agentTemplates.length,
    customTemplates: agentTemplates.filter(t => t.isCustom).length,
    mostUsedTemplate: agentTemplates.reduce((max, t) => (t.usageCount || 0) > (max.usageCount || 0) ? t : max),
    averageUsage: Math.round(agentTemplates.reduce((sum, t) => sum + (t.usageCount || 0), 0) / agentTemplates.length),
  };

  const stats = [
    {
      title: 'Total Templates',
      value: templateStats.totalTemplates.toString(),
      trend: 'up',
      trendValue: '+12%',
      interval: 'this month',
      data: [12, 15, 18, 22, 25, 28, 32],
    },
    {
      title: 'Custom Templates',
      value: templateStats.customTemplates.toString(),
      trend: 'up',
      trendValue: '+5',
      interval: 'this month',
      data: [2, 3, 4, 5, 6, 7, 8],
    },
    {
      title: 'Most Used Template',
      value: templateStats.mostUsedTemplate.name,
      trend: 'neutral',
      trendValue: `${templateStats.mostUsedTemplate.usageCount} uses`,
      interval: 'all time',
      data: [100, 200, 350, 500, 750, 1000, 1250],
    },
    {
      title: 'Average Usage',
      value: templateStats.averageUsage.toString(),
      trend: 'up',
      trendValue: '+15%',
      interval: 'this month',
      data: [400, 450, 500, 550, 600, 650, 700],
    },
  ] as const;

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Agent Templates
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Choose from pre-built templates or create custom ones for your agents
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
        <TextField
          size="small"
          placeholder="Search templates..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />,
          }}
          sx={{ minWidth: 250 }}
        />
        
        <FormControl size="small" sx={{ minWidth: 200 }}>
          <InputLabel>Category</InputLabel>
          <Select
            value={selectedCategory}
            label="Category"
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <MenuItem value="All Categories">All Categories</MenuItem>
            {templateCategories.map((category) => (
              <MenuItem key={category.id} value={category.name}>
                {category.name} ({category.templateCount})
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <ToggleButtonGroup
          value={viewMode}
          exclusive
          onChange={(e, newMode) => newMode && setViewMode(newMode)}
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
          onClick={() => router.push('/website-agent/create-agent')}
          sx={{ ml: 'auto' }}
        >
          Create Custom Template
        </Button>
      </Box>

      {/* Results Summary */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="body2" color="text.secondary">
          Showing {filteredTemplates.length} of {agentTemplates.length} templates
        </Typography>
      </Box>

      {/* Templates Grid/List */}
      {filteredTemplates.length > 0 ? (
        <Grid container spacing={3}>
          {filteredTemplates.map((template) => (
            <Grid
              key={template.id}
              size={{ 
                xs: viewMode === 'grid' ? 12 : 12,
                sm: viewMode === 'grid' ? 6 : 12,
                lg: viewMode === 'grid' ? 4 : 12
              }}
            >
              <Card
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  '&:hover': {
                    boxShadow: (theme) => theme.shadows[8],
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
                      {getCategoryIcon(template.category)}
                    </Avatar>
                    <Box sx={{ flexGrow: 1 }}>
                      <Typography variant="h6" component="h3" gutterBottom>
                        {template.name}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        <Chip
                          label={template.category}
                          size="small"
                          color={getStatusColor(template)}
                          variant={template.isCustom ? 'filled' : 'outlined'}
                        />
                        {template.isCustom && (
                          <Chip
                            label="Custom"
                            size="small"
                            color="primary"
                            variant="filled"
                          />
                        )}
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      <Tooltip title="Create from template">
                        <IconButton
                          size="small"
                          onClick={() => handleCreateFromTemplate(template)}
                          color="primary"
                        >
                          <AddIcon />
                        </IconButton>
                      </Tooltip>
                      {template.isCustom && (
                        <>
                          <Tooltip title="Edit template">
                            <IconButton size="small">
                              <EditIcon />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete template">
                            <IconButton
                              size="small"
                              onClick={() => handleDeleteTemplate(template)}
                              color="error"
                            >
                              <DeleteIcon />
                            </IconButton>
                          </Tooltip>
                        </>
                      )}
                      <Tooltip title="Copy template">
                        <IconButton
                          size="small"
                          onClick={() => handleCopyTemplate(template)}
                        >
                          <ContentCopyIcon />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Box>

                  {/* Description */}
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2, flexGrow: 1 }}>
                    {template.description}
                  </Typography>

                  {/* Features */}
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="caption" color="text.secondary" gutterBottom>
                      Key Features:
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {template.features.slice(0, 3).map((feature, index) => (
                        <Chip
                          key={index}
                          label={feature}
                          size="small"
                          variant="outlined"
                        />
                      ))}
                      {template.features.length > 3 && (
                        <Chip
                          label={`+${template.features.length - 3} more`}
                          size="small"
                          variant="outlined"
                        />
                      )}
                    </Box>
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  {/* Footer */}
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Setup: {template.estimatedSetupTime}
                      </Typography>
                      {template.usageCount && (
                        <Typography variant="caption" display="block" color="text.secondary">
                          {template.usageCount.toLocaleString()} uses
                        </Typography>
                      )}
                    </Box>
                    <Button
                      variant="contained"
                      size="small"
                      onClick={() => handleCreateFromTemplate(template)}
                    >
                      Use Template
                    </Button>
                  </Box>

                  {/* Custom template info */}
                  {template.isCustom && (
                    <Box sx={{ mt: 1, pt: 1, borderTop: '1px solid', borderColor: 'divider' }}>
                      <Typography variant="caption" color="text.secondary">
                        Created by {template.createdBy} on {new Date(template.createdAt!).toLocaleDateString()}
                      </Typography>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      ) : (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No templates found
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Try adjusting your search or filter criteria
          </Typography>
        </Box>
      )}

      {/* Create from Template Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Create Agent from Template
        </DialogTitle>
        <DialogContent>
          {selectedTemplate && (
            <Box>
              <Typography variant="body1" gutterBottom>
                You're about to create a new agent based on the "{selectedTemplate.name}" template.
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                This will pre-configure your agent with the template's settings, features, and workflows.
                You can customize it further during the creation process.
              </Typography>
              <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Template Details:
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • Category: {selectedTemplate.category}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • Setup Time: {selectedTemplate.estimatedSetupTime}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • Features: {selectedTemplate.features.length} included
                </Typography>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleCreateAgent} variant="contained">
            Create Agent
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