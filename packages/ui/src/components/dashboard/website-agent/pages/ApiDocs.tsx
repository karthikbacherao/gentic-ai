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
  Divider,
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
  Avatar,
} from '@mui/material';
import {
  Book,
  Code,
  Api,
  Security,
  Cloud,
  Settings,
  Search,
  ExpandMore,
  ContentCopy,
  PlayArrow,
  Download,
  GitHub,
  Language,
  Speed,
  Storage,
} from '@mui/icons-material';

interface ApiDocsProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface ApiEndpoint {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  description: string;
  category: string;
  authentication: boolean;
  rateLimit: string;
}

const apiEndpoints: ApiEndpoint[] = [
  {
    method: 'GET',
    path: '/api/v1/agents',
    description: 'Retrieve all agents for the authenticated user',
    category: 'Agents',
    authentication: true,
    rateLimit: '1000/hour',
  },
  {
    method: 'POST',
    path: '/api/v1/agents',
    description: 'Create a new AI agent',
    category: 'Agents',
    authentication: true,
    rateLimit: '100/hour',
  },
  {
    method: 'GET',
    path: '/api/v1/agents/{id}',
    description: 'Get details of a specific agent',
    category: 'Agents',
    authentication: true,
    rateLimit: '1000/hour',
  },
  {
    method: 'PUT',
    path: '/api/v1/agents/{id}',
    description: 'Update an existing agent',
    category: 'Agents',
    authentication: true,
    rateLimit: '100/hour',
  },
  {
    method: 'DELETE',
    path: '/api/v1/agents/{id}',
    description: 'Delete an agent',
    category: 'Agents',
    authentication: true,
    rateLimit: '50/hour',
  },
  {
    method: 'POST',
    path: '/api/v1/agents/{id}/chat',
    description: 'Send a message to an agent',
    category: 'Chat',
    authentication: true,
    rateLimit: '1000/hour',
  },
  {
    method: 'GET',
    path: '/api/v1/agents/{id}/conversations',
    description: 'Get conversation history for an agent',
    category: 'Chat',
    authentication: true,
    rateLimit: '500/hour',
  },
  {
    method: 'POST',
    path: '/api/v1/knowledge-sources',
    description: 'Upload a new knowledge source',
    category: 'Knowledge',
    authentication: true,
    rateLimit: '50/hour',
  },
  {
    method: 'GET',
    path: '/api/v1/analytics/agents/{id}',
    description: 'Get analytics data for an agent',
    category: 'Analytics',
    authentication: true,
    rateLimit: '200/hour',
  },
];

const sdkOptions = [
  {
    name: 'JavaScript/TypeScript',
    icon: <Language />,
    description: 'Official SDK for Node.js and browser environments',
    version: 'v2.1.0',
    downloads: '15.2k',
  },
  {
    name: 'Python',
    icon: <Code />,
    description: 'Python SDK for server-side integrations',
    version: 'v1.8.0',
    downloads: '8.7k',
  },
  {
    name: 'PHP',
    icon: <Code />,
    description: 'PHP SDK for web applications',
    version: 'v1.5.0',
    downloads: '3.1k',
  },
  {
    name: 'Java',
    icon: <Code />,
    description: 'Java SDK for enterprise applications',
    version: 'v1.3.0',
    downloads: '2.8k',
  },
];

const quickStartSteps = [
  {
    step: 1,
    title: 'Get Your API Key',
    description: 'Navigate to Settings > API & Integrations to generate your API key',
  },
  {
    step: 2,
    title: 'Install SDK',
    description: 'Install the SDK for your preferred programming language',
  },
  {
    step: 3,
    title: 'Initialize Client',
    description: 'Set up the API client with your authentication credentials',
  },
  {
    step: 4,
    title: 'Make Your First Request',
    description: 'Test the connection by retrieving your agents',
  },
];

