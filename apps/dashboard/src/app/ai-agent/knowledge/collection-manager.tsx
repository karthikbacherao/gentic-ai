'use client';

import * as React from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Switch,
  TextField,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import ArchiveIcon from '@mui/icons-material/Archive';
import type { KnowledgeCollection } from '@/lib/gentic/knowledge/types';

type CollectionManagerProps = {
  collections: KnowledgeCollection[];
  selectedCollectionId: string;
  disabled?: boolean;
  onCreate: (input: { name: string; isDefault?: boolean }) => Promise<boolean>;
  onUpdate: (
    collectionId: string,
    input: { name: string; isDefault?: boolean },
  ) => Promise<boolean>;
  onArchive: (collectionId: string) => Promise<boolean>;
};

export function CollectionManager({
  collections,
  selectedCollectionId,
  disabled,
  onCreate,
  onUpdate,
  onArchive,
}: CollectionManagerProps) {
  const [open, setOpen] = React.useState(false);
  const [mode, setMode] = React.useState<'create' | 'edit'>('create');
  const [name, setName] = React.useState('');
  const [isDefault, setIsDefault] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const selected = collections.find((c) => c.id === selectedCollectionId);

  const openCreate = () => {
    setMode('create');
    setName('');
    setIsDefault(collections.length === 0);
    setOpen(true);
  };

  const openEdit = () => {
    if (!selected) return;
    setMode('edit');
    setName(selected.name);
    setIsDefault(selected.isDefault);
    setOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      const ok =
        mode === 'create'
          ? await onCreate({ name: name.trim(), isDefault })
          : await onUpdate(selectedCollectionId, { name: name.trim(), isDefault });
      if (ok) setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const handleArchive = async () => {
    if (!selectedCollectionId) return;
    setBusy(true);
    try {
      const ok = await onArchive(selectedCollectionId);
      if (ok) setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        <Button size="small" startIcon={<AddIcon />} onClick={openCreate} disabled={disabled}>
          New collection
        </Button>
        <Button
          size="small"
          startIcon={<EditIcon />}
          onClick={openEdit}
          disabled={disabled || !selected}
        >
          Rename
        </Button>
        <Button
          size="small"
          color="warning"
          startIcon={<ArchiveIcon />}
          onClick={() => void handleArchive()}
          disabled={disabled || !selected || collections.length <= 1}
        >
          Archive
        </Button>
      </Stack>

      <Dialog open={open} onClose={() => !busy && setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>{mode === 'create' ? 'Create collection' : 'Edit collection'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              disabled={busy}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  disabled={busy}
                />
              }
              label="Default collection"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="contained" onClick={() => void handleSave()} disabled={busy || !name.trim()}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
