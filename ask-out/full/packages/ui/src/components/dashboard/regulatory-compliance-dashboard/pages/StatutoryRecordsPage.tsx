// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Divider from '@mui/material/Divider';
import Chip from '@mui/material/Chip';
import Avatar from '@mui/material/Avatar';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import {
  DashboardCard,
  DataTable,
  Modal,
  TextInput,
  FileUpload,
  StatusBadge,
} from '../components';
import {
  Folder,
  Description,
  People,
  Business,
  AccountBalance,
  Assignment,
  Receipt,
  Description as DocumentIcon,
  Add,
  Download,
  Visibility,
  Upload,
  Security,
  History,
  CalendarToday,
  Person,
  BusinessCenter,
  AttachMoney,
  Assessment,
  Book,
  Archive,
  FolderOpen,
} from '@mui/icons-material';

// Types
export interface StatutoryRegister {
  id: string;
  name: string;
  legal_form: string;
  description: string;
  lastUpdated: string;
  totalEntries: number;
}

export interface RegisterEntry {
  id: string;
  folioNo?: string;
  name: string;
  address?: string;
  sharesHeld?: number;
  dateOfAllotment?: string;
  din?: string;
  dateOfAppointment?: string;
  dateOfCessation?: string;
  designation?: string;
  chargeAmount?: number;
  chargeDate?: string;
  status: 'active' | 'inactive' | 'pending';
}

export interface CompanyDocument {
  id: string;
  name: string;
  category: string;
  uploadDate: string;
  fileUrl: string;
  fileSize: string;
  uploadedBy: string;
  description?: string;
  version?: string;
}

export interface NavigationItem {
  id: string;
  name: string;
  icon: React.ReactNode;
  type: 'register' | 'document';
  section: 'Statutory Registers' | 'Document Library';
}

// Mock data
const navigationItems: NavigationItem[] = [
  // Statutory Registers
  {
    id: 'members',
    name: 'Register of Members (MGT-1)',
    icon: <People />,
    type: 'register',
    section: 'Statutory Registers',
  },
  {
    id: 'directors',
    name: 'Register of Directors (MBP-4)',
    icon: <Person />,
    type: 'register',
    section: 'Statutory Registers',
  },
  {
    id: 'charges',
    name: 'Register of Charges (CHG-7)',
    icon: <AttachMoney />,
    type: 'register',
    section: 'Statutory Registers',
  },
  {
    id: 'shareholders',
    name: 'Register of Shareholders',
    icon: <AccountBalance />,
    type: 'register',
    section: 'Statutory Registers',
  },
  {
    id: 'debentures',
    name: 'Register of Debentures',
    icon: <Receipt />,
    type: 'register',
    section: 'Statutory Registers',
  },
  // Document Library
  {
    id: 'incorporation',
    name: 'Incorporation Documents',
    icon: <Business />,
    type: 'document',
    section: 'Document Library',
  },
  {
    id: 'meetings',
    name: 'Meeting Minutes',
    icon: <Assignment />,
    type: 'document',
    section: 'Document Library',
  },
  {
    id: 'financial',
    name: 'Financial Statements',
    icon: <Assessment />,
    type: 'document',
    section: 'Document Library',
  },
  {
    id: 'compliance',
    name: 'Compliance Documents',
    icon: <Security />,
    type: 'document',
    section: 'Document Library',
  },
  {
    id: 'contracts',
    name: 'Contracts & Agreements',
    icon: <Description />,
    type: 'document',
    section: 'Document Library',
  },
];

