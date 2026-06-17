'use client';

import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Link from 'next/link';
import { genticArchivedDemoRoutes } from '@/cms/gentic-dashboard';

type ArchivedDemoRouteBannerProps = {
  treeLabel: string;
};

export default function ArchivedDemoRouteBanner({ treeLabel }: ArchivedDemoRouteBannerProps) {
  return (
    <Alert severity="warning" sx={{ m: 2, borderRadius: 2 }}>
      <AlertTitle>{genticArchivedDemoRoutes.title.replace('{tree}', treeLabel)}</AlertTitle>
      {genticArchivedDemoRoutes.body}
      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 1.5 }}>
        {genticArchivedDemoRoutes.links.map((link) => (
          <Button key={link.href} component={Link} href={link.href} size="small" variant="outlined">
            {link.label}
          </Button>
        ))}
      </Stack>
    </Alert>
  );
}
