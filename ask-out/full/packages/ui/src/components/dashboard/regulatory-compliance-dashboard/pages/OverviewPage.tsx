// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import { Grid } from '@mui/material';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import {
  DashboardCard,
  StatusBadge,
  ProgressBar,
  DataTable,
  Modal,
  TextInput,
  FileUpload,
  Spinner,
} from '../components';
import { GridColDef } from '@mui/x-data-grid';

// Sample data for demonstration
const sampleRows = [
  { id: 1, filing: 'MGT-7', dueDate: '2024-03-31', status: 'Pending', company: 'TechCorp Pvt Ltd' },
  { id: 2, filing: 'AOC-4', dueDate: '2024-04-30', status: 'Completed', company: 'TechCorp Pvt Ltd' },
  { id: 3, filing: 'DIR-3 KYC', dueDate: '2024-05-15', status: 'Overdue', company: 'TechCorp Pvt Ltd' },
  { id: 4, filing: 'GST Return', dueDate: '2024-04-20', status: 'Pending', company: 'TechCorp Pvt Ltd' },
];

const sampleColumns: GridColDef[] = [
  { field: 'filing', headerName: 'Filing Type', width: 150 },
  { field: 'dueDate', headerName: 'Due Date', width: 120 },
  { 
    field: 'status', 
    headerName: 'Status', 
    width: 120,
    renderCell: (params) => {
      const statusMap = {
        'Pending': 'pending',
        'Completed': 'compliant',
        'Overdue': 'overdue',
      } as const;
      return (
        <StatusBadge
          status={statusMap[params.value as keyof typeof statusMap] || 'pending'}
          label={params.value}
          size="small"
        />
      );
    }
  },
  { field: 'company', headerName: 'Company', width: 200 },
];

export default function OverviewPage() {
  const theme = useTheme();
  const [modalOpen, setModalOpen] = React.useState(false);
  const [textValue, setTextValue] = React.useState('');
  const [files, setFiles] = React.useState<File[]>([]);
  const [loading, setLoading] = React.useState(false);

  const handleShowSpinner = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 3000);
  };

  return (
    <Box sx={{ width: '100%' }}>
      <Typography
        variant="h5"
        component="h2"
        sx={{
          fontSize: theme.sizing === 'dense' ? '1.25rem' : theme.sizing === 'compact' ? '1.125rem' : '1.5rem',
          fontWeight: 600,
          mb: 3,
        }}
      >
        Regulatory Compliance Dashboard - Component Showcase
      </Typography>

      <Grid container spacing={3}>
        {/* DashboardCard Examples */}
        <Grid item xs={12} md={6} lg={4}>
          <DashboardCard
            title="Compliance Status"
            subtitle="Overall compliance score"
            headerAction={
              <StatusBadge status="compliant" label="85%" size="small" />
            }
          >
            <Stack spacing={2}>
              <ProgressBar
                value={85}
                label="Compliance Score"
                showPercentage
                color="success"
              />
              <Typography variant="body2" color="text.secondary">
                17 of 20 requirements completed
              </Typography>
            </Stack>
          </DashboardCard>
        </Grid>

        <Grid item xs={12} md={6} lg={4}>
          <DashboardCard
            title="Pending Filings"
            subtitle="Upcoming deadlines"
            headerAction={
              <StatusBadge status="warning" label="3" size="small" />
            }
          >
            <Stack spacing={2}>
              <Typography variant="h4" component="div" color="warning.main">
                3
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Filings due in next 30 days
              </Typography>
              <Button variant="outlined" size="small">
                View Details
              </Button>
            </Stack>
          </DashboardCard>
        </Grid>

        <Grid item xs={12} md={6} lg={4}>
          <DashboardCard
            title="Document Upload"
            subtitle="Upload required documents"
          >
            <FileUpload
              files={files}
              onFilesChange={setFiles}
              accept=".pdf,.doc,.docx"
              maxSize={5 * 1024 * 1024} // 5MB
              label="Upload Documents"
              helperText="Drag and drop files or click to browse"
            />
          </DashboardCard>
        </Grid>

        {/* StatusBadge Examples */}
        <Grid item xs={12}>
          <DashboardCard title="Status Badges">
            <Stack direction="row" spacing={2} flexWrap="wrap" gap={2}>
              <StatusBadge status="compliant" label="Compliant" />
              <StatusBadge status="pending" label="Pending" />
              <StatusBadge status="overdue" label="Overdue" />
              <StatusBadge status="approved" label="Approved" />
              <StatusBadge status="rejected" label="Rejected" />
              <StatusBadge status="warning" label="Warning" />
              <StatusBadge status="info" label="Info" />
            </Stack>
          </DashboardCard>
        </Grid>

        {/* ProgressBar Examples */}
        <Grid item xs={12} md={6}>
          <DashboardCard title="Progress Indicators">
            <Stack spacing={3}>
              <ProgressBar
                value={75}
                label="Onboarding Progress"
                showPercentage
                color="primary"
              />
              <ProgressBar
                value={45}
                label="Document Collection"
                showValue
                color="warning"
              />
              <ProgressBar
                value={100}
                label="Compliance Check"
                showPercentage
                color="success"
              />
            </Stack>
          </DashboardCard>
        </Grid>

        {/* Form Components */}
        <Grid item xs={12} md={6}>
          <DashboardCard title="Form Components">
            <Stack spacing={2}>
              <TextInput
                label="Company Name"
                value={textValue}
                onChange={setTextValue}
                placeholder="Enter company name"
                required
              />
              <Button
                variant="contained"
                onClick={() => setModalOpen(true)}
                fullWidth
              >
                Open Modal
              </Button>
              <Button
                variant="outlined"
                onClick={handleShowSpinner}
                fullWidth
              >
                Show Loading Spinner
              </Button>
            </Stack>
          </DashboardCard>
        </Grid>

        {/* DataTable Example */}
        <Grid item xs={12}>
          <DashboardCard title="Filing Status Table">
            <DataTable
              rows={sampleRows}
              columns={sampleColumns}
              searchable
              filterable
              exportable
              onSearch={(term) => console.log('Search:', term)}
              onExport={() => console.log('Export clicked')}
              onFilter={() => console.log('Filter clicked')}
            />
          </DashboardCard>
        </Grid>
      </Grid>

      {/* Modal Example */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Sample Modal"
        actions={
          <Stack direction="row" spacing={1}>
            <Button onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={() => setModalOpen(false)}>
              Save
            </Button>
          </Stack>
        }
      >
        <Typography>
          This is a sample modal demonstrating the Modal component. You can add any content here including forms, tables, or other components.
        </Typography>
      </Modal>

      {/* Loading Spinner */}
      {loading && (
        <Spinner
          message="Processing your request..."
          fullScreen
        />
      )}
    </Box>
  );
} 