const mockRegisters: Record<string, StatutoryRegister> = {
  members: {
    id: 'members',
    name: 'Register of Members (MGT-1)',
    legal_form: 'MGT-1',
    description: 'Register containing details of all company members and their shareholdings',
    lastUpdated: '2024-10-15',
    totalEntries: 25,
  },
  directors: {
    id: 'directors',
    name: 'Register of Directors (MBP-4)',
    legal_form: 'MBP-4',
    description: 'Register containing details of all company directors and their appointments',
    lastUpdated: '2024-09-20',
    totalEntries: 5,
  },
  charges: {
    id: 'charges',
    name: 'Register of Charges (CHG-7)',
    legal_form: 'CHG-7',
    description: 'Register containing details of all charges created by the company',
    lastUpdated: '2024-08-10',
    totalEntries: 3,
  },
  shareholders: {
    id: 'shareholders',
    name: 'Register of Shareholders',
    legal_form: 'Internal',
    description: 'Internal register of all shareholders and their holdings',
    lastUpdated: '2024-10-15',
    totalEntries: 25,
  },
  debentures: {
    id: 'debentures',
    name: 'Register of Debentures',
    legal_form: 'Internal',
    description: 'Register of all debentures issued by the company',
    lastUpdated: '2024-07-05',
    totalEntries: 0,
  },
};

const mockRegisterEntries: Record<string, RegisterEntry[]> = {
  members: [
    {
      id: '1',
      folioNo: 'FOL-001',
      name: 'John Smith',
      address: '123 Main Street, Mumbai, Maharashtra',
      sharesHeld: 1000,
      dateOfAllotment: '2020-01-15',
      status: 'active',
    },
    {
      id: '2',
      folioNo: 'FOL-002',
      name: 'Jane Doe',
      address: '456 Park Avenue, Delhi, Delhi',
      sharesHeld: 500,
      dateOfAllotment: '2020-02-20',
      status: 'active',
    },
    {
      id: '3',
      folioNo: 'FOL-003',
      name: 'ABC Investments Ltd.',
      address: '789 Business Park, Bangalore, Karnataka',
      sharesHeld: 2000,
      dateOfAllotment: '2021-03-10',
      status: 'active',
    },
  ],
  directors: [
    {
      id: '1',
      name: 'John Smith',
      din: '01234567',
      dateOfAppointment: '2020-01-15',
      designation: 'Managing Director',
      status: 'active',
    },
    {
      id: '2',
      name: 'Jane Doe',
      din: '01234568',
      dateOfAppointment: '2020-01-15',
      designation: 'Director',
      status: 'active',
    },
    {
      id: '3',
      name: 'Robert Johnson',
      din: '01234569',
      dateOfAppointment: '2020-01-15',
      dateOfCessation: '2023-12-31',
      designation: 'Director',
      status: 'inactive',
    },
  ],
  charges: [
    {
      id: '1',
      name: 'Bank of India',
      chargeAmount: 5000000,
      chargeDate: '2022-06-15',
      status: 'active',
    },
    {
      id: '2',
      name: 'State Bank of India',
      chargeAmount: 3000000,
      chargeDate: '2023-03-20',
      status: 'active',
    },
  ],
  shareholders: [
    {
      id: '1',
      folioNo: 'FOL-001',
      name: 'John Smith',
      address: '123 Main Street, Mumbai, Maharashtra',
      sharesHeld: 1000,
      dateOfAllotment: '2020-01-15',
      status: 'active',
    },
    {
      id: '2',
      folioNo: 'FOL-002',
      name: 'Jane Doe',
      address: '456 Park Avenue, Delhi, Delhi',
      sharesHeld: 500,
      dateOfAllotment: '2020-02-20',
      status: 'active',
    },
  ],
  debentures: [],
};

