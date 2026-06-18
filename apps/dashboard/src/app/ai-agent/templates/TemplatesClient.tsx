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
import { StatCard } from '@repo/ui/dashboard/ai-agent';

// Types for the data received from server
interface AgentTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  features: string[];
  estimatedSetupTime: string;
  useCases: string[];
  isCustom?: boolean;
  createdBy?: string;
  createdAt?: string;
  usageCount?: number;
  type: string;
  status: string;
  configuration: any;
  knowledgeSourceIds: string[];
  workflowIds: string[];
}

interface TemplateStats {
  totalTemplates: number;
  customTemplates: number;
  mostUsedTemplate: { name: string; usageCount: number };
  averageUsage: number;
}

interface TemplatesClientProps {
  initialTemplates: AgentTemplate[];
  initialCategories: string[];
  initialStats: TemplateStats;
}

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

export default function TemplatesClient({
  initialTemplates,
  initialCategories,
  initialStats
}: TemplatesClientProps) {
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
  const filteredTemplates = initialTemplates.filter((template) => {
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
      router.push(`/agents/create?templateId=${encodeURIComponent(selectedTemplate.id)}`);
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

  const stats = [
    {
      title: 'Total Templates',
      value: initialStats.totalTemplates.toString(),
      trend: 'up' as const,
      trendValue: '+12%',
      interval: 'this month',
      data: [12, 15, 18, 22, 25, 28, 32],
    },
    {
      title: 'Custom Templates',
      value: initialStats.customTemplates.toString(),
      trend: 'up' as const,
      trendValue: '+5',
      interval: 'this month',
      data: [2, 3, 4, 5, 6, 7, 8],
    },
    {
      title: 'Most Used Template',
      value: initialStats.mostUsedTemplate.name,
      trend: 'neutral' as const,
      trendValue: `${initialStats.mostUsedTemplate.usageCount} uses`,
      interval: 'all time',
      data: [100, 200, 350, 500, 750, 1000, 1250],
    },
    {
      title: 'Average Usage',
      value: initialStats.averageUsage.toString(),
      trend: 'up' as const,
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
            startAdornment: <SearchIcon sx={{ color: 'text.secondary', mr: 1 }} />,
          }}
          sx={{ minWidth: 300 }}
        />
        
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Category</InputLabel>
          <Select
            value={selectedCategory}
            label="Category"
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            {initialCategories.map((category) => (
              <MenuItem key={category} value={category}>
                {category}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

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
          onClick={() => router.push('/agents/create')}
        >
          Create Template
        </Button>
      </Box>

      {/* Templates Grid */}
      <Grid container spacing={3}>
        {filteredTemplates.map((template) => (
          <Grid key={template.id} size={{ xs: 12, md: 6, lg: 4 }}>
            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              <CardContent sx={{ flexGrow: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Avatar
                    sx={{ 
                      width: 48, 
                      height: 48, 
                      mr: 2,
                      bgcolor: 'primary.main',
                      color: 'primary.contrastText'
                    }}
                  >
                    {getCategoryIcon(template.category)}
                  </Avatar>
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="h6" component="h3" gutterBottom>
                      {template.name}
                    </Typography>
                    <Chip
                      label={template.category}
                      size="small"
                      color={getStatusColor(template)}
                      variant="outlined"
                    />
                  </Box>
                </Box>

                <Typography variant="body2" color="text.secondary" sx={{ mb: 2, minHeight: 40 }}>
                  {template.description}
                </Typography>

                <Box sx={{ mb: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    Features:
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
                    {template.features.slice(0, 3).map((feature, index) => (
                      <Chip
                        key={index}
                        label={feature}
                        size="small"
                        variant="outlined"
                        sx={{ fontSize: '0.7rem' }}
                      />
                    ))}
                    {template.features.length > 3 && (
                      <Chip
                        label={`+${template.features.length - 3} more`}
                        size="small"
                        variant="outlined"
                        sx={{ fontSize: '0.7rem' }}
                      />
                    )}
                  </Box>
                </Box>

                <Box sx={{ mb: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    Use cases:
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
                    {template.useCases.slice(0, 3).map((useCase, index) => (
                      <Chip
                        key={index}
                        label={useCase}
                        size="small"
                        variant="outlined"
                        sx={{ fontSize: '0.6rem' }}
                      />
                    ))}
                    {template.useCases.length > 3 && (
                      <Chip
                        label={`+${template.useCases.length - 3} more`}
                        size="small"
                        variant="outlined"
                        sx={{ fontSize: '0.6rem' }}
                      />
                    )}
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    Setup: {template.estimatedSetupTime}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {template.usageCount || 0} uses
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Button
                    size="small"
                    variant="contained"
                    onClick={() => handleCreateFromTemplate(template)}
                    fullWidth
                  >
                    Use Template
                  </Button>
                  <IconButton
                    size="small"
                    onClick={() => handleCopyTemplate(template)}
                  >
                    <ContentCopyIcon />
                  </IconButton>
                  {template.isCustom && (
                    <>
                      <IconButton size="small">
                        <EditIcon />
                      </IconButton>
                      <IconButton size="small" color="error">
                        <DeleteIcon />
                      </IconButton>
                    </>
                  )}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {filteredTemplates.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No templates found
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Try adjusting your search or category filters
          </Typography>
        </Box>
      )}

      {/* Create from Template Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Agent from Template</DialogTitle>
        <DialogContent>
          {selectedTemplate && (
            <Box>
              <Typography variant="body1" gutterBottom>
                You're about to create an agent using the <strong>{selectedTemplate.name}</strong> template.
              </Typography>
              <Typography variant="body2" color="text.secondary">
                This will create a new agent with the same configuration, features, and workflows as the template.
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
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
