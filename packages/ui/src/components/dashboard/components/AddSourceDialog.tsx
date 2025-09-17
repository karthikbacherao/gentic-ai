// @ts-nocheck
"use client";

import * as React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Tabs,
  Tab,
  TextField,
  Stack,
  Typography,
  Box,
} from '@mui/material';

export type AddSourceDialogProps = {
  open: boolean;
  onClose: () => void;
  onAdd: (payload: { type: 'URL' | 'File'; value: string }) => void;
};

export default function AddSourceDialog({ open, onClose, onAdd }: AddSourceDialogProps) {
  const [tab, setTab] = React.useState(0);
  const [url, setUrl] = React.useState('');
  const [fileName, setFileName] = React.useState('');

  const handleAdd = () => {
    if (tab === 0) {
      if (!url) return;
      onAdd({ type: 'URL', value: url });
    } else {
      if (!fileName) return;
      onAdd({ type: 'File', value: fileName });
    }
    // reset
    setUrl('');
    setFileName('');
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Add Knowledge Source</DialogTitle>
      <DialogContent dividers>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
          <Tab label="Add URL" />
          <Tab label="Upload File" />
        </Tabs>
        {tab === 0 ? (
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Enter a URL to crawl (e.g., FAQ page, docs, blog).
            </Typography>
            <TextField
              label="URL"
              placeholder="https://example.com/faq"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              fullWidth
            />
          </Stack>
        ) : (
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              For demo, type a filename. (File upload wiring will be added later.)
            </Typography>
            <TextField
              label="File name"
              placeholder="Product_FAQ.pdf"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              fullWidth
            />
            <Box />
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={handleAdd} disabled={tab === 0 ? !url : !fileName}>
          Add
        </Button>
      </DialogActions>
    </Dialog>
  );
}