const mockDocuments: Record<string, CompanyDocument[]> = {
  incorporation: [
    {
      id: '1',
      name: 'Certificate of Incorporation',
      category: 'incorporation',
      uploadDate: '2020-01-15',
      fileUrl: '/documents/incorporation/certificate.pdf',
      fileSize: '2.5 MB',
      uploadedBy: 'John Smith',
      description: 'Official certificate of incorporation from ROC',
      version: '1.0',
    },
    {
      id: '2',
      name: 'Memorandum of Association',
      category: 'incorporation',
      uploadDate: '2020-01-15',
      fileUrl: '/documents/incorporation/moa.pdf',
      fileSize: '1.8 MB',
      uploadedBy: 'John Smith',
      description: 'Memorandum of Association of the company',
      version: '1.0',
    },
    {
      id: '3',
      name: 'Articles of Association',
      category: 'incorporation',
      uploadDate: '2020-01-15',
      fileUrl: '/documents/incorporation/aoa.pdf',
      fileSize: '2.1 MB',
      uploadedBy: 'John Smith',
      description: 'Articles of Association of the company',
      version: '1.0',
    },
  ],
  meetings: [
    {
      id: '1',
      name: 'Board Meeting Minutes - January 2024',
      category: 'meetings',
      uploadDate: '2024-01-20',
      fileUrl: '/documents/meetings/board-jan-2024.pdf',
      fileSize: '1.2 MB',
      uploadedBy: 'Jane Doe',
      description: 'Minutes of the board meeting held on January 15, 2024',
      version: '1.0',
    },
    {
      id: '2',
      name: 'AGM Minutes - 2023',
      category: 'meetings',
      uploadDate: '2023-12-30',
      fileUrl: '/documents/meetings/agm-2023.pdf',
      fileSize: '2.8 MB',
      uploadedBy: 'John Smith',
      description: 'Minutes of the Annual General Meeting 2023',
      version: '1.0',
    },
  ],
  financial: [
    {
      id: '1',
      name: 'Audited Financial Statements FY 2023-24',
      category: 'financial',
      uploadDate: '2024-09-30',
      fileUrl: '/documents/financial/audited-fs-2024.pdf',
      fileSize: '5.2 MB',
      uploadedBy: 'Robert Johnson',
      description: 'Audited financial statements for the year ended March 31, 2024',
      version: '1.0',
    },
    {
      id: '2',
      name: 'Balance Sheet as at March 31, 2024',
      category: 'financial',
      uploadDate: '2024-09-30',
      fileUrl: '/documents/financial/balance-sheet-2024.pdf',
      fileSize: '3.1 MB',
      uploadedBy: 'Robert Johnson',
      description: 'Balance sheet as at March 31, 2024',
      version: '1.0',
    },
  ],
  compliance: [
    {
      id: '1',
      name: 'GST Registration Certificate',
      category: 'compliance',
      uploadDate: '2020-02-15',
      fileUrl: '/documents/compliance/gst-certificate.pdf',
      fileSize: '1.5 MB',
      uploadedBy: 'John Smith',
      description: 'GST registration certificate',
      version: '1.0',
    },
    {
      id: '2',
      name: 'PAN Card',
      category: 'compliance',
      uploadDate: '2020-01-15',
      fileUrl: '/documents/compliance/pan-card.pdf',
      fileSize: '0.8 MB',
      uploadedBy: 'John Smith',
      description: 'Permanent Account Number card',
      version: '1.0',
    },
  ],
  contracts: [
    {
      id: '1',
      name: 'Office Lease Agreement',
      category: 'contracts',
      uploadDate: '2020-03-01',
      fileUrl: '/documents/contracts/office-lease.pdf',
      fileSize: '4.2 MB',
      uploadedBy: 'Jane Doe',
      description: 'Office lease agreement for company premises',
      version: '1.0',
    },
    {
      id: '2',
      name: 'Employment Agreement - John Smith',
      category: 'contracts',
      uploadDate: '2020-01-15',
      fileUrl: '/documents/contracts/employment-john-smith.pdf',
      fileSize: '2.1 MB',
      uploadedBy: 'John Smith',
      description: 'Employment agreement for John Smith',
      version: '1.0',
    },
  ],
};

