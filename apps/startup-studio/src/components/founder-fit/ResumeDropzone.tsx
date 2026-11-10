'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { founderFitIds, profileFormCopy } from '@/cms/founder-fit';

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

type Props = {
  filename?: string | null;
  onUploaded: (result: { uploadId: string; filename: string }) => void;
};

export function ResumeDropzone({ filename, onUploaded }: Props) {
  const ids = founderFitIds.section('profile');
  const inputId = ids.field('resume-upload');
  const labelId = ids.fieldLabel('resume-upload');
  const errorId = `${inputId}-error`;
  const [error, setError] = React.useState<string | null>(null);
  const [uploading, setUploading] = React.useState(false);

  async function handleFile(file: File | null) {
    if (!file) return;
    setError(null);
    if (file.size > MAX_BYTES) {
      setError('File must be 10MB or smaller.');
      return;
    }
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.pdf') && !lower.endsWith('.docx')) {
      setError('Only PDF or DOCX files are supported.');
      return;
    }

    setUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const response = await fetch('/api/founder-fit/uploads', {
        method: 'POST',
        body,
        credentials: 'same-origin',
      });
      const data = (await response.json().catch(() => null)) as
        | { error?: string; upload?: { id: string; filename: string } }
        | null;
      if (!response.ok || !data?.upload) {
        setError(data?.error || 'Upload failed. Try again.');
        return;
      }
      onUploaded({ uploadId: data.upload.id, filename: data.upload.filename });
    } catch {
      setError('Network error during upload.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <Box
      sx={{
        border: '1px dashed',
        borderColor: error ? 'error.main' : 'divider',
        borderRadius: 2,
        p: 2,
        mb: 2,
      }}
    >
      <Typography id={labelId} variant="subtitle2" gutterBottom>
        {profileFormCopy.uploadLabel}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        {profileFormCopy.uploadHint}
      </Typography>
      <Button component="label" variant="outlined" disabled={uploading} htmlFor={inputId}>
        {uploading ? 'Uploading…' : filename ? 'Replace file' : 'Choose file'}
        <input
          id={inputId}
          name="resume"
          type="file"
          accept={ACCEPT}
          hidden
          aria-labelledby={labelId}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => handleFile(event.target.files?.[0] ?? null)}
        />
      </Button>
      {filename ? (
        <Typography variant="body2" sx={{ mt: 1 }}>
          Uploaded: <strong>{filename}</strong>
        </Typography>
      ) : null}
      {error ? (
        <Alert id={errorId} severity="error" sx={{ mt: 1.5 }}>
          {error}
        </Alert>
      ) : null}
    </Box>
  );
}
