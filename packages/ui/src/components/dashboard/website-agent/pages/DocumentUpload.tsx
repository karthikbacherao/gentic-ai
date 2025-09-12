// @ts-nocheck
"use client";

import * as React from 'react';
import { styled } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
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
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import LinearProgress from '@mui/material/LinearProgress';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import DownloadIcon from '@mui/icons-material/Download';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import ErrorIcon from '@mui/icons-material/Error';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SyncIcon from '@mui/icons-material/Sync';
import PauseIcon from '@mui/icons-material/Pause';
import { useWebsiteAgentContext } from '../context/WebsiteAgentContext';
import StatCard from '../components/StatCard';
import { documentUploadStats, uploadedDocuments, supportedFileTypes, documentTags, UploadedDocument } from './demo-data/documentUploadData';

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'completed':
      return <CheckCircleIcon color="success" />;
    case 'processing':
      return <SyncIcon color="primary" />;
    case 'uploading':
      return <CloudUploadIcon color="primary" />;
    case 'error':
      return <ErrorIcon color="error" />;
    case 'queued':
      return <PauseIcon color="disabled" />;
    default:
      return <CheckCircleIcon />;
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'completed':
      return 'success';
    case 'processing':
      return 'primary';
    case 'uploading':
      return 'primary';
    case 'error':
      return 'error';
    case 'queued':
      return 'default';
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
    case 'txt':
      return '📄';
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