export default function StatutoryRecordsPage() {
  const theme = useTheme();
  const [selectedItem, setSelectedItem] = React.useState<NavigationItem | null>(navigationItems[0]);
  const [showAddEntryModal, setShowAddEntryModal] = React.useState(false);
  const [showDocumentDetailsModal, setShowDocumentDetailsModal] = React.useState(false);
  const [selectedDocument, setSelectedDocument] = React.useState<CompanyDocument | null>(null);
  const [uploadedFiles, setUploadedFiles] = React.useState<File[]>([]);

  // Handle navigation item selection
  const handleItemSelect = (item: NavigationItem) => {
    setSelectedItem(item);
  };

  // Handle add new entry
  const handleAddEntry = () => {
    setShowAddEntryModal(true);
  };

  // Handle document selection
  const handleDocumentSelect = (document: CompanyDocument) => {
    setSelectedDocument(document);
    setShowDocumentDetailsModal(true);
  };

  // Get register columns based on register type
  const getRegisterColumns = (registerId: string) => {
    switch (registerId) {
      case 'members':
      case 'shareholders':
        return [
          { field: 'folioNo', headerName: 'Folio No.', width: 120 },
          { field: 'name', headerName: 'Member Name', width: 200 },
          { field: 'address', headerName: 'Address', width: 300 },
          { field: 'sharesHeld', headerName: 'Shares Held', width: 120 },
          { field: 'dateOfAllotment', headerName: 'Date of Allotment', width: 150 },
          {
            field: 'status',
            headerName: 'Status',
            width: 120,
            renderCell: (params: any) => (
              <StatusBadge
                status={params.row.status === 'active' ? 'success' : 'warning'}
                label={params.row.status}
              />
            ),
          },
        ];
      case 'directors':
        return [
          { field: 'name', headerName: 'Director Name', width: 200 },
          { field: 'din', headerName: 'DIN', width: 120 },
          { field: 'designation', headerName: 'Designation', width: 150 },
          { field: 'dateOfAppointment', headerName: 'Date of Appointment', width: 150 },
          { field: 'dateOfCessation', headerName: 'Date of Cessation', width: 150 },
          {
            field: 'status',
            headerName: 'Status',
            width: 120,
            renderCell: (params: any) => (
              <StatusBadge
                status={params.row.status === 'active' ? 'success' : 'warning'}
                label={params.row.status}
              />
            ),
          },
        ];
      case 'charges':
        return [
          { field: 'name', headerName: 'Charge Holder', width: 200 },
          { field: 'chargeAmount', headerName: 'Amount', width: 150 },
          { field: 'chargeDate', headerName: 'Date', width: 150 },
          {
            field: 'status',
            headerName: 'Status',
            width: 120,
            renderCell: (params: any) => (
              <StatusBadge
                status={params.row.status === 'active' ? 'success' : 'warning'}
                label={params.row.status}
              />
            ),
          },
        ];
      default:
        return [];
    }
  };

  // Get register table rows
  const getRegisterRows = (registerId: string) => {
    const entries = mockRegisterEntries[registerId] || [];
    return entries.map(entry => ({
      id: entry.id,
      folioNo: entry.folioNo,
      name: entry.name,
      address: entry.address,
      sharesHeld: entry.sharesHeld,
      dateOfAllotment: entry.dateOfAllotment ? new Date(entry.dateOfAllotment).toLocaleDateString() : '',
      din: entry.din,
      designation: entry.designation,
      dateOfAppointment: entry.dateOfAppointment ? new Date(entry.dateOfAppointment).toLocaleDateString() : '',
      dateOfCessation: entry.dateOfCessation ? new Date(entry.dateOfCessation).toLocaleDateString() : '',
      chargeAmount: entry.chargeAmount ? `₹${entry.chargeAmount.toLocaleString()}` : '',
      chargeDate: entry.chargeDate ? new Date(entry.chargeDate).toLocaleDateString() : '',
      status: entry.status,
    }));
  };

  // Group navigation items by section
  const groupedItems = navigationItems.reduce((acc, item) => {
    if (!acc[item.section]) {
      acc[item.section] = [];
    }
    acc[item.section].push(item);
    return acc;
  }, {} as Record<string, NavigationItem[]>);

  return (
    <Box sx={{ width: '100%', height: '100vh', display: 'flex' }}>
      {/* Left Navigation Panel */}
      <Paper
        elevation={1}
        sx={{
          width: 320,
          borderRight: 1,
          borderColor: 'divider',
          overflow: 'auto',
        }}
      >
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="h6" fontWeight={600}>
            Statutory Records
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Digital repository for all company records
          </Typography>
        </Box>

        <List sx={{ p: 0 }}>
          {Object.entries(groupedItems).map(([section, items]) => (
            <React.Fragment key={section}>
              <ListItem sx={{ py: 1 }}>
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                    color: 'text.secondary',
                  }}
                >
                  {section}
                </Typography>
              </ListItem>
              {items.map((item) => (
                <ListItem key={item.id} disablePadding>
                  <ListItemButton
                    selected={selectedItem?.id === item.id}
                    onClick={() => handleItemSelect(item)}
                    sx={{
                      pl: 3,
                      '&.Mui-selected': {
                        backgroundColor: 'primary.main',
                        color: 'primary.contrastText',
                        '&:hover': {
                          backgroundColor: 'primary.dark',
                        },
                        '& .MuiListItemIcon-root': {
                          color: 'primary.contrastText',
                        },
                      },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      {item.icon}
                    </ListItemIcon>
                    <ListItemText
                      primary={item.name}
                      primaryTypographyProps={{
                        fontSize: '0.875rem',
                        fontWeight: selectedItem?.id === item.id ? 600 : 400,
                      }}
                    />
                  </ListItemButton>
                </ListItem>
              ))}
              <Divider />
            </React.Fragment>
          ))}
        </List>
      </Paper>

      {/* Right Content Panel */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {selectedItem && (
          <>
            {/* Header */}
            <Box sx={{ p: 3, borderBottom: 1, borderColor: 'divider' }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="h5" fontWeight={600}>
                    {selectedItem.name}
                  </Typography>
                  {selectedItem.type === 'register' && mockRegisters[selectedItem.id] && (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      {mockRegisters[selectedItem.id].description}
                    </Typography>
                  )}
                </Box>
                {selectedItem.type === 'register' && (
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={handleAddEntry}
                  >
                    Add New Entry
                  </Button>
                )}
              </Stack>
            </Box>

            {/* Content */}
            <Box sx={{ flex: 1, p: 3, overflow: 'auto' }}>
              {selectedItem.type === 'register' ? (
                // Register Content
                <Stack spacing={3}>
                  {/* Register Info */}
                  {mockRegisters[selectedItem.id] && (
                    <DashboardCard title="Register Information">
                      <Grid container spacing={2}>
                        <Grid item xs={12} sm={6} md={3}>
                          <Typography variant="subtitle2" color="text.secondary">
                            Legal Form
                          </Typography>
                          <Typography variant="body1" fontWeight={500}>
                            {mockRegisters[selectedItem.id].legal_form}
                          </Typography>
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                          <Typography variant="subtitle2" color="text.secondary">
                            Total Entries
                          </Typography>
                          <Typography variant="body1" fontWeight={500}>
                            {mockRegisters[selectedItem.id].totalEntries}
                          </Typography>
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                          <Typography variant="subtitle2" color="text.secondary">
                            Last Updated
                          </Typography>
                          <Typography variant="body1" fontWeight={500}>
                            {new Date(mockRegisters[selectedItem.id].lastUpdated).toLocaleDateString()}
                          </Typography>
                        </Grid>
                        <Grid item xs={12} sm={6} md={3}>
                          <Typography variant="subtitle2" color="text.secondary">
                            Status
                          </Typography>
                          <StatusBadge status="success" label="Active" />
                        </Grid>
                      </Grid>
                    </DashboardCard>
                  )}

                  {/* Register Data */}
                  <DashboardCard title="Register Entries">
                    <DataTable
                      columns={getRegisterColumns(selectedItem.id)}
                      rows={getRegisterRows(selectedItem.id)}
                      title={selectedItem.name}
                      searchable
                      filterable
                      sortable
                    />
                  </DashboardCard>
                </Stack>
              ) : (
                // Document Library Content
                <Stack spacing={3}>
                  {/* Upload Section */}
                  <DashboardCard title="Upload New Document">
                    <FileUpload
                      files={uploadedFiles}
                      onFilesChange={setUploadedFiles}
                      accept=".pdf,.doc,.docx,.xls,.xlsx"
                      maxSize={10 * 1024 * 1024} // 10MB
                      multiple={false}
                      label="Upload Document"
                      helperText="Drag and drop a document here or click to browse"
                    />
                  </DashboardCard>

                  {/* Documents Grid */}
                  <DashboardCard title="Documents">
                    <Grid container spacing={2}>
                      {mockDocuments[selectedItem.id]?.map((document) => (
                        <Grid item xs={12} sm={6} md={4} key={document.id}>
                          <Card variant="outlined" sx={{ height: '100%' }}>
                            <CardContent>
                              <Stack spacing={2}>
                                <Stack direction="row" alignItems="center" spacing={1}>
                                  <DocumentIcon color="primary" />
                                  <Typography variant="subtitle1" fontWeight={500} noWrap>
                                    {document.name}
                                  </Typography>
                                </Stack>
                                
                                <Typography variant="body2" color="text.secondary">
                                  {document.description}
                                </Typography>

                                <Stack spacing={1}>
                                  <Typography variant="caption" color="text.secondary">
                                    Uploaded: {new Date(document.uploadDate).toLocaleDateString()}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    Size: {document.fileSize}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    By: {document.uploadedBy}
                                  </Typography>
                                </Stack>

                                <Stack direction="row" spacing={1}>
                                  <Button
                                    variant="outlined"
                                    size="small"
                                    startIcon={<Download />}
                                    onClick={() => {
                                      console.log('Downloading:', document.name);
                                      alert('Downloading document...');
                                    }}
                                  >
                                    Download
                                  </Button>
                                  <Button
                                    variant="outlined"
                                    size="small"
                                    startIcon={<Visibility />}
                                    onClick={() => handleDocumentSelect(document)}
                                  >
                                    View
                                  </Button>
                                </Stack>
                              </Stack>
                            </CardContent>
                          </Card>
                        </Grid>
                      ))}
                    </Grid>
                  </DashboardCard>
                </Stack>
              )}
            </Box>
          </>
        )}
      </Box>

      {/* Add Entry Modal */}
      <Modal
        open={showAddEntryModal}
        onClose={() => setShowAddEntryModal(false)}
        title={`Add New Entry - ${selectedItem?.name}`}
        maxWidth="md"
      >
        <Stack spacing={3}>
          <Typography variant="body1">
            Add a new entry to the {selectedItem?.name}. This action will be logged in the audit trail.
          </Typography>
          
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextInput
                label="Name"
                placeholder="Enter name"
                fullWidth
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextInput
                label="Designation"
                placeholder="Enter designation"
                fullWidth
              />
            </Grid>
            <Grid item xs={12}>
              <TextInput
                label="Address"
                placeholder="Enter address"
                multiline
                rows={3}
                fullWidth
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextInput
                label="Date of Appointment"
                type="date"
                fullWidth
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextInput
                label="Shares Held"
                type="number"
                placeholder="Enter number of shares"
                fullWidth
              />
            </Grid>
          </Grid>

          <Stack direction="row" spacing={2} justifyContent="flex-end">
            <Button
              variant="outlined"
              onClick={() => setShowAddEntryModal(false)}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={() => {
                console.log('Adding new entry...');
                alert('Entry added successfully!');
                setShowAddEntryModal(false);
              }}
            >
              Add Entry
            </Button>
          </Stack>
        </Stack>
      </Modal>

      {/* Document Details Modal */}
      <Modal
        open={showDocumentDetailsModal}
        onClose={() => setShowDocumentDetailsModal(false)}
        title={selectedDocument?.name || 'Document Details'}
        maxWidth="md"
      >
        {selectedDocument && (
          <Stack spacing={3}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Document Name
                </Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  {selectedDocument.name}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Category
                </Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  {selectedDocument.category}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Upload Date
                </Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  {new Date(selectedDocument.uploadDate).toLocaleDateString()}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  File Size
                </Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  {selectedDocument.fileSize}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Uploaded By
                </Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  {selectedDocument.uploadedBy}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Version
                </Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  {selectedDocument.version || '1.0'}
                </Typography>
              </Grid>
              {selectedDocument.description && (
                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Description
                  </Typography>
                  <Typography variant="body1" sx={{ mb: 2 }}>
                    {selectedDocument.description}
                  </Typography>
                </Grid>
              )}
            </Grid>

            <Divider />

            <Stack direction="row" spacing={2} justifyContent="flex-end">
              <Button
                variant="outlined"
                startIcon={<Download />}
                onClick={() => {
                  console.log('Downloading document...');
                  alert('Downloading document...');
                }}
              >
                Download
              </Button>
              <Button
                variant="outlined"
                onClick={() => setShowDocumentDetailsModal(false)}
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