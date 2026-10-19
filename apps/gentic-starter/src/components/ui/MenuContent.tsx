'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';

export type ShellMenuItem = {
  name: string;
  url: string;
  icon: React.ReactNode;
  section: string;
};

export default function MenuContent({ menuItems }: { menuItems: ShellMenuItem[] }) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <Stack sx={{ flexGrow: 1, p: 1 }}>
      <List dense>
        {menuItems.map((item) => {
          const selected = pathname === item.url;
          return (
            <ListItem key={item.url} disablePadding sx={{ display: 'block' }}>
              <ListItemButton selected={selected} onClick={() => router.push(item.url)} sx={{ minHeight: 44, px: 2 }}>
                <ListItemIcon sx={{ minWidth: 0, mr: 2, justifyContent: 'center' }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.name} primaryTypographyProps={{ fontWeight: selected ? 600 : 400 }} />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>
    </Stack>
  );
}