export default function DocumentUpload() {
  const { setSelectedPage } = useWebsiteAgentContext();
  const [uploadDialogOpen, setUploadDialogOpen] = React.useState(false);
  const [selectedDocument, setSelectedDocument] = React.useState<UploadedDocument | null>(null);
  const [selectedTags, setSelectedTags] = React.useState<string[]>([]);
  const [selectedAgents, setSelectedAgents] = React.useState<string[]>([]);
  const [snackbar, setSnackbar] = React.useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'info',
  });

  const handleUploadDocument = () => {
    setUploadDialogOpen(true);
  };

  const handleViewDocument = (document: UploadedDocument) => {
    setSnackbar({
      open: true,
      message: `Opening "${document.name}"...`,
      severity: 'info',
    });
  };

  const handleDownloadDocument = (document: UploadedDocument) => {
    setSnackbar({
      open: true,
      message: `Downloading "${document.name}"...`,
      severity: 'info',
    });
  };

  const handleDeleteDocument = (document: UploadedDocument) => {
    setSnackbar({
      open: true,
      message: `Document "${document.name}" deleted`,
      severity: 'success',
    });
  };

  const handleRetryProcessing = (document: UploadedDocument) => {
    setSnackbar({
      open: true,
      message: `Retrying processing for "${document.name}"...`,
      severity: 'info',
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const formatFileSize = (sizeInMB: number) => {
    return `${sizeInMB.toFixed(1)} MB`;
  };

  const stats = [
    {
      title: 'Total Documents',
      value: documentUploadStats.totalDocuments.toString(),
      trend: 'up',
      trendValue: '+3',
      interval: 'this week',
      data: [20, 21, 22, 23, 24, 24, 24],
    },
    {
      title: 'Total Size',
      value: `${documentUploadStats.totalSize} MB`,
      trend: 'up',
      trendValue: '+12.5 MB',
      interval: 'this week',
      data: [140, 145, 150, 152, 154, 156, 156.7],
    },
    {
      title: 'Processing Queue',
      value: documentUploadStats.processingQueue.toString(),
      trend: 'down',
      trendValue: '-1',
      interval: 'this hour',
      data: [3, 2, 2, 1, 1, 1, 2],
    },
    {
      title: 'Completed Today',
      value: documentUploadStats.completedToday.toString(),
      trend: 'up',
      trendValue: '+2',
      interval: 'today',
      data: [3, 4, 5, 5, 5, 5, 5],
    },
  ] as const;

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Document Upload
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Upload and manage documents for your knowledge base
        </Typography>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {stats.map((stat, index) => (
          <Grid key={index} size={{ xs: 12, sm: 6, lg: 3 }}>
            <StatCard {...stat} data={[...stat.data]} />
          </Grid>
        ))}
      </Grid>

      {/* Controls */}
      <Box sx={{ mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleUploadDocument}
        >
          Upload Documents
        </Button>
        
        <Button
          variant="outlined"
          startIcon={<CloudUploadIcon />}
          onClick={() => setSnackbar({ open: true, message: 'Processing all queued documents...', severity: 'info' })}
        >
          Process Queue
        </Button>

        <Typography variant="body2" color="text.secondary" sx={{ ml: 'auto' }}>
          Avg processing time: {documentUploadStats.averageProcessingTime} minutes
        </Typography>
      </Box>

      {/* Supported File Types */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle2" gutterBottom>
          Supported File Types:
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {supportedFileTypes.map((fileType) => (
            <Chip
              key={fileType.type}
              label={`${fileType.icon} ${fileType.name} (max ${fileType.maxSize}MB)`}
              size="small"
              variant="outlined"
            />
          ))}
        </Box>
      </Box>

      {/* Documents Table */}
      <TableContainer component={Paper} sx={{ mb: 3 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Document</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Size</TableCell>
              <TableCell>Pages/Words</TableCell>
              <TableCell>Uploaded</TableCell>
              <TableCell>Processed</TableCell>
              <TableCell>Tags</TableCell>
              <TableCell>Connected Agents</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {uploadedDocuments.map((document) => (
              <TableRow key={document.id} hover>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography variant="h6" component="span">
                      {getFileTypeIcon(document.type)}
                    </Typography>
                    <Box>
                      <Typography variant="subtitle2" gutterBottom>
                        {document.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {document.originalName}
                      </Typography>
                    </Box>
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {getStatusIcon(document.status)}
                    <Chip
                      label={document.status}
                      size="small"
                      color={getStatusColor(document.status)}
                      variant="outlined"
                    />
                  </Box>
                  {document.status === 'uploading' && document.uploadProgress && (
                    <Box sx={{ mt: 1 }}>
                      <LinearProgress
                        variant="determinate"
                        value={document.uploadProgress}
                        size="small"
                      />
                      <Typography variant="caption" color="text.secondary">
                        {document.uploadProgress}%
                      </Typography>
                    </Box>
                  )}
                  {document.status === 'processing' && document.processingProgress && (
                    <Box sx={{ mt: 1 }}>
                      <LinearProgress
                        variant="determinate"
                        value={document.processingProgress}
                        size="small"
                      />
                      <Typography variant="caption" color="text.secondary">
                        {document.processingProgress}%
                      </Typography>
                    </Box>
                  )}
                  {document.status === 'error' && document.errorMessage && (
                    <Typography variant="caption" color="error" display="block">
                      {document.errorMessage}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {formatFileSize(document.size)}
                  </Typography>
                </TableCell>
                <TableCell>
                  {document.pages && (
                    <Typography variant="body2">
                      {document.pages} pages
                    </Typography>
                  )}
                  {document.wordCount && (
                    <Typography variant="caption" color="text.secondary" display="block">
                      {document.wordCount.toLocaleString()} words
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {formatDate(document.uploadedAt)}
                  </Typography>
                </TableCell>
                <TableCell>
                  {document.processedAt ? (
                    <Typography variant="body2">
                      {formatDate(document.processedAt)}
                    </Typography>
                  ) : (
                    <Typography variant="caption" color="text.secondary">
                      Pending
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {document.tags.slice(0, 2).map((tag, index) => (
                      <Chip
                        key={index}
                        label={tag}
                        size="small"
                        variant="outlined"
                      />
                    ))}
                    {document.tags.length > 2 && (
                      <Chip
                        label={`+${document.tags.length - 2}`}
                        size="small"
                        variant="outlined"
                      />
                    )}
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                    {document.connectedAgents.slice(0, 2).map((agent, index) => (
                      <Chip
                        key={index}
                        label={agent}
                        size="small"
                        variant="outlined"
                        color="primary"
                      />
                    ))}
                    {document.connectedAgents.length > 2 && (
                      <Chip
                        label={`+${document.connectedAgents.length - 2} more`}
                        size="small"
                        variant="outlined"
                      />
                    )}
                  </Box>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Tooltip title="View document">
                      <IconButton
                        size="small"
                        onClick={() => handleViewDocument(document)}
                        disabled={document.status !== 'completed'}
                      >
                        <VisibilityIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Download document">
                      <IconButton
                        size="small"
                        onClick={() => handleDownloadDocument(document)}
                        disabled={document.status !== 'completed'}
                      >
                        <DownloadIcon />
                      </IconButton>
                    </Tooltip>
                    {document.status === 'error' && (
                      <Tooltip title="Retry processing">
                        <IconButton
                          size="small"
                          onClick={() => handleRetryProcessing(document)}
                          color="primary"
                        >
                          <SyncIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                    <Tooltip title="Delete document">
                      <IconButton
                        size="small"
                        onClick={() => handleDeleteDocument(document)}
                        color="error"
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Upload Dialog */}
      <Dialog open={uploadDialogOpen} onClose={() => setUploadDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Upload Documents</DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid xs={12}>
              <Box
                sx={{
                  border: '2px dashed',
                  borderColor: 'grey.300',
                  borderRadius: 2,
                  p: 4,
                  textAlign: 'center',
                  bgcolor: 'grey.50',
                  '&:hover': {
                    borderColor: 'primary.main',
                    bgcolor: 'primary.50',
                  },
                }}
              >
                <CloudUploadIcon sx={{ fontSize: 48, color: 'grey.400', mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  Drop files here or click to browse
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Supported formats: PDF, DOCX, TXT, CSV, PPTX, XLSX
                </Typography>
                <Button variant="contained" sx={{ mt: 2 }}>
                  Choose Files
                </Button>
              </Box>
            </Grid>
            <Grid xs={12}>
              <TextField
                fullWidth
                label="Document Name (optional)"
                placeholder="Leave empty to use original filename"
              />
            </Grid>
            <Grid xs={12}>
              <FormControl fullWidth>
                <InputLabel>Tags</InputLabel>
                <Select
                  label="Tags"
                  multiple
                  value={selectedTags}
                  onChange={(event) => setSelectedTags(event.target.value as string[])}
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {selected.map((value) => (
                        <Chip key={value} label={value} size="small" />
                      ))}
                    </Box>
                  )}
                >
                  {documentTags.map((tag) => (
                    <MenuItem key={tag} value={tag}>
                      {tag}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid xs={12}>
              <FormControl fullWidth>
                <InputLabel>Connect to Agents</InputLabel>
                <Select
                  label="Connect to Agents"
                  multiple
                  value={selectedAgents}
                  onChange={(event) => setSelectedAgents(event.target.value as string[])}
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {selected.map((value) => (
                        <Chip key={value} label={value} size="small" color="primary" />
                      ))}
                    </Box>
                  )}
                >
                  <MenuItem value="Customer Support Agent">Customer Support Agent</MenuItem>
                  <MenuItem value="Sales Agent">Sales Agent</MenuItem>
                  <MenuItem value="HR Agent">HR Agent</MenuItem>
                  <MenuItem value="Technical Support Agent">Technical Support Agent</MenuItem>
                  <MenuItem value="Analytics Agent">Analytics Agent</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid xs={12}>
              <FormControlLabel
                control={<Checkbox defaultChecked />}
                label="Process immediately after upload"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadDialogOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              setUploadDialogOpen(false);
              setSnackbar({
                open: true,
                message: 'Documents uploaded successfully',
                severity: 'success',
              });
            }}
            variant="contained"
          >
            Upload Documents
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
} 