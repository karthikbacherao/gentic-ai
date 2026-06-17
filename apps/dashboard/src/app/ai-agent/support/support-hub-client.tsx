// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import { useRouter } from 'next/navigation';
import { genticSupportPage } from '@/cms/gentic-dashboard';

export default function SupportHubClient() {
  const router = useRouter();

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1100px' } }}>
      <Typography variant="h4" gutterBottom>
        {genticSupportPage.title}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        {genticSupportPage.subtitle}
      </Typography>

      <Grid container spacing={3}>
        {genticSupportPage.categories.map((category) => (
          <Grid key={category.id} size={{ xs: 12, sm: 6 }}>
            <Card sx={{ cursor: 'pointer', '&:hover': { boxShadow: 3 } }} onClick={() => router.push(category.path)}>
              <CardContent>
                <Typography variant="h6">{category.title}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {category.description}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}

export function SupportHelpClient() {
  return (
    <Box sx={{ maxWidth: 800 }}>
      <Typography variant="h4" gutterBottom>
        Help center
      </Typography>
      <List>
        {genticSupportPage.helpTopics.map((topic) => (
          <ListItem key={topic} divider>
            <ListItemText primary={topic} />
          </ListItem>
        ))}
      </List>
    </Box>
  );
}

export function SupportApiDocsClient() {
  return (
    <Box sx={{ maxWidth: 800 }}>
      <Typography variant="h4" gutterBottom>
        API docs
      </Typography>
      <List>
        {genticSupportPage.apiDocSections.map((section) => (
          <ListItem key={section.path} divider>
            <ListItemText primary={section.title} secondary={section.path} />
          </ListItem>
        ))}
      </List>
    </Box>
  );
}

export function SupportContactClient() {
  return (
    <Box sx={{ maxWidth: 600 }}>
      <Typography variant="h4" gutterBottom>
        Contact support
      </Typography>
      <Typography>
        Email{' '}
        <Typography component="a" href={`mailto:${genticSupportPage.contactEmail}`}>
          {genticSupportPage.contactEmail}
        </Typography>{' '}
        for platform assistance.
      </Typography>
    </Box>
  );
}

export function SupportTrainingClient() {
  return (
    <Box sx={{ maxWidth: 800 }}>
      <Typography variant="h4" gutterBottom>
        Training
      </Typography>
      <List>
        {genticSupportPage.trainingLinks.map((link) => (
          <ListItem key={link.label} divider>
            <ListItemText primary={link.label} secondary={link.href} />
          </ListItem>
        ))}
      </List>
    </Box>
  );
}
