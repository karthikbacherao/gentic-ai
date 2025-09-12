// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemIcon from '@mui/material/ListItemIcon';
import Divider from '@mui/material/Divider';
import {
  DashboardCard,
  DataTable,
  StatusBadge,
  Modal,
} from '../components';
import {
  Receipt,
  AccountBalance,
  TrendingUp,
  CalendarToday,
  CheckCircle,
  Warning,
  Error,
  Visibility,
  Download,
  Upload,
  Business,
  Payment,
  Assessment,
} from '@mui/icons-material';

// Types
export interface TaxFiling {
  id: string;
  taxType: 'Income Tax' | 'GST' | 'TDS';
  period: string;
  formName: string;
  dueDate: string;
  status: 'Due' | 'Filed' | 'Paid' | 'Upcoming' | 'Overdue';
  amount?: number;
  description?: string;
}

export interface AdvanceTaxInstallment {
  quarter: string;
  dueDate: string;
  status: 'Paid' | 'Upcoming' | 'Due' | 'Overdue';
  amount: number;
  paidAmount?: number;
}

export interface TDSDetails {
  quarter: string;
  totalDeducted: number;
  totalDeposited: number;
  pendingAmount: number;
  lastDepositDate?: string;
}

// Mock data
const mockIncomeTaxFilings: TaxFiling[] = [
  {
    id: 'it-1',
    taxType: 'Income Tax',
    period: 'AY 2024-25',
    formName: 'ITR-6',
    dueDate: '2024-10-31',
    status: 'Due',
    description: 'Income Tax Return for Assessment Year 2024-25',
  },
  {
    id: 'it-2',
    taxType: 'Income Tax',
    period: 'AY 2023-24',
    formName: 'ITR-6',
    dueDate: '2023-10-31',
    status: 'Filed',
    description: 'Income Tax Return for Assessment Year 2023-24',
  },
];

const mockAdvanceTaxInstallments: AdvanceTaxInstallment[] = [
  {
    quarter: 'Q1 (June 15)',
    dueDate: '2024-06-15',
    status: 'Paid',
    amount: 500000,
    paidAmount: 500000,
  },
  {
    quarter: 'Q2 (September 15)',
    dueDate: '2024-09-15',
    status: 'Paid',
    amount: 500000,
    paidAmount: 500000,
  },
  {
    quarter: 'Q3 (December 15)',
    dueDate: '2024-12-15',
    status: 'Due',
    amount: 500000,
  },
  {
    quarter: 'Q4 (March 15)',
    dueDate: '2025-03-15',
    status: 'Upcoming',
    amount: 500000,
  },
];

const mockGSTFilings: TaxFiling[] = [
  {
    id: 'gst-1',
    taxType: 'GST',
    period: 'June 2024',
    formName: 'GSTR-1',
    dueDate: '2024-07-11',
    status: 'Filed',
    description: 'Outward supplies return',
  },
  {
    id: 'gst-2',
    taxType: 'GST',
    period: 'June 2024',
    formName: 'GSTR-3B',
    dueDate: '2024-07-20',
    status: 'Filed',
    description: 'Monthly summary return',
  },
  {
    id: 'gst-3',
    taxType: 'GST',
    period: 'July 2024',
    formName: 'GSTR-1',
    dueDate: '2024-08-11',
    status: 'Filed',
    description: 'Outward supplies return',
  },
  {
    id: 'gst-4',
    taxType: 'GST',
    period: 'July 2024',
    formName: 'GSTR-3B',
    dueDate: '2024-08-20',
    status: 'Filed',
    description: 'Monthly summary return',
  },
  {
    id: 'gst-5',
    taxType: 'GST',
    period: 'August 2024',
    formName: 'GSTR-1',
    dueDate: '2024-09-11',
    status: 'Due',
    description: 'Outward supplies return',
  },
  {
    id: 'gst-6',
    taxType: 'GST',
    period: 'August 2024',
    formName: 'GSTR-3B',
    dueDate: '2024-09-20',
    status: 'Due',
    description: 'Monthly summary return',
  },
];

