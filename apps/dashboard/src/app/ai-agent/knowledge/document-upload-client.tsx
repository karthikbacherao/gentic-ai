// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import LinearProgress from '@mui/material/LinearProgress';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import RefreshIcon from '@mui/icons-material/Refresh';
import ErrorIcon from '@mui/icons-material/Error';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SyncIcon from '@mui/icons-material/Sync';
import PauseIcon from '@mui/icons-material/Pause';
import { StatCard } from '@repo/ui/dashboard/ai-agent';

const supportedFileTypes = ['PDF', 'DOCX', 'TXT', 'CSV', 'PPTX', 'XLSX'];
import { CollectionPicker } from './collection-picker';
import { computeDocumentStats, mapJobToUploadedDocument } from '@/lib/gentic/knowledge/map-sources';
import { useKnowledgeOps } from '@/lib/gentic/knowledge/use-knowledge-ops';
import { KnowledgeHubSkeleton } from '@/lib/ui/loading-states';

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'completed':
      return <CheckCircleIcon color="success" />;
    case 'processing':
      return <SyncIcon color="primary" />;
    case 'error':
      return <ErrorIcon color="error" />;
    case 'queued':
      return <PauseIcon color="disabled" />;
    default:
      return <CloudUploadIcon color="primary" />;
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'completed':
      return 'success';
    case 'processing':
      return 'primary';
    case 'error':
      return 'error';
    default:
      return 'default';
  }
};

const getFileTypeIcon = (type: string) => {
  switch (type) {
    case 'pdf':
      return '📄';
    case 'docx':
      return '📝';
    case 'csv':
      return '📊';
    case 'pptx':
      return '📊';
    case 'xlsx':
      return '📈';
    default:
      return '📄';
  }
};

export default function DocumentUploadClient() {
  const ops = useKnowledgeOps();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const fileJobs = React.useMemo(
    () => ops.jobs.filter((j) => j.jobType === 'INGEST_FILE'),
    [ops.jobs],
  );

  const documents = React.useMemo(
    () => fileJobs.map((j) => mapJobToUploadedDocument(j, ops.jobProgress)),
    [fileJobs, ops.jobProgress],
  );

  const uploadStats = computeDocumentStats(documents);

  const stats = [
    {
      title: 'Total Documents',
      value: uploadStats.totalDocuments.toString(),
      trend: 'up',
      trendValue: '—',
      interval: 'uploaded',
      data: Array.from({ length: 7 }, () => uploadStats.totalDocuments),
    },
    {
      title: 'Processing Queue',
      value: uploadStats.processingQueue.toString(),
      trend: 'neutral',
      trendValue: '—',
      interval: 'active',
      data: Array.from({ length: 7 }, () => uploadStats.processingQueue),
    },
    {
      title: 'Completed Today',
      value: uploadStats.completedToday.toString(),
      trend: 'up',
      trendValue: '—',
      interval: 'today',
      data: Array.from({ length: 7 }, () => uploadStats.completedToday),
    },
    {
      title: 'Supported Formats',
      value: String(uploadStats.supportedFormats.length),
      trend: 'neutral',
      trendValue: '—',
      interval: 'types',
      data: Array.from({ length: 7 }, () => uploadStats.supportedFormats.length),
    },
  ] as const;

  const formatDate = (dateString: string) => {
    const d = new Date(dateString);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    void ops.uploadFiles(e.target.files);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (ops.authLoading || ops.loading) {
    return <KnowledgeHubSkeleton />;
  }

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Document Upload
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Upload files to ingest into your knowledge collections
        </Typography>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <CollectionPicker
            collections={ops.collections}
            collectionId={ops.collectionId}
            onChange={ops.setCollectionId}
            disabled={ops.submitting}
          />
        </CardContent>
      </Card>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        {stats.map((stat, index) => (
          <Grid key={index} size={{ xs: 12, sm: 6, lg: 3 }}>
            <StatCard {...stat} data={[...stat.data]} />
          </Grid>
        ))}
      </Grid>

      <Box sx={{ mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          hidden
          accept=".pdf,.doc,.docx,.txt,.csv,.ppt,.pptx,.xls,.xlsx"
          onChange={handleFileChange}
        />
        <Button
          variant="contained"
          startIcon={<CloudUploadIcon />}
          onClick={() => fileInputRef.current?.click()}
          disabled={ops.submitting}
        >
          Upload Documents
        </Button>
        <Button variant="text" onClick={() => void ops.refresh()} disabled={ops.submitting}>
          Reload
        </Button>
        <Typography variant="body2" color="text.secondary" sx={{ ml: 'auto' }}>
          {supportedFileTypes.slice(0, 4).join(', ')} and more
        </Typography>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Document</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Uploaded</TableCell>
              <TableCell>Processed</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {documents.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                  <Typography color="text.secondary">
                    No uploaded documents yet. Use Upload Documents to ingest files.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              documents.map((doc) => (
                <TableRow key={doc.id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography>{getFileTypeIcon(doc.type)}</Typography>
                      <Box>
                        <Typography variant="subtitle2">{doc.name}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {doc.originalName}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      {getStatusIcon(doc.status)}
                      <Chip
                        label={doc.status}
                        size="small"
                        color={getStatusColor(doc.status)}
                        variant="outlined"
                      />
                    </Box>
                    {(doc.status === 'processing' || doc.status === 'queued') &&
                    doc.processingProgress != null ? (
                      <Box sx={{ mt: 1, maxWidth: 160 }}>
                        <LinearProgress variant="determinate" value={doc.processingProgress} />
                      </Box>
                    ) : null}
                    {doc.errorMessage ? (
                      <Typography variant="caption" color="error" display="block">
                        {doc.errorMessage}
                      </Typography>
                    ) : null}
                  </TableCell>
                  <TableCell>{formatDate(doc.uploadedAt)}</TableCell>
                  <TableCell>{doc.processedAt ? formatDate(doc.processedAt) : '—'}</TableCell>
                  <TableCell>
                    <Tooltip title="Re-ingest">
                      <IconButton
                        size="small"
                        disabled={ops.submitting}
                        onClick={() => void ops.reingest(doc.id)}
                      >
                        <RefreshIcon />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Snackbar
        open={Boolean(ops.message)}
        autoHideDuration={6000}
        onClose={() => ops.setMessage(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        {ops.message ? (
          <Alert
            onClose={() => ops.setMessage(null)}
            severity={ops.message.type === 'info' ? 'info' : ops.message.type}
            sx={{ width: '100%' }}
          >
            {ops.message.text}
          </Alert>
        ) : undefined}
      </Snackbar>
    </Box>
  );
}
