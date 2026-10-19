'use client';

import * as React from 'react';
import {
  Alert,
  Button,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { PageHeader, StatusChip } from '@/components/ui';
import { starterIds, starterItemsPage } from '@/cms/starter';
import type { Item } from '@/lib/items/types';

export default function StarterItemsPage() {
  const [items, setItems] = React.useState<Item[]>([]);
  const [title, setTitle] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  const loadItems = React.useCallback(async () => {
    const response = await fetch('/api/items');
    if (!response.ok) {
      setError(starterItemsPage.loadError);
      return;
    }
    const payload = (await response.json()) as { items: Item[] };
    setItems(payload.items);
    setError(null);
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    loadItems()
      .catch(() => {
        if (!cancelled) setError(starterItemsPage.loadError);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loadItems]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const response = await fetch('/api/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    });
    if (!response.ok) {
      setError(starterItemsPage.saveError);
      return;
    }
    setTitle('');
    await loadItems();
  }

  async function handleDelete(id: string) {
    const response = await fetch(`/api/items/${id}`, { method: 'DELETE' });
    if (!response.ok) {
      setError(starterItemsPage.saveError);
      return;
    }
    await loadItems();
  }

  return (
    <Stack id={starterIds.items.page} spacing={3}>
      <PageHeader title={starterItemsPage.title} subtitle={starterItemsPage.subtitle} />
      {error ? (
        <Alert id={starterIds.items.error} severity="error">
          {error}
        </Alert>
      ) : null}
      <Stack
        id={starterIds.items.form}
        component="form"
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        alignItems={{ sm: 'flex-end' }}
        onSubmit={handleSubmit}
      >
        <TextField
          id={starterIds.items.title}
          label={starterItemsPage.titleFieldLabel}
          placeholder={starterItemsPage.titlePlaceholder}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
          fullWidth
        />
        <Button id={starterIds.items.submit} type="submit" variant="contained">
          {starterItemsPage.addLabel}
        </Button>
      </Stack>
      {loading ? null : items.length === 0 ? (
        <Typography id={starterIds.items.empty} color="text.secondary">
          {starterItemsPage.emptyState}
        </Typography>
      ) : (
        <Table id={starterIds.items.table} size="small">
          <TableHead>
            <TableRow>
              <TableCell>Title</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{item.title}</TableCell>
                <TableCell>
                  <StatusChip status={item.status === 'done' ? 'Ready' : 'Processing'} />
                </TableCell>
                <TableCell align="right">
                  <IconButton
                    aria-label={starterItemsPage.deleteLabel}
                    onClick={() => handleDelete(item.id)}
                    size="small"
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Stack>
  );
}
