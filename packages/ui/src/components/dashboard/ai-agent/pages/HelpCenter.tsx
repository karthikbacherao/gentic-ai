// @ts-nocheck
"use client";

import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  TextField,
  InputAdornment,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
  Button,
  Divider,
  Alert,
  AlertTitle,
} from '@mui/material';
import {
  Search,
  ExpandMore,
  Article,
  VideoLibrary,
  TrendingUp,
  Settings,
  Code,
  Security,
  Analytics,
  Payment,
  Help,
  Book,
  School,
} from '@mui/icons-material';

interface HelpCenterProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface HelpArticle {
  id: string;
  title: string;
  category: string;
  description: string;
  tags: string[];
  readTime: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  type: 'article' | 'video';
}

const helpArticles: HelpArticle[] = [
  {
    id: 'getting-started',
    title: 'Getting Started with AI Agents',
    category: 'Getting Started',
    description: 'Learn how to create your first AI agent in minutes',
    tags: ['beginner', 'setup', 'quick-start'],
    readTime: '5 min read',
    difficulty: 'beginner',
    type: 'article',
  },
  {
    id: 'agent-customization',
    title: 'Customizing Your Agent',
    category: 'Customization',
    description: 'Learn how to customize your agent\'s appearance and behavior',
    tags: ['customization', 'branding', 'design'],
    readTime: '8 min read',
    difficulty: 'beginner',
    type: 'article',
  },
  {
    id: 'knowledge-base',
    title: 'Building Your Knowledge Base',
    category: 'Knowledge Management',
    description: 'How to effectively build and manage your agent\'s knowledge base',
    tags: ['knowledge', 'training', 'content'],
    readTime: '12 min read',
    difficulty: 'intermediate',
    type: 'article',
  },
  {
    id: 'workflows',
    title: 'Creating Workflows',
    category: 'Workflows',
    description: 'Build complex conversational workflows with our visual builder',
    tags: ['workflows', 'automation', 'logic'],
    readTime: '15 min read',
    difficulty: 'intermediate',
    type: 'video',
  },
  {
    id: 'analytics',
    title: 'Understanding Analytics',
    category: 'Analytics',
    description: 'Learn how to interpret and use your agent\'s performance data',
    tags: ['analytics', 'performance', 'metrics'],
    readTime: '10 min read',
    difficulty: 'intermediate',
    type: 'article',
  },
  {
    id: 'api-integration',
    title: 'API Integration Guide',
    category: 'API',
    description: 'Integrate our API into your existing applications',
    tags: ['api', 'integration', 'developer'],
    readTime: '20 min read',
    difficulty: 'advanced',
    type: 'video',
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
    name: 'Agent Management',
    icon: <Settings />,
    count: 12,
    color: 'secondary.main',
  },
  {
    name: 'Knowledge & Training',
    icon: <School />,
    count: 15,
    color: 'success.main',
  },
  {
    name: 'Workflows & Automation',
    icon: <Code />,
    count: 10,
    color: 'warning.main',
  },
  {
    name: 'Analytics & Reporting',
    icon: <Analytics />,
    count: 6,
    color: 'info.main',
  },
  {
    name: 'Security & Compliance',
    icon: <Security />,
    count: 4,
    color: 'error.main',
  },
  {
    name: 'Billing & Plans',
    icon: <Payment />,
    count: 3,
    color: 'success.main',
  },
  {
    name: 'API & Integrations',
    icon: <Code />,
    count: 8,
    color: 'secondary.main',
  },
];

const popularArticles = [
  'How to create your first AI agent',
  'Setting up knowledge sources',
  'Customizing agent appearance',
  'Understanding conversation analytics',
  'Troubleshooting common issues',
];