const mockTDSFilings: TaxFiling[] = [
  {
    id: 'tds-1',
    taxType: 'TDS',
    period: 'Q1 FY 2024-25',
    formName: 'Form 24Q',
    dueDate: '2024-07-31',
    status: 'Filed',
    description: 'TDS on salaries',
  },
  {
    id: 'tds-2',
    taxType: 'TDS',
    period: 'Q1 FY 2024-25',
    formName: 'Form 26Q',
    dueDate: '2024-07-31',
    status: 'Filed',
    description: 'TDS on payments other than salaries',
  },
  {
    id: 'tds-3',
    taxType: 'TDS',
    period: 'Q2 FY 2024-25',
    formName: 'Form 24Q',
    dueDate: '2024-10-31',
    status: 'Due',
    description: 'TDS on salaries',
  },
  {
    id: 'tds-4',
    taxType: 'TDS',
    period: 'Q2 FY 2024-25',
    formName: 'Form 26Q',
    dueDate: '2024-10-31',
    status: 'Due',
    description: 'TDS on payments other than salaries',
  },
];

const mockTDSDetails: TDSDetails = {
  quarter: 'Q2 FY 2024-25',
  totalDeducted: 250000,
  totalDeposited: 200000,
  pendingAmount: 50000,
  lastDepositDate: '2024-10-15',
};

