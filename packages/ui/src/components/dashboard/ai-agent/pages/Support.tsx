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
  Divider,
  Chip,
  Button,
  Alert,
  AlertTitle,
} from '@mui/material';
import {
  HelpCenter,
  Book,
  ContactSupport,
  School,
  Search,
  Article,
  VideoLibrary,
  Code,
  Support,
  TrendingUp,
} from '@mui/icons-material';
import { useRouter } from 'next/navigation';
import { shellPath, type ShellPageProps } from './shell-page-props';

interface SupportProps extends ShellPageProps {
  variant?: 'standard' | 'compact' | 'dense';
  categories?: SupportCategory[];
  quickLinks?: Array<{ title: string; description: string; url: string }>;
}

interface SupportCategory {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  page: string;
  color: string;
  articles?: number;
  videos?: number;
}

const supportCategories: SupportCategory[] = [
  {
    id: 'help',
    title: 'Help Center',
    description: 'Find answers to common questions and learn how to use the platform',
    icon: <HelpCenter />,
    page: 'support/help',
    color: 'primary.main',
    articles: 45,
    videos: 12,
  },
  {
    id: 'api',
    title: 'API Documentation',
    description: 'Comprehensive API reference and integration guides for developers',
    icon: <Book />,
    page: 'support/api-docs',
    color: 'secondary.main',
    articles: 23,
    videos: 8,
  },
  {
    id: 'contact',
    title: 'Contact Support',
    description: 'Get help from our support team via chat, email, or phone',
    icon: <ContactSupport />,
    page: 'support/contact',
    color: 'success.main',
  },
  {
    id: 'training',
    title: 'Training Resources',
    description: 'Video tutorials, webinars, and learning materials',
    icon: <School />,
    page: 'support/training',
    color: 'warning.main',
    articles: 18,
    videos: 25,
  },
];

const defaultQuickLinks = [
  {
    title: 'Getting Started Guide',
    description: 'Learn the basics of creating your first AI agent',
    icon: <TrendingUp />,
    url: '/support/help/getting-started',
  },
  {
    title: 'API Quick Start',
    description: 'Integrate our API into your application',
    icon: <Code />,
    url: '/support/api-docs/quick-start',
  },
  {
    title: 'Best Practices',
    description: 'Tips and best practices for optimal agent performance',
    icon: <Article />,
    url: '/support/help/best-practices',
  },
  {
    title: 'Video Tutorials',
    description: 'Step-by-step video guides for common tasks',
    icon: <VideoLibrary />,
    url: '/support/training/videos',
  },
];

export default function Support({
  variant = 'standard',
  title = 'Support & Documentation',
  subtitle = 'Find help, documentation, and resources to get the most out of your AI agents.',
  basePath = '/support',
  categories: categoriesOverride,
  quickLinks: quickLinksOverride,
}: SupportProps = {}) {
  const router = useRouter();
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;
  const categories = categoriesOverride ?? supportCategories;
  const quickLinks = quickLinksOverride ?? defaultQuickLinks;

  const handleSupportClick = (page: string) => {
    router.push(page.startsWith('/') ? page : shellPath(basePath, page));
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        {title}
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 3 }}>
        {subtitle}
      </Typography>

      {/* Search Bar */}
      <Card sx={{ mb: spacing * 3 }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Search sx={{ color: 'text.secondary' }} />
            <Typography variant="h6">
              How can we help you today?
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Search our knowledge base for articles, tutorials, and solutions
          </Typography>
        </CardContent>
      </Card>

      {/* Support Categories */}
      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden', mb: spacing * 3 }}>
        {supportCategories.map((category) => (
          <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={category.id}>
            <Card 
              sx={{ 
                height: '100%',
                cursor: 'pointer',
                transition: 'all 0.2s ease-in-out',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow: 3,
                },
              }}
              onClick={() => handleSupportClick(category.page)}
            >
              <CardContent sx={{ textAlign: 'center', p: spacing * 2 }}>
                <Avatar 
                  sx={{ 
                    width: 64, 
                    height: 64, 
                    mx: 'auto', 
                    mb: 2,
                    bgcolor: category.color,
                  }}
                >
                  {category.icon}
                </Avatar>
                <Typography variant="h6" gutterBottom>
                  {category.title}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {category.description}
                </Typography>
                {(category.articles || category.videos) && (
                  <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                    {category.articles && (
                      <Chip label={`${category.articles} articles`} size="small" />
                    )}
                    {category.videos && (
                      <Chip label={`${category.videos} videos`} size="small" />
                    )}
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Quick Links */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
            Quick Links
          </Typography>
          <List>
            {quickLinks.map((link, index) => (
              <React.Fragment key={link.title}>
                <ListItem disablePadding>
                  <ListItemButton onClick={() => handleSupportClick(link.url)}>
                    <ListItemIcon>
                      <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
                        {link.icon}
                      </Avatar>
                    </ListItemIcon>
                    <ListItemText 
                      primary={link.title}
                      secondary={link.description}
                    />
                  </ListItemButton>
                </ListItem>
                {index < quickLinks.length - 1 && <Divider />}
              </React.Fragment>
            ))}
          </List>
        </CardContent>
      </Card>

      {/* Support Information */}
      <Grid container spacing={spacing} sx={{ mt: spacing * 3, width: '100%', overflowX: 'hidden' }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Alert severity="info">
            <AlertTitle>Need Immediate Help?</AlertTitle>
            Our support team is available 24/7 to assist you with any questions or issues.
            <Box sx={{ mt: 1 }}>
              <Button variant="outlined" size="small" sx={{ mr: 1 }}>
                Live Chat
              </Button>
              <Button variant="outlined" size="small">
                Schedule Call
              </Button>
            </Box>
          </Alert>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Alert severity="success">
            <AlertTitle>Community & Resources</AlertTitle>
            Join our community forum, attend webinars, and access exclusive training materials.
            <Box sx={{ mt: 1 }}>
              <Button variant="outlined" size="small" sx={{ mr: 1 }}>
                Community Forum
              </Button>
              <Button variant="outlined" size="small">
                Webinars
              </Button>
            </Box>
          </Alert>
        </Grid>
      </Grid>
    </Box>
  );
} 