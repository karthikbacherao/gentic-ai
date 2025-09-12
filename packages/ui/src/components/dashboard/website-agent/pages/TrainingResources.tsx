// @ts-nocheck
"use client";

import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  Avatar,
  Chip,
  Button,
  Alert,
  AlertTitle,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  TextField,
  InputAdornment,
  Tabs,
  Tab,
} from '@mui/material';
import {
  School,
  VideoLibrary,
  Article,
  PlayArrow,
  AccessTime,
  TrendingUp,
  Book,
  Search,
  ExpandMore,
  Download,
  Share,
  Star,
  Language,
  Business,
  Code,
  Settings,
} from '@mui/icons-material';

interface TrainingResourcesProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface TrainingResource {
  id: string;
  title: string;
  description: string;
  type: 'video' | 'article' | 'webinar' | 'course';
  duration: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  category: string;
  instructor: string;
  rating: number;
  views: number;
  thumbnail?: string;
  tags: string[];
}

const trainingResources: TrainingResource[] = [
  {
    id: 'getting-started-video',
    title: 'Getting Started with AI Agents',
    description: 'Learn the basics of creating and deploying your first AI agent',
    type: 'video',
    duration: '15 min',
    difficulty: 'beginner',
    category: 'Getting Started',
    instructor: 'Sarah Johnson',
    rating: 4.8,
    views: 1250,
    tags: ['basics', 'setup', 'first-agent'],
  },
  {
    id: 'advanced-workflows',
    title: 'Building Advanced Workflows',
    description: 'Master complex conversational flows and automation',
    type: 'video',
    duration: '45 min',
    difficulty: 'advanced',
    category: 'Workflows',
    instructor: 'Mike Chen',
    rating: 4.9,
    views: 890,
    tags: ['workflows', 'automation', 'advanced'],
  },
  {
    id: 'api-integration-guide',
    title: 'API Integration Best Practices',
    description: 'Learn how to integrate our API into your applications',
    type: 'article',
    duration: '20 min read',
    difficulty: 'intermediate',
    category: 'API',
    instructor: 'David Wilson',
    rating: 4.7,
    views: 650,
    tags: ['api', 'integration', 'developer'],
  },
  {
    id: 'enterprise-deployment',
    title: 'Enterprise Deployment Strategies',
    description: 'Best practices for deploying AI agents in enterprise environments',
    type: 'webinar',
    duration: '60 min',
    difficulty: 'advanced',
    category: 'Enterprise',
    instructor: 'Lisa Rodriguez',
    rating: 4.6,
    views: 420,
    tags: ['enterprise', 'deployment', 'security'],
  },
  {
    id: 'analytics-mastery',
    title: 'Analytics and Performance Optimization',
    description: 'Understand your agent\'s performance and optimize for better results',
    type: 'course',
    duration: '2 hours',
    difficulty: 'intermediate',
    category: 'Analytics',
    instructor: 'Alex Thompson',
    rating: 4.8,
    views: 780,
    tags: ['analytics', 'performance', 'optimization'],
  },
  {
    id: 'customization-guide',
    title: 'Advanced Customization Techniques',
    description: 'Learn advanced branding and customization options',
    type: 'video',
    duration: '30 min',
    difficulty: 'intermediate',
    category: 'Customization',
    instructor: 'Emma Davis',
    rating: 4.5,
    views: 520,
    tags: ['customization', 'branding', 'design'],
  },
];

const categories = [
  {
    name: 'Getting Started',
    icon: <TrendingUp />,
    count: 8,
    color: 'primary.main',
  },
  {
    name: 'Workflows & Automation',
    icon: <Settings />,
    count: 12,
    color: 'secondary.main',
  },
  {
    name: 'API & Integration',
    icon: <Code />,
    count: 6,
    color: 'success.main',
  },
  {
    name: 'Enterprise',
    icon: <Business />,
    count: 4,
    color: 'warning.main',
  },
  {
    name: 'Analytics',
    icon: <TrendingUp />,
    count: 5,
    color: 'info.main',
  },
  {
    name: 'Customization',
    icon: <Settings />,
    count: 7,
    color: 'error.main',
  },
];