export default function HelpCenter({ variant = 'standard' }: HelpCenterProps) {
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);

  const filteredArticles = helpArticles.filter(article => {
    const matchesSearch = article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         article.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         article.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = !selectedCategory || article.category === selectedCategory;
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

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        Help Center
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 3 }}>
        Find answers to your questions and learn how to use the platform effectively.
      </Typography>

      {/* Search Bar */}
      <Card sx={{ mb: spacing * 3 }}>
        <CardContent>
          <TextField
            fullWidth
            placeholder="Search for articles, tutorials, or solutions..."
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
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Categories
              </Typography>
              <List>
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
                        secondary={`${category.count} articles`}
                      />
                    </ListItemButton>
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>

          {/* Popular Articles */}
          <Card sx={{ mt: spacing * 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Popular Articles
              </Typography>
              <List dense>
                {popularArticles.map((article, index) => (
                  <ListItem key={index} disablePadding>
                    <ListItemButton>
                      <ListItemIcon>
                        <Article fontSize="small" />
                      </ListItemIcon>
                      <ListItemText primary={article} />
                    </ListItemButton>
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Articles */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: spacing * 2 }}>
                <Typography variant="h6">
                  {selectedCategory ? `${selectedCategory} Articles` : 'All Articles'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {filteredArticles.length} articles found
                </Typography>
              </Box>

              {filteredArticles.length === 0 ? (
                <Alert severity="info">
                  <AlertTitle>No articles found</AlertTitle>
                  Try adjusting your search terms or browse by category.
                </Alert>
              ) : (
                <List>
                  {filteredArticles.map((article, index) => (
                    <React.Fragment key={article.id}>
                      <ListItem disablePadding>
                        <ListItemButton>
                          <ListItemIcon>
                            {article.type === 'video' ? <VideoLibrary /> : <Article />}
                          </ListItemIcon>
                          <ListItemText
                            primary={
                              <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                {article.title}
                                <Chip
                                  label={article.difficulty}
                                  size="small"
                                  color={getDifficultyColor(article.difficulty) as any}
                                />
                              </Box>
                            }
                            secondary={
                              <Box component="div">
                                <Box component="div" sx={{ mb: 1, color: 'text.secondary', fontSize: '0.875rem' }}>
                                  {article.description}
                                </Box>
                                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                  {article.tags.map((tag) => (
                                    <Chip key={tag} label={tag} size="small" variant="outlined" />
                                  ))}
                                </Box>
                                <Box
                                  component="div"
                                  sx={{ mt: 1, color: 'text.secondary', fontSize: '0.75rem' }}
                                >
                                  {article.readTime} • {article.category}
                                </Box>
                              </Box>
                            }
                            secondaryTypographyProps={{ component: 'div' }}
                          />
                        </ListItemButton>
                      </ListItem>
                      {index < filteredArticles.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>

          {/* FAQ Section */}
          <Card sx={{ mt: spacing * 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Frequently Asked Questions
              </Typography>
              
              <Accordion>
                <AccordionSummary expandIcon={<ExpandMore />}>
                  <Typography variant="subtitle1">How do I create my first AI agent?</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography variant="body2" color="text.secondary">
                    Creating your first AI agent is simple! Start by clicking "Create Agent" in the Agent Management section. 
                    Choose a template, upload your knowledge base, and customize the appearance. Your agent will be ready in minutes.
                  </Typography>
                </AccordionDetails>
              </Accordion>

              <Accordion>
                <AccordionSummary expandIcon={<ExpandMore />}>
                  <Typography variant="subtitle1">What types of knowledge sources can I use?</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography variant="body2" color="text.secondary">
                    You can use website URLs, PDF documents, Word documents, PowerPoint presentations, CSV files, 
                    and connect to various data sources through our API integrations.
                  </Typography>
                </AccordionDetails>
              </Accordion>

              <Accordion>
                <AccordionSummary expandIcon={<ExpandMore />}>
                  <Typography variant="subtitle1">How do I customize my agent's appearance?</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography variant="body2" color="text.secondary">
                                         Go to Settings &gt; Branding &amp; Customization to upload your logo, choose colors, 
                     select fonts, and customize the layout. You can also use our pre-built templates for quick setup.
                  </Typography>
                </AccordionDetails>
              </Accordion>

              <Accordion>
                <AccordionSummary expandIcon={<ExpandMore />}>
                  <Typography variant="subtitle1">Can I integrate with my existing systems?</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography variant="body2" color="text.secondary">
                    Yes! We offer native integrations with popular CRM systems, marketing automation platforms, 
                    and ticketing systems. You can also use our API to build custom integrations.
                  </Typography>
                </AccordionDetails>
              </Accordion>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
} 