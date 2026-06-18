// @ts-nocheck
"use client";

import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  Chip,
  Avatar,
  Divider,
  Alert,
  AlertTitle,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent,
  TextField,
  InputAdornment,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Receipt,
  Download,
  Visibility,
  Search,
  FilterList,
  CreditCard,
  Payment,
  CheckCircle,
  Schedule,
  Warning,
  Add,
  Edit,
  Delete,
} from '@mui/icons-material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import StatCard from '../components/StatCard';

// Helper functions for status rendering
const getStatusColor = (status: string) => {
  switch (status) {
    case 'completed': return 'success';
    case 'pending': return 'warning';
    case 'failed': return 'error';
    case 'refunded': return 'info';
    default: return 'default';
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'completed': return <CheckCircle />;
    case 'pending': return <Schedule />;
    case 'failed': return <Warning />;
    case 'refunded': return <Payment />;
    default: return <Payment />;
  }
};

const dataGridNoWrapSx = {
  border: 'none',
  '& .MuiDataGrid-cell': {
    borderBottom: '1px solid',
    borderColor: 'divider',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  '& .MuiDataGrid-columnHeaderTitle': {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
};

interface PaymentHistoryProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  currency: string;
  status: 'completed' | 'pending' | 'failed' | 'refunded';
  type: 'subscription' | 'usage' | 'refund' | 'credit';
  invoiceId?: string;
  paymentMethod: string;
}

interface PaymentMethod {
  id: string;
  type: 'card' | 'bank';
  last4: string;
  brand: string;
  expiryDate?: string;
  isDefault: boolean;
  status: 'active' | 'expired';
}

const mockTransactions: Transaction[] = [
  {
    id: 'txn_001',
    date: '2024-01-15',
    description: 'Pro Plan - Monthly Subscription',
    amount: 49.99,
    currency: 'USD',
    status: 'completed',
    type: 'subscription',
    invoiceId: 'INV-2024-001',
    paymentMethod: 'Visa ending in 4242',
  },
  {
    id: 'txn_002',
    date: '2024-01-10',
    description: 'Usage Charges - API Calls',
    amount: 12.50,
    currency: 'USD',
    status: 'completed',
    type: 'usage',
    invoiceId: 'INV-2024-002',
    paymentMethod: 'Visa ending in 4242',
  },
  {
    id: 'txn_003',
    date: '2024-01-05',
    description: 'Pro Plan - Monthly Subscription',
    amount: 49.99,
    currency: 'USD',
    status: 'completed',
    type: 'subscription',
    invoiceId: 'INV-2024-003',
    paymentMethod: 'Visa ending in 4242',
  },
  {
    id: 'txn_004',
    date: '2024-01-01',
    description: 'Usage Charges - Storage',
    amount: 8.75,
    currency: 'USD',
    status: 'pending',
    type: 'usage',
    paymentMethod: 'Visa ending in 4242',
  },
  {
    id: 'txn_005',
    date: '2023-12-15',
    description: 'Pro Plan - Monthly Subscription',
    amount: 49.99,
    currency: 'USD',
    status: 'completed',
    type: 'subscription',
    invoiceId: 'INV-2023-012',
    paymentMethod: 'Visa ending in 4242',
  },
  {
    id: 'txn_006',
    date: '2023-12-10',
    description: 'Refund - Service Credit',
    amount: -15.00,
    currency: 'USD',
    status: 'completed',
    type: 'refund',
    invoiceId: 'INV-2023-011',
    paymentMethod: 'Visa ending in 4242',
  },
];

const transactionColumns: GridColDef[] = [
  {
    field: 'date',
    headerName: 'Date',
    width: 120,
    renderCell: (params) => new Date(params.value).toLocaleDateString(),
  },
  {
    field: 'description',
    headerName: 'Description',
    flex: 1,
    minWidth: 280,
    renderCell: (params) => (
      <Box sx={{ minWidth: 0, overflow: 'hidden' }}>
        <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>
          {params.value}
        </Typography>
        <Typography variant="caption" noWrap color="text.secondary" display="block">
          {params.row.id} • {params.row.paymentMethod}
        </Typography>
      </Box>
    ),
  },
  {
    field: 'amount',
    headerName: 'Amount',
    width: 120,
    type: 'number',
    renderCell: (params) => (
      <Typography
        variant="body2"
        sx={{
          fontWeight: 'bold',
          color: params.value < 0 ? 'error.main' : 'inherit',
        }}
      >
        ${Math.abs(params.value).toFixed(2)} {params.row.currency}
      </Typography>
    ),
  },
  {
    field: 'status',
    headerName: 'Status',
    width: 120,
    renderCell: (params) => (
      <Chip
        icon={getStatusIcon(params.value)}
        label={params.value}
        color={getStatusColor(params.value) as any}
        size="small"
      />
    ),
  },
  {
    field: 'type',
    headerName: 'Type',
    width: 120,
    renderCell: (params) => (
      <Chip
        label={params.value}
        variant="outlined"
        size="small"
      />
    ),
  },
  {
    field: 'actions',
    headerName: 'Actions',
    width: 120,
    sortable: false,
    renderCell: (params) => (
      <Box sx={{ display: 'flex', gap: 0.5 }}>
        {params.row.invoiceId && (
          <IconButton size="small" title="Download Invoice">
            <Download />
          </IconButton>
        )}
        <IconButton size="small" title="View Details">
          <Visibility />
        </IconButton>
      </Box>
    ),
  },
];

const mockPaymentMethods: PaymentMethod[] = [
  {
    id: 'pm_001',
    type: 'card',
    last4: '4242',
    brand: 'Visa',
    expiryDate: '12/25',
    isDefault: true,
    status: 'active',
  },
  {
    id: 'pm_002',
    type: 'card',
    last4: '5555',
    brand: 'Mastercard',
    expiryDate: '08/24',
    isDefault: false,
    status: 'expired',
  },
];

export default function PaymentHistory({ variant = 'standard' }: PaymentHistoryProps) {
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [typeFilter, setTypeFilter] = React.useState('all');
  const [searchTerm, setSearchTerm] = React.useState('');
  const [showAddPaymentMethod, setShowAddPaymentMethod] = React.useState(false);
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;



  const filteredTransactions = mockTransactions.filter(transaction => {
    const matchesStatus = statusFilter === 'all' || transaction.status === statusFilter;
    const matchesType = typeFilter === 'all' || transaction.type === typeFilter;
    const matchesSearch = transaction.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         transaction.id.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesType && matchesSearch;
  });

  const totalSpent = mockTransactions
    .filter(t => t.status === 'completed' && t.amount > 0)
    .reduce((sum, t) => sum + t.amount, 0);

  const pendingAmount = mockTransactions
    .filter(t => t.status === 'pending')
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        Payment History
      </Typography>

      {/* Summary Cards */}
      <Grid container spacing={spacing} sx={{ mb: spacing * 3, width: '100%', overflowX: 'hidden' }}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            title="Total Spent"
            value={`$${totalSpent.toFixed(2)}`}
            trend="up"
            trendValue="+12%"
            interval="vs last month"
            data={[120, 135, 142, 138, 156, 162, 175]}
            icon={<CheckCircle />}
            color="success.main"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            title="Pending"
            value={`$${pendingAmount.toFixed(2)}`}
            trend="down"
            trendValue="-5%"
            interval="vs last month"
            data={[15, 12, 18, 14, 10, 8, 8.75]}
            icon={<Schedule />}
            color="warning.main"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            title="Invoices"
            value={mockTransactions.filter(t => t.invoiceId).length.toString()}
            trend="up"
            trendValue="+2"
            interval="vs last month"
            data={[4, 5, 6, 5, 7, 8, 5]}
            icon={<Receipt />}
            color="info.main"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            title="Payment Methods"
            value={mockPaymentMethods.length.toString()}
            trend="neutral"
            trendValue="0"
            interval="vs last month"
            data={[2, 2, 2, 2, 2, 2, 2]}
            icon={<CreditCard />}
            color="primary.main"
          />
        </Grid>
      </Grid>

      {/* Filters and Search */}
      <Card sx={{ mb: spacing * 2 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search transactions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Status</InputLabel>
                <Select
                  value={statusFilter}
                  label="Status"
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <MenuItem value="all">All Status</MenuItem>
                  <MenuItem value="completed">Completed</MenuItem>
                  <MenuItem value="pending">Pending</MenuItem>
                  <MenuItem value="failed">Failed</MenuItem>
                  <MenuItem value="refunded">Refunded</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Type</InputLabel>
                <Select
                  value={typeFilter}
                  label="Type"
                  onChange={(e) => setTypeFilter(e.target.value)}
                >
                  <MenuItem value="all">All Types</MenuItem>
                  <MenuItem value="subscription">Subscription</MenuItem>
                  <MenuItem value="usage">Usage</MenuItem>
                  <MenuItem value="refund">Refund</MenuItem>
                  <MenuItem value="credit">Credit</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={2}>
              <Button
                variant="outlined"
                startIcon={<Download />}
                fullWidth
                size="small"
              >
                Export
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Transactions Table */}
      <Card sx={{ mb: spacing * 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Transaction History
          </Typography>
          <Box sx={{ height: 400 }}>
            <DataGrid
              rows={filteredTransactions}
              columns={transactionColumns}
              initialState={{
                pagination: {
                  paginationModel: { page: 0, pageSize: 10 },
                },
              }}
              pageSizeOptions={[5, 10, 25]}
              disableRowSelectionOnClick
              sx={dataGridNoWrapSx}
            />
          </Box>
        </CardContent>
      </Card>

      {/* Payment Methods */}
      <Card>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">
              Payment Methods
            </Typography>
            <Button
              variant="outlined"
              startIcon={<Add />}
              onClick={() => setShowAddPaymentMethod(true)}
            >
              Add Payment Method
            </Button>
          </Box>
          <Grid container spacing={2}>
            {mockPaymentMethods.map((method) => (
              <Grid item xs={12} sm={6} md={4} key={method.id}>
                <Card variant="outlined">
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                        <CreditCard />
                      </Avatar>
                      <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {method.brand} •••• {method.last4}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {method.expiryDate && `Expires ${method.expiryDate}`}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', gap: 0.5 }}>
                        {method.isDefault && (
                          <Chip label="Default" color="primary" size="small" />
                        )}
                        <Chip
                          label={method.status}
                          color={method.status === 'active' ? 'success' : 'error'}
                          size="small"
                        />
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button size="small" startIcon={<Edit />}>
                        Edit
                      </Button>
                      {!method.isDefault && (
                        <Button size="small" startIcon={<Delete />} color="error">
                          Remove
                        </Button>
                      )}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>

      {/* Add Payment Method Dialog */}
      <Dialog
        open={showAddPaymentMethod}
        onClose={() => setShowAddPaymentMethod(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Add Payment Method</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" paragraph>
            Add a new credit card or bank account to your account.
          </Typography>
          {/* Add payment method form would go here */}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowAddPaymentMethod(false)}>
            Cancel
          </Button>
          <Button variant="contained">
            Add Payment Method
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
} 