export default function ApiDocs({ variant = 'standard' }: ApiDocsProps) {
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);
  const [activeTab, setActiveTab] = React.useState(0);

  const categories = Array.from(new Set(apiEndpoints.map(endpoint => endpoint.category)));
  const filteredEndpoints = selectedCategory 
    ? apiEndpoints.filter(endpoint => endpoint.category === selectedCategory)
    : apiEndpoints;

  const getMethodColor = (method: string) => {
    switch (method) {
      case 'GET': return 'success';
      case 'POST': return 'primary';
      case 'PUT': return 'warning';
      case 'DELETE': return 'error';
      default: return 'default';
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        API Documentation
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 3 }}>
        Comprehensive API reference and integration guides for developers.
      </Typography>

      {/* Quick Start Section */}
      <Card sx={{ mb: spacing * 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
            Quick Start Guide
          </Typography>
          <Grid container spacing={spacing}>
            {quickStartSteps.map((step) => (
              <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={step.step}>
                <Box sx={{ textAlign: 'center', p: 2 }}>
                  <Avatar sx={{ width: 48, height: 48, mx: 'auto', mb: 2, bgcolor: 'primary.main' }}>
                    {step.step}
                  </Avatar>
                  <Typography variant="subtitle1" gutterBottom>
                    {step.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {step.description}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>

      {/* SDKs Section */}
      <Card sx={{ mb: spacing * 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
            Official SDKs
          </Typography>
          <Grid container spacing={spacing}>
            {sdkOptions.map((sdk) => (
              <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={sdk.name}>
                <Card variant="outlined">
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <Box sx={{ color: 'primary.main', mr: 1 }}>
                        {sdk.icon}
                      </Box>
                      <Typography variant="h6">{sdk.name}</Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {sdk.description}
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                      <Chip label={sdk.version} size="small" />
                      <Typography variant="caption" color="text.secondary">
                        {sdk.downloads} downloads
                      </Typography>
                    </Box>
                    <Button variant="outlined" size="small" fullWidth>
                      <Download sx={{ mr: 1 }} />
                      Install
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>

      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden' }}>
        {/* API Categories */}
        <Grid size={{ xs: 12, lg: 3 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                API Categories
              </Typography>
              <List>
                <ListItem disablePadding>
                  <ListItemButton
                    selected={selectedCategory === null}
                    onClick={() => setSelectedCategory(null)}
                  >
                    <ListItemIcon>
                      <Api />
                    </ListItemIcon>
                    <ListItemText primary="All Endpoints" />
                  </ListItemButton>
                </ListItem>
                {categories.map((category) => (
                  <ListItem key={category} disablePadding>
                    <ListItemButton
                      selected={selectedCategory === category}
                      onClick={() => setSelectedCategory(category)}
                    >
                      <ListItemIcon>
                        <Code />
                      </ListItemIcon>
                      <ListItemText primary={category} />
                    </ListItemButton>
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* API Endpoints */}
        <Grid size={{ xs: 12, lg: 9 }}>
          <Card>
            <CardContent>
              <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: spacing * 2 }}>
                <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)}>
                  <Tab label="Endpoints" />
                  <Tab label="Authentication" />
                  <Tab label="Rate Limits" />
                  <Tab label="Examples" />
                </Tabs>
              </Box>

              {activeTab === 0 && (
                <Box>
                  <Typography variant="h6" gutterBottom>
                    {selectedCategory ? `${selectedCategory} Endpoints` : 'All API Endpoints'}
                  </Typography>
                  <List>
                    {filteredEndpoints.map((endpoint, index) => (
                      <React.Fragment key={`${endpoint.method}-${endpoint.path}`}>
                        <ListItem disablePadding>
                          <ListItemButton>
                            <ListItemIcon>
                              <Chip
                                label={endpoint.method}
                                size="small"
                                color={getMethodColor(endpoint.method) as any}
                              />
                            </ListItemIcon>
                            <ListItemText
                              primary={
                                <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                                  <Box component="span" sx={{ fontFamily: 'monospace', fontWeight: 500, fontSize: '1rem' }}>
                                    {endpoint.path}
                                  </Box>
                                  {endpoint.authentication && (
                                    <Chip label="Auth Required" size="small" variant="outlined" />
                                  )}
                                </Box>
                              }
                              primaryTypographyProps={{ component: 'div' }}
                              secondary={
                                <Box component="div">
                                  <Box component="div" sx={{ mb: 1, fontSize: '0.875rem' }}>
                                    {endpoint.description}
                                  </Box>
                                  <Box component="div" sx={{ color: 'text.secondary', fontSize: '0.75rem' }}>
                                    Rate limit: {endpoint.rateLimit}
                                  </Box>
                                </Box>
                              }
                              secondaryTypographyProps={{ component: 'div' }}
                            />
                          </ListItemButton>
                        </ListItem>
                        {index < filteredEndpoints.length - 1 && <Divider />}
                      </React.Fragment>
                    ))}
                  </List>
                </Box>
              )}

              {activeTab === 1 && (
                <Box>
                  <Typography variant="h6" gutterBottom>
                    Authentication
                  </Typography>
                  <Alert severity="info" sx={{ mb: spacing * 2 }}>
                    <AlertTitle>API Key Authentication</AlertTitle>
                    All API requests require authentication using your API key in the Authorization header.
                  </Alert>
                  <Card variant="outlined" sx={{ mb: spacing * 2 }}>
                    <CardContent>
                      <Typography variant="subtitle2" gutterBottom>
                        Example Request:
                      </Typography>
                      <Box sx={{ 
                        bgcolor: 'grey.100', 
                        p: 2, 
                        borderRadius: 1, 
                        fontFamily: 'monospace',
                        fontSize: '0.875rem',
                        position: 'relative'
                      }}>
                        <Button
                          size="small"
                          startIcon={<ContentCopy />}
                          onClick={() => copyToClipboard('curl -H "Authorization: Bearer YOUR_API_KEY" https://api.example.com/v1/agents')}
                          sx={{ position: 'absolute', top: 8, right: 8 }}
                        >
                          Copy
                        </Button>
                        curl -H "Authorization: Bearer YOUR_API_KEY" https://api.example.com/v1/agents
                      </Box>
                    </CardContent>
                  </Card>
                </Box>
              )}

              {activeTab === 2 && (
                <Box>
                  <Typography variant="h6" gutterBottom>
                    Rate Limits
                  </Typography>
                  <Grid container spacing={spacing}>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="subtitle1" gutterBottom>
                            Standard Plan
                          </Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            • 1,000 requests per hour<br/>
                            • 10,000 requests per day<br/>
                            • 100 concurrent connections
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="subtitle1" gutterBottom>
                            Enterprise Plan
                          </Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            • 10,000 requests per hour<br/>
                            • 100,000 requests per day<br/>
                            • 1,000 concurrent connections
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                  </Grid>
                </Box>
              )}

              {activeTab === 3 && (
                <Box>
                  <Typography variant="h6" gutterBottom>
                    Code Examples
                  </Typography>
                  <Accordion>
                    <AccordionSummary expandIcon={<ExpandMore />}>
                      <Typography variant="subtitle1">JavaScript/TypeScript Example</Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                      <Box sx={{ 
                        bgcolor: 'grey.100', 
                        p: 2, 
                        borderRadius: 1, 
                        fontFamily: 'monospace',
                        fontSize: '0.875rem',
                        position: 'relative'
                      }}>
                        <Button
                          size="small"
                          startIcon={<ContentCopy />}
                          onClick={() => copyToClipboard('import { WebsiteAgentAPI } from "@website-agent/sdk";\n\nconst api = new WebsiteAgentAPI("YOUR_API_KEY");\nconst agents = await api.agents.list();')}
                          sx={{ position: 'absolute', top: 8, right: 8 }}
                        >
                          Copy
                        </Button>
                        {`import { WebsiteAgentAPI } from "@website-agent/sdk";

const api = new WebsiteAgentAPI("YOUR_API_KEY");
const agents = await api.agents.list();`}
                      </Box>
                    </AccordionDetails>
                  </Accordion>
                  <Accordion>
                    <AccordionSummary expandIcon={<ExpandMore />}>
                      <Typography variant="subtitle1">Python Example</Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                      <Box sx={{ 
                        bgcolor: 'grey.100', 
                        p: 2, 
                        borderRadius: 1, 
                        fontFamily: 'monospace',
                        fontSize: '0.875rem',
                        position: 'relative'
                      }}>
                        <Button
                          size="small"
                          startIcon={<ContentCopy />}
                          onClick={() => copyToClipboard('from website_agent import WebsiteAgentAPI\n\napi = WebsiteAgentAPI("YOUR_API_KEY")\nagents = api.agents.list()')}
                          sx={{ position: 'absolute', top: 8, right: 8 }}
                        >
                          Copy
                        </Button>
                        {`from website_agent import WebsiteAgentAPI

api = WebsiteAgentAPI("YOUR_API_KEY")
agents = api.agents.list()`}
                      </Box>
                    </AccordionDetails>
                  </Accordion>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Additional Resources */}
      <Grid container spacing={spacing} sx={{ mt: spacing * 3, width: '100%', overflowX: 'hidden' }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Alert severity="info">
            <AlertTitle>Need Help?</AlertTitle>
            Check out our API tutorials and examples in the Help Center.
            <Box sx={{ mt: 1 }}>
              <Button variant="outlined" size="small" sx={{ mr: 1 }}>
                View Tutorials
              </Button>
              <Button variant="outlined" size="small">
                Contact Support
              </Button>
            </Box>
          </Alert>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Alert severity="success">
            <AlertTitle>Open Source</AlertTitle>
            Our SDKs are open source and available on GitHub.
            <Box sx={{ mt: 1 }}>
              <Button variant="outlined" size="small" startIcon={<GitHub />}>
                View on GitHub
              </Button>
            </Box>
          </Alert>
        </Grid>
      </Grid>
    </Box>
  );
} 