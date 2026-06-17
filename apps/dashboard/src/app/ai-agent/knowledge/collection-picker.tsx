'use client';

import * as React from 'react';
import {
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import type { KnowledgeCollection } from '@/lib/gentic/knowledge/types';

type CollectionPickerProps = {
  collections: KnowledgeCollection[];
  collectionId: string;
  onChange: (id: string) => void;
  disabled?: boolean;
};

export function CollectionPicker({
  collections,
  collectionId,
  onChange,
  disabled,
}: CollectionPickerProps) {
  if (collections.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No collections yet — add a website or document to create one.
      </Typography>
    );
  }

  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
      <Typography variant="body2" color="text.secondary" sx={{ minWidth: 90 }}>
        Collection
      </Typography>
      <FormControl size="small" sx={{ minWidth: 240 }} disabled={disabled}>
        <InputLabel id="gentic-knowledge-collection-label">Collection</InputLabel>
        <Select
          labelId="gentic-knowledge-collection-label"
          value={collectionId}
          label="Collection"
          onChange={(e) => onChange(e.target.value)}
        >
          {collections.map((c) => (
            <MenuItem key={c.id} value={c.id}>
              {c.name}
              {c.isDefault ? ' (default)' : ''}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      {collectionId ? (
        <Box sx={{ display: { xs: 'none', md: 'block' } }}>
          <Typography variant="caption" color="text.secondary">
            {collections.find((c) => c.id === collectionId)?.publication?.sourceDocumentCount ?? 0}{' '}
            documents indexed
          </Typography>
        </Box>
      ) : null}
    </Stack>
  );
}
