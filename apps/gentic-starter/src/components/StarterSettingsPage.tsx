'use client';

import * as React from 'react';
import { Card, CardContent, Stack, Typography } from '@mui/material';
import { PageHeader, ThemeAppearanceControls } from '@/components/ui';
import { starterIds, starterSettingsPage, starterThemeOptions } from '@/cms/starter';

export default function StarterSettingsPage() {
  const sections = [starterSettingsPage.theming, starterSettingsPage.tenancy, starterSettingsPage.cms];

  return (
    <Stack id={starterIds.settings.page} spacing={3}>
      <PageHeader title={starterSettingsPage.title} subtitle={starterSettingsPage.subtitle} />
      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6" gutterBottom>
            {starterSettingsPage.theming.title}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {starterSettingsPage.theming.body}
          </Typography>
          <ThemeAppearanceControls
            size="medium"
            themeSelectId={starterIds.settings.themeSelect}
            sizingSelectId={starterIds.settings.sizingSelect}
            colorSchemeSelectId={starterIds.settings.colorSchemeSelect}
          />
          <Stack spacing={1} sx={{ mt: 2 }}>
            {starterThemeOptions.items.map((item) => (
              <Typography key={item.id} variant="body2" color="text.secondary">
                <strong>{item.label}:</strong> {item.description}
              </Typography>
            ))}
          </Stack>
        </CardContent>
      </Card>
      {sections.slice(1).map((section) => (
        <Card key={section.title} variant="outlined">
          <CardContent>
            <Typography variant="h6" gutterBottom>
              {section.title}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {section.body}
            </Typography>
          </CardContent>
        </Card>
      ))}
    </Stack>
  );
}
