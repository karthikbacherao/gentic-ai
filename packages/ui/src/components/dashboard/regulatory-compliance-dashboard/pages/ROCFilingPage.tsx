// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Divider from '@mui/material/Divider';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import {
  DashboardCard,
  DataTable,
  Modal,
  StatusBadge,
  FileUpload,
  TextInput,
} from '../components';
import {
  Visibility,
  Edit,
  Download,
  Upload,
  CheckCircle,
  Warning,
  Error,
  Schedule,
  Description,
  Assignment,
  History,
  Help,
  CalendarToday,
  Business,
} from '@mui/icons-material';

// Types
export interface ROCFiling {
  id: string;
  formName: string;
  formDescription: string;
  type: 'Annual' | 'Event-Based';
  dueDate: string;
  status: 'Due' | 'Submitted' | 'Approved' | 'Rejected' | 'Overdue';
  penaltyInfo?: string;
  requirements?: string[];
  aiGuidance?: string;
  history?: Array<{
    date: string;
    action: string;
    details?: string;
  }>;
  documents?: Array<{
    name: string;
    uploadedAt: string;
    status: 'uploaded' | 'pending' | 'approved';
  }>;
}

// Mock data
const mockROCFilings: ROCFiling[] = [
  {
    id: '1',
    formName: 'AOC-4',
    formDescription: 'Annual Return and Financial Statement',
    type: 'Annual',
    dueDate: '2024-10-30',
    status: 'Due',
    penaltyInfo: 'Late filing penalty: ₹200 per day',
    requirements: [
      'Audited Financial Statements',
      'Board Resolution',
      'Director Report',
      'Shareholder Approval',
      'Auditor Report',
    ],
    aiGuidance: 'Ensure all financial statements are properly audited and signed by directors. The form must be filed within 30 days of AGM. Include all annexures and supporting documents.',
    history: [
      { date: '2024-09-15', action: 'Due date reminder sent' },
      { date: '2024-09-01', action: 'Form preparation started' },
    ],
  },
  {
    id: '2',
    formName: 'MGT-7',
    formDescription: 'Annual Return',
    type: 'Annual',
    dueDate: '2024-11-29',
    status: 'Submitted',
    requirements: [
      'List of Members',
      'Share Capital Details',
      'Director Details',
      'Company Secretary Details',
      'Registered Office Details',
    ],
    aiGuidance: 'This form contains details about company structure, shareholders, and directors. Ensure all information matches with other filed documents. File within 60 days of AGM.',
    history: [
      { date: '2024-10-15', action: 'Submitted to ROC', details: 'Application number: ROC123456' },
      { date: '2024-10-10', action: 'Documents uploaded' },
      { date: '2024-10-05', action: 'Form preparation completed' },
    ],
    documents: [
      { name: 'MGT-7_Form.pdf', uploadedAt: '2024-10-10', status: 'uploaded' },
      { name: 'Supporting_Documents.zip', uploadedAt: '2024-10-10', status: 'uploaded' },
    ],
  },
  {
    id: '3',
    formName: 'ADT-1',
    formDescription: 'Appointment of Auditor',
    type: 'Annual',
    dueDate: '2024-08-15',
    status: 'Approved',
    requirements: [
      'Auditor Consent Letter',
      'Board Resolution',
      'Auditor Eligibility Certificate',
    ],
    aiGuidance: 'File within 15 days of auditor appointment. Ensure auditor is eligible and has provided written consent. Include board resolution approving the appointment.',
    history: [
      { date: '2024-08-20', action: 'Approved by ROC', details: 'Approval number: ADT789012' },
      { date: '2024-08-05', action: 'Submitted to ROC' },
      { date: '2024-08-01', action: 'Auditor appointed' },
    ],
    documents: [
      { name: 'ADT-1_Form.pdf', uploadedAt: '2024-08-05', status: 'approved' },
      { name: 'Auditor_Consent.pdf', uploadedAt: '2024-08-05', status: 'approved' },
    ],
  },
  {
    id: '4',
    formName: 'DIR-3 KYC',
    formDescription: 'Director KYC',
    type: 'Annual',
    dueDate: '2024-09-30',
    status: 'Overdue',
    penaltyInfo: 'Late filing penalty: ₹5,000 per director',
    requirements: [
      'Director PAN',
      'Director Aadhaar',
      'Director Mobile Number',
      'Director Email',
      'Director Address Proof',
    ],
    aiGuidance: 'All directors must complete KYC annually. Use the same mobile number and email registered with MCA. Ensure PAN and Aadhaar are linked.',
    history: [
      { date: '2024-10-01', action: 'Due date passed', details: 'Penalty applicable' },
      { date: '2024-09-15', action: 'Reminder sent to directors' },
    ],
  },
  {
    id: '5',
    formName: 'INC-22',
    formDescription: 'Change in Registered Office',
    type: 'Event-Based',
    dueDate: '2024-12-15',
    status: 'Due',
    requirements: [
      'New Office Rental Agreement',
      'NOC from Landlord',
      'Utility Bills',
      'Board Resolution',
      'Shareholder Approval',
    ],
    aiGuidance: 'File within 30 days of change. Ensure new address is accessible and all utility connections are in company name. Include proper documentation for the new premises.',
    history: [
      { date: '2024-11-15', action: 'Office change approved by board' },
      { date: '2024-11-10', action: 'New premises identified' },
    ],
  },
  {
    id: '6',
    formName: 'DIR-12',
    formDescription: 'Appointment of Director',
    type: 'Event-Based',
    dueDate: '2024-07-20',
    status: 'Rejected',
    penaltyInfo: 'Re-filing required within 30 days',
    requirements: [
      'Director Consent Letter',
      'Board Resolution',
      'Director DIN',
      'Director Address Proof',
      'Director Qualification Details',
    ],
    aiGuidance: 'Ensure director has valid DIN and all documents are properly attested. The consent letter must be in the prescribed format. Re-file with corrected information.',
    history: [
      { date: '2024-07-25', action: 'Rejected by ROC', details: 'Reason: Incomplete documentation' },
      { date: '2024-07-15', action: 'Submitted to ROC' },
      { date: '2024-07-10', action: 'Director appointed' },
    ],
    documents: [
      { name: 'DIR-12_Form.pdf', uploadedAt: '2024-07-15', status: 'pending' },
    ],
  },
  {
    id: '7',
    formName: 'CHG-1',
    formDescription: 'Charge Creation',
    type: 'Event-Based',
    dueDate: '2024-11-10',
    status: 'Submitted',
    requirements: [
      'Loan Agreement',
      'Charge Document',
      'Board Resolution',
      'Bank Certificate',
      'Asset Details',
    ],
    aiGuidance: 'File within 30 days of charge creation. Include complete loan agreement and charge document. Ensure all assets are properly identified and valued.',
    history: [
      { date: '2024-10-20', action: 'Submitted to ROC' },
      { date: '2024-10-15', action: 'Charge created' },
      { date: '2024-10-10', action: 'Loan agreement signed' },
    ],
    documents: [
      { name: 'CHG-1_Form.pdf', uploadedAt: '2024-10-20', status: 'uploaded' },
      { name: 'Loan_Agreement.pdf', uploadedAt: '2024-10-20', status: 'uploaded' },
    ],
  },
  {
    id: '8',
    formName: 'SH-7',
    formDescription: 'Notice to Registrar of Alteration of Share Capital',
    type: 'Event-Based',
    dueDate: '2024-12-31',
    status: 'Due',
    requirements: [
      'Board Resolution',
      'Shareholder Approval',
      'Altered MOA',
      'Share Certificate Details',
      'Bank Certificate',
    ],
    aiGuidance: 'File within 30 days of share capital alteration. Include board resolution and shareholder approval. Ensure all share certificates are properly issued.',
    history: [
      { date: '2024-12-01', action: 'Share capital altered' },
      { date: '2024-11-25', action: 'Shareholder approval received' },
    ],
  },
];