export default function TaxCompliancePage() {
  const theme = useTheme();
  const [activeTab, setActiveTab] = React.useState(0);
  const [selectedFiling, setSelectedFiling] = React.useState<TaxFiling | null>(null);
  const [showDetailsModal, setShowDetailsModal] = React.useState(false);

  // Handle tab change
  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  // Handle filing selection
  const handleFilingSelect = (filing: TaxFiling) => {
    setSelectedFiling(filing);
    setShowDetailsModal(true);
  };

  // Get status badge type
  const getStatusBadgeType = (status: string) => {
    switch (status) {
      case 'Filed':
      case 'Paid':
        return 'success';
      case 'Due':
        return 'warning';
      case 'Upcoming':
        return 'info';
      case 'Overdue':
        return 'error';
      default:
        return 'info';
    }
  };

  // Get installment status badge type
  const getInstallmentStatusBadgeType = (status: string) => {
    switch (status) {
      case 'Paid':
        return 'success';
      case 'Due':
        return 'warning';
      case 'Upcoming':
        return 'info';
      case 'Overdue':
        return 'error';
      default:
        return 'info';
    }
  };

  // GST DataTable columns and rows
  const gstTableColumns = [
    { field: 'period', headerName: 'Return Period', width: 150 },
    { field: 'formName', headerName: 'Return Type', width: 150 },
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
          View Details
        </Button>
      ),
      sortable: false,
      filterable: false,
    },
  ];

  const gstTableRows = mockGSTFilings.map(filing => ({
    id: filing.id,
    period: filing.period,
    formName: filing.formName,
    dueDate: new Date(filing.dueDate).toLocaleDateString(),
    statusRaw: filing.status,
    originalFiling: filing,
  }));

  // TDS DataTable columns and rows
  const tdsTableColumns = [
    { field: 'period', headerName: 'Quarter', width: 150 },
    { field: 'formName', headerName: 'Form Type', width: 150 },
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
          View Details
        </Button>
      ),
      sortable: false,
      filterable: false,
    },
  ];

  const tdsTableRows = mockTDSFilings.map(filing => ({
    id: filing.id,
    period: filing.period,
    formName: filing.formName,
    dueDate: new Date(filing.dueDate).toLocaleDateString(),
    statusRaw: filing.status,
    originalFiling: filing,
  }));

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
        Tax Compliance Management
      </Typography>

      {/* Tabbed Interface */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={activeTab} onChange={handleTabChange}>
          <Tab 
            icon={<Assessment />} 
            label="Income Tax" 
            iconPosition="start"
          />
          <Tab 
            icon={<Receipt />} 
            label="GST" 
            iconPosition="start"
          />
          <Tab 
            icon={<Payment />} 
            label="TDS" 
            iconPosition="start"
          />
        </Tabs>
      </Box>

      {/* Tab Content */}
      {activeTab === 0 && (
        <Stack spacing={3}>
          {/* ITR Filing Status */}
          <DashboardCard title="ITR Filing Status">
            <Grid container spacing={2}>
              {mockIncomeTaxFilings.map((filing) => (
                <Grid item xs={12} sm={6} key={filing.id}>
                  <Card variant="outlined">
                    <CardContent>
                      <Stack spacing={2}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="h6" fontWeight={600}>
                            {filing.formName}
                          </Typography>
                          <StatusBadge
                            status={getStatusBadgeType(filing.status)}
                            label={filing.status}
                          />
                        </Stack>
                        <Typography variant="body2" color="text.secondary">
                          {filing.description}
                        </Typography>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="body2" color="text.secondary">
                            Period: {filing.period}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Due: {new Date(filing.dueDate).toLocaleDateString()}
                          </Typography>
                        </Stack>
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<Visibility />}
                          onClick={() => handleFilingSelect(filing)}
                        >
                          View Details
                        </Button>
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </DashboardCard>

          {/* Advance Tax Installments */}
          <DashboardCard title="Advance Tax Installments">
            <List>
              {mockAdvanceTaxInstallments.map((installment, index) => (
                <React.Fragment key={installment.quarter}>
                  <ListItem>
                    <ListItemIcon>
                      <CalendarToday />
                    </ListItemIcon>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Stack spacing={0.5}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="body1" fontWeight={500}>
                            {installment.quarter}
                          </Typography>
                          <StatusBadge
                            status={getInstallmentStatusBadgeType(installment.status)}
                            label={installment.status}
                          />
                        </Stack>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography variant="body2" color="text.secondary">
                            Due: {new Date(installment.dueDate).toLocaleDateString()}
                          </Typography>
                          <Typography variant="body2" fontWeight={500}>
                            ₹{installment.amount.toLocaleString()}
                          </Typography>
                        </Stack>
                      </Stack>
                    </Box>
                    {installment.paidAmount && (
                      <Chip
                        label={`Paid: ₹${installment.paidAmount.toLocaleString()}`}
                        color="success"
                        size="small"
                        variant="outlined"
                      />
                    )}
                  </ListItem>
                  {index < mockAdvanceTaxInstallments.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          </DashboardCard>
        </Stack>
      )}

      {activeTab === 1 && (
        <DashboardCard title="GST Filings" subtitle="Monthly and quarterly GST returns">
          <DataTable
            columns={gstTableColumns}
            rows={gstTableRows}
            title="GST Returns"
            searchable
            filterable
            sortable
          />
        </DashboardCard>
      )}

      {activeTab === 2 && (
        <Stack spacing={3}>
          {/* TDS Summary */}
          <DashboardCard title="TDS Summary">
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" color="primary.main" fontWeight="bold">
                      ₹{mockTDSDetails.totalDeducted.toLocaleString()}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total TDS Deducted
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" color="success.main" fontWeight="bold">
                      ₹{mockTDSDetails.totalDeposited.toLocaleString()}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total TDS Deposited
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" color="warning.main" fontWeight="bold">
                      ₹{mockTDSDetails.pendingAmount.toLocaleString()}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Pending Amount
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
            {mockTDSDetails.lastDepositDate && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                Last Deposit: {new Date(mockTDSDetails.lastDepositDate).toLocaleDateString()}
              </Typography>
            )}
          </DashboardCard>

          {/* TDS Filings Table */}
          <DashboardCard title="TDS Filings" subtitle="Quarterly TDS returns">
            <DataTable
              columns={tdsTableColumns}
              rows={tdsTableRows}
              title="TDS Returns"
              searchable
              filterable
              sortable
            />
          </DashboardCard>
        </Stack>
      )}

      {/* Filing Details Modal */}
      <Modal
        open={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title={selectedFiling ? `${selectedFiling.formName} - ${selectedFiling.period}` : 'Filing Details'}
        maxWidth="md"
      >
        {selectedFiling && (
          <Stack spacing={3}>
            {/* Filing Information */}
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Tax Type
                </Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  {selectedFiling.taxType}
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
                  Period
                </Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  {selectedFiling.period}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Due Date
                </Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  {new Date(selectedFiling.dueDate).toLocaleDateString()}
                </Typography>
              </Grid>
              {selectedFiling.description && (
                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="text.secondary">
                    Description
                  </Typography>
                  <Typography variant="body1" sx={{ mb: 2 }}>
                    {selectedFiling.description}
                  </Typography>
                </Grid>
              )}
            </Grid>

            <Divider />

            {/* Actions */}
            <Stack direction="row" spacing={2}>
              <Button
                variant="contained"
                startIcon={<Upload />}
                onClick={() => {
                  // In a real app, this would open file upload
                  console.log('Uploading filing documents...');
                }}
              >
                Upload Documents
              </Button>
              {selectedFiling.status === 'Filed' && (
                <Button
                  variant="outlined"
                  startIcon={<Download />}
                  onClick={() => {
                    // In a real app, this would download the filed document
                    console.log('Downloading filed document...');
                    alert('Downloading filed document...');
                  }}
                >
                  Download Filed Document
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