const upcomingWebinars = [
  {
    title: 'AI Agent Security Best Practices',
    date: '2024-01-15',
    time: '2:00 PM EST',
    instructor: 'Security Team',
    spots: 50,
    registered: 32,
  },
  {
    title: 'Advanced NLP Techniques',
    date: '2024-01-20',
    time: '1:00 PM EST',
    instructor: 'AI Research Team',
    spots: 75,
    registered: 45,
  },
  {
    title: 'Scaling AI Agents for Growth',
    date: '2024-01-25',
    time: '3:00 PM EST',
    instructor: 'Product Team',
    spots: 60,
    registered: 28,
  },
];

export default function TrainingResources({ variant = 'standard' }: TrainingResourcesProps) {
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);
  const [activeTab, setActiveTab] = React.useState(0);
  const [searchTerm, setSearchTerm] = React.useState('');

  const filteredResources = trainingResources.filter(resource => {
    const matchesSearch = resource.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         resource.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         resource.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = !selectedCategory || resource.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'success';
      case 'intermediate': return 'warning';
      case 'advanced': return 'error';
      default: return 'default';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'video': return <VideoLibrary />;
      case 'article': return <Article />;
      case 'webinar': return <School />;
      case 'course': return <Book />;
      default: return <Article />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'video': return 'primary';
      case 'article': return 'secondary';
      case 'webinar': return 'success';
      case 'course': return 'warning';
      default: return 'default';
    }
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        Training Resources
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 3 }}>
        Learn how to get the most out of your AI agents with our comprehensive training materials.
      </Typography>

      {/* Search Bar */}
      <Card sx={{ mb: spacing * 3 }}>
        <CardContent>
          <TextField
            fullWidth
            placeholder="Search for training materials, tutorials, or courses..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            }}
          />
        </CardContent>
      </Card>

      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden' }}>
        {/* Categories */}
        <Grid size={{ xs: 12, lg: 3 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Categories
              </Typography>
              <List>
                <ListItem disablePadding>
                  <ListItemButton
                    selected={selectedCategory === null}
                    onClick={() => setSelectedCategory(null)}
                  >
                    <ListItemIcon>
                      <School />
                    </ListItemIcon>
                    <ListItemText primary="All Resources" />
                  </ListItemButton>
                </ListItem>
                {categories.map((category) => (
                  <ListItem key={category.name} disablePadding>
                    <ListItemButton
                      selected={selectedCategory === category.name}
                      onClick={() => setSelectedCategory(selectedCategory === category.name ? null : category.name)}
                    >
                      <ListItemIcon>
                        <Box sx={{ color: category.color }}>
                          {category.icon}
                        </Box>
                      </ListItemIcon>
                      <ListItemText 
                        primary={category.name}
                        secondary={`${category.count} resources`}
                      />
                    </ListItemButton>
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>

          {/* Upcoming Webinars */}
          <Card sx={{ mt: spacing * 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Upcoming Webinars
              </Typography>
              <List dense>
                {upcomingWebinars.map((webinar, index) => (
                  <ListItem key={index} disablePadding>
                    <ListItemButton>
                      <ListItemIcon>
                        <School fontSize="small" />
                      </ListItemIcon>
                      <ListItemText
                        primary={webinar.title}
                        secondary={`${webinar.date} at ${webinar.time}`}
                      />
                      <Chip 
                        label={`${webinar.registered}/${webinar.spots}`} 
                        size="small" 
                        color={webinar.registered >= webinar.spots ? 'error' : 'success'}
                      />
                    </ListItemButton>
                  </ListItem>
                ))}
              </List>
              <Button variant="outlined" fullWidth sx={{ mt: 2 }}>
                View All Webinars
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Training Resources */}
        <Grid size={{ xs: 12, lg: 9 }}>
          <Card>
            <CardContent>
              <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: spacing * 2 }}>
                <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)}>
                  <Tab label="All Resources" />
                  <Tab label="Videos" />
                  <Tab label="Articles" />
                  <Tab label="Webinars" />
                  <Tab label="Courses" />
                </Tabs>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: spacing * 2 }}>
                <Typography variant="h6">
                  {selectedCategory ? `${selectedCategory} Resources` : 'All Training Resources'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {filteredResources.length} resources found
                </Typography>
              </Box>

              <Grid container spacing={spacing}>
                {filteredResources.map((resource) => (
                  <Grid size={{ xs: 12, md: 6 }} key={resource.id}>
                    <Card variant="outlined" sx={{ height: '100%' }}>
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 2 }}>
                          <Avatar sx={{ bgcolor: `${getTypeColor(resource.type)}.main`, mr: 2 }}>
                            {getTypeIcon(resource.type)}
                          </Avatar>
                          <Box sx={{ flex: 1 }}>
                            <Typography variant="h6" gutterBottom>
                              {resource.title}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                              {resource.description}
                            </Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                              <Chip 
                                label={resource.difficulty} 
                                size="small" 
                                color={getDifficultyColor(resource.difficulty) as any}
                              />
                              <Chip 
                                label={resource.type} 
                                size="small" 
                                variant="outlined"
                              />
                              <Typography variant="caption" color="text.secondary">
                                {resource.duration}
                              </Typography>
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                              <Typography variant="caption" color="text.secondary">
                                By {resource.instructor}
                              </Typography>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <Star sx={{ fontSize: 16, color: 'warning.main' }} />
                                <Typography variant="caption">
                                  {resource.rating}
                                </Typography>
                              </Box>
                              <Typography variant="caption" color="text.secondary">
                                ({resource.views} views)
                              </Typography>
                            </Box>
                            <Box sx={{ display: 'flex', gap: 1 }}>
                              <Button 
                                variant="contained" 
                                size="small" 
                                startIcon={<PlayArrow />}
                              >
                                Start Learning
                              </Button>
                              <Button 
                                variant="outlined" 
                                size="small"
                                startIcon={<Download />}
                              >
                                Download
                              </Button>
                            </Box>
                          </Box>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>

          {/* Learning Paths */}
          <Card sx={{ mt: spacing * 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Learning Paths
              </Typography>
              <Grid container spacing={spacing}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Beginner Path
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Start your journey with AI agents
                      </Typography>
                      <List dense>
                        <ListItem>
                          <ListItemIcon>
                            <CheckCircle color="success" fontSize="small" />
                          </ListItemIcon>
                          <ListItemText primary="Getting Started with AI Agents" />
                        </ListItem>
                        <ListItem>
                          <ListItemIcon>
                            <CheckCircle color="success" fontSize="small" />
                          </ListItemIcon>
                          <ListItemText primary="Basic Customization" />
                        </ListItem>
                        <ListItem>
                          <ListItemIcon>
                            <Circle fontSize="small" />
                          </ListItemIcon>
                          <ListItemText primary="Understanding Analytics" />
                        </ListItem>
                      </List>
                      <Button variant="outlined" fullWidth>
                        Start Path
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Advanced Path
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Master advanced features and integrations
                      </Typography>
                      <List dense>
                        <ListItem>
                          <ListItemIcon>
                            <CheckCircle color="success" fontSize="small" />
                          </ListItemIcon>
                          <ListItemText primary="Advanced Workflows" />
                        </ListItem>
                        <ListItem>
                          <ListItemIcon>
                            <Circle fontSize="small" />
                          </ListItemIcon>
                          <ListItemText primary="API Integration" />
                        </ListItem>
                        <ListItem>
                          <ListItemIcon>
                            <Circle fontSize="small" />
                          </ListItemIcon>
                          <ListItemText primary="Enterprise Deployment" />
                        </ListItem>
                      </List>
                      <Button variant="outlined" fullWidth>
                        Start Path
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Additional Resources */}
      <Grid container spacing={spacing} sx={{ mt: spacing * 3, width: '100%', overflowX: 'hidden' }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Alert severity="info">
            <AlertTitle>Need Personalized Training?</AlertTitle>
            Schedule a one-on-one training session with our experts.
            <Box sx={{ mt: 1 }}>
              <Button variant="outlined" size="small">
                Schedule Training
              </Button>
            </Box>
          </Alert>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Alert severity="success">
            <AlertTitle>Certification Program</AlertTitle>
            Get certified as an AI Agent Specialist with our comprehensive program.
            <Box sx={{ mt: 1 }}>
              <Button variant="outlined" size="small">
                Learn More
              </Button>
            </Box>
          </Alert>
        </Grid>
      </Grid>
    </Box>
  );
}

// Helper component for unchecked items
function Circle({ ...props }) {
  return <Box sx={{ width: 20, height: 20, borderRadius: '50%', border: '2px solid', borderColor: 'grey.400' }} {...props} />;
}

// Helper component for checked items
function CheckCircle({ ...props }) {
  return <Box sx={{ width: 20, height: 20, borderRadius: '50%', bgcolor: 'success.main', display: 'flex', alignItems: 'center', justifyContent: 'center' }} {...props}>
    <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'white' }} />
  </Box>;
} 