export default function ROCFilingPage() {
  const theme = useTheme();
  const [filings, setFilings] = React.useState<ROCFiling[]>(mockROCFilings);
  const [selectedFiling, setSelectedFiling] = React.useState<ROCFiling | null>(null);
  const [showDetailsModal, setShowDetailsModal] = React.useState(false);
  const [uploadedFiles, setUploadedFiles] = React.useState<Record<string, File[]>>({});

  // Handle filing selection
  const handleFilingSelect = (filing: ROCFiling) => {
    setSelectedFiling(filing);
    setShowDetailsModal(true);
  };

  // Handle file upload
  const handleFileUpload = (filingId: string, files: File[]) => {
    setUploadedFiles(prev => ({
      ...prev,
      [filingId]: files,
    }));
  };

  // Get status badge color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Approved':
        return 'success';
      case 'Submitted':
        return 'warning';
      case 'Due':
        return 'info';
      case 'Overdue':
      case 'Rejected':
        return 'error';
      default:
        return 'default';
    }
  };

  // Map filing status to StatusBadge status type
  const getStatusBadgeType = (status: string) => {
    switch (status) {
      case 'Approved':
        return 'approved';
      case 'Submitted':
        return 'info';
      case 'Due':
        return 'pending';
      case 'Overdue':
        return 'overdue';
      case 'Rejected':
        return 'rejected';
      default:
        return 'info';
    }
  };

  // DataTable columns and rows
  const tableColumns = [
    { field: 'formName', headerName: 'Form Name', width: 150 },
    { field: 'formDescription', headerName: 'Description', width: 250 },
    { field: 'type', headerName: 'Type', width: 120 },
    { field: 'dueDate', headerName: 'Due Date', width: 120 },
    {
      field: 'status',
      headerName: 'Status',
      width: 120,
      renderCell: (params: any) => (
        <StatusBadge
          status={getStatusBadgeType(params.row.statusRaw)}
          label={params.row.statusRaw}
        />
      ),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 150,
      renderCell: (params: any) => (
        <Button
          variant="outlined"
          size="small"
          startIcon={<Visibility />}
          onClick={() => handleFilingSelect(params.row.originalFiling)}
        >
          View/Manage
        </Button>
      ),
      sortable: false,
      filterable: false,
    },
  ];

  const tableRows = filings.map(filing => ({
    id: filing.id,
    formName: filing.formName,
    formDescription: filing.formDescription,
    type: filing.type,
    dueDate: new Date(filing.dueDate).toLocaleDateString(),
    statusRaw: filing.status,
    originalFiling: filing,
  }));

  // Calculate statistics
  const totalFilings = filings.length;
  const overdueFilings = filings.filter(f => f.status === 'Overdue').length;
  const dueFilings = filings.filter(f => f.status === 'Due').length;
  const approvedFilings = filings.filter(f => f.status === 'Approved').length;

  return (
    <Box sx={{ width: '100%', p: 3 }}>
      {/* Page Header */}
      <Typography
        variant="h4"
        component="h1"
        sx={{
          fontSize: theme.sizing === 'dense' ? '1.5rem' : theme.sizing === 'compact' ? '1.25rem' : '2rem',
          fontWeight: 700,
          mb: 3,
          color: 'text.primary',
        }}
      >
        ROC Filings Management
      </Typography>

      {/* Statistics Cards */}
      <Stack direction="row" spacing={2} sx={{ mb: 3, flexWrap: 'wrap' }}>
        <Card sx={{ flex: 1, minWidth: 200 }}>
          <CardContent>
            <Typography variant="h4" color="primary.main" fontWeight="bold">
              {totalFilings}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Total Filings
            </Typography>
          </CardContent>
        </Card>
        <Card sx={{ flex: 1, minWidth: 200 }}>
          <CardContent>
            <Typography variant="h4" color="error.main" fontWeight="bold">
              {overdueFilings}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Overdue
            </Typography>
          </CardContent>
        </Card>
        <Card sx={{ flex: 1, minWidth: 200 }}>
          <CardContent>
            <Typography variant="h4" color="warning.main" fontWeight="bold">
              {dueFilings}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Due Soon
            </Typography>
          </CardContent>
        </Card>
        <Card sx={{ flex: 1, minWidth: 200 }}>
          <CardContent>
            <Typography variant="h4" color="success.main" fontWeight="bold">
              {approvedFilings}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Approved
            </Typography>
          </CardContent>
        </Card>
      </Stack>

      {/* Main Data Table */}
      <DashboardCard title="ROC Filings" subtitle="Manage all filings with the Registrar of Companies">
        <DataTable
          columns={tableColumns}
          rows={tableRows}
          title="All ROC Filings"
          searchable
          filterable
          sortable
        />
      </DashboardCard>

      {/* Filing Details Modal */}
      <Modal
        open={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title={selectedFiling ? `${selectedFiling.formName} - ${selectedFiling.formDescription}` : 'Filing Details'}
        maxWidth="lg"
      >
        {selectedFiling && (
          <Stack spacing={3}>
            {/* Filing Information */}
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Form Name
                </Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  {selectedFiling.formName}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Status
                </Typography>
                <StatusBadge
                  status={getStatusBadgeType(selectedFiling.status)}
                  label={selectedFiling.status}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Type
                </Typography>
                <Chip
                  label={selectedFiling.type}
                  color={selectedFiling.type === 'Annual' ? 'primary' : 'secondary'}
                  size="small"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Due Date
                </Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  {new Date(selectedFiling.dueDate).toLocaleDateString()}
                </Typography>
              </Grid>
              {selectedFiling.penaltyInfo && (
                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="error.main">
                    Penalty Information
                  </Typography>
                  <Typography variant="body2" color="error.main" sx={{ p: 2, bgcolor: 'error.light', borderRadius: 1 }}>
                    {selectedFiling.penaltyInfo}
                  </Typography>
                </Grid>
              )}
            </Grid>

            <Divider />

            {/* Requirements Checklist */}
            {selectedFiling.requirements && (
              <Box>
                <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Assignment />
                  Requirements Checklist
                </Typography>
                <List dense>
                  {selectedFiling.requirements.map((requirement, index) => (
                    <ListItem key={index}>
                      <ListItemIcon>
                        <CheckCircle color="primary" fontSize="small" />
                      </ListItemIcon>
                      <ListItemText primary={requirement} />
                    </ListItem>
                  ))}
                </List>
              </Box>
            )}

            <Divider />

            {/* AI Guidance */}
            {selectedFiling.aiGuidance && (
              <Box>
                <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Help />
                  AI Guidance
                </Typography>
                <Typography variant="body2" sx={{ p: 2, bgcolor: 'info.light', borderRadius: 1, color: 'info.contrastText' }}>
                  {selectedFiling.aiGuidance}
                </Typography>
              </Box>
            )}

            <Divider />

            {/* Document Upload */}
            <Box>
              <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Upload />
                Document Upload
              </Typography>
              <FileUpload
                files={uploadedFiles[selectedFiling.id] || []}
                onFilesChange={(files) => handleFileUpload(selectedFiling.id, files)}
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                maxSize={10 * 1024 * 1024} // 10MB
                label="Upload Filing Documents"
                helperText="Upload completed forms and supporting documents"
              />
            </Box>

            {/* Uploaded Documents */}
            {selectedFiling.documents && selectedFiling.documents.length > 0 && (
              <Box>
                <Typography variant="h6" sx={{ mb: 2 }}>
                  Previously Uploaded Documents
                </Typography>
                <List dense>
                  {selectedFiling.documents.map((doc, index) => (
                    <ListItem key={index}>
                      <ListItemIcon>
                        <Description />
                      </ListItemIcon>
                      <ListItemText
                        primary={doc.name}
                        secondary={`Uploaded: ${new Date(doc.uploadedAt).toLocaleDateString()}`}
                      />
                      <Chip
                        label={doc.status}
                        color={doc.status === 'approved' ? 'success' : doc.status === 'uploaded' ? 'primary' : 'warning'}
                        size="small"
                      />
                    </ListItem>
                  ))}
                </List>
              </Box>
            )}

            <Divider />

            {/* Filing History */}
            {selectedFiling.history && (
              <Box>
                <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <History />
                  Filing History
                </Typography>
                <List dense>
                  {selectedFiling.history.map((entry, index) => (
                    <ListItem key={index}>
                      <ListItemIcon>
                        <CalendarToday fontSize="small" />
                      </ListItemIcon>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="body2" fontWeight={500}>
                          {entry.action}
                        </Typography>
                        <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 0.5 }}>
                          <Typography variant="caption" color="text.secondary">
                            {new Date(entry.date).toLocaleDateString()}
                          </Typography>
                          {entry.details && (
                            <Typography variant="caption" color="text.secondary">
                              {entry.details}
                            </Typography>
                          )}
                        </Stack>
                      </Box>
                    </ListItem>
                  ))}
                </List>
              </Box>
            )}

            {/* Actions */}
            <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
              <Button
                variant="contained"
                startIcon={<Edit />}
                onClick={() => {
                  // In a real app, this would open edit mode
                  console.log('Editing filing...');
                }}
              >
                Edit Filing
              </Button>
              {selectedFiling.status === 'Approved' && (
                <Button
                  variant="outlined"
                  startIcon={<Download />}
                  onClick={() => {
                    // In a real app, this would download the approved filing
                    console.log('Downloading approved filing...');
                    alert('Downloading approved filing...');
                  }}
                >
                  Download Approved Filing
                </Button>
              )}
              <Button
                variant="outlined"
                onClick={() => setShowDetailsModal(false)}
              >
                Close
              </Button>
            </Stack>
          </Stack>
        )}
      </Modal>
    </Box>
  );
} 