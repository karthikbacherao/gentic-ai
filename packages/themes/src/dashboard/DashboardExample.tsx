import React, { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Typography,
  Chip,
  AppBar,
  Toolbar,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Tabs,
  Tab,
  TextField,
  Alert,
  LinearProgress,
  Avatar,
  Badge,
  IconButton,
  Tooltip,
  Paper,
  Divider,
} from '@mui/material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import {
  Dashboard as DashboardIcon,
  Analytics as AnalyticsIcon,
  People as PeopleIcon,
  Settings as SettingsIcon,
  Notifications as NotificationsIcon,
  Search as SearchIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { dashboardTheme } from './dashboard';

// Sample data for DataGrid
const sampleData = [
  { id: 1, name: 'John Doe', email: 'john@example.com', status: 'Active', role: 'Admin', lastLogin: '2024-01-15' },
  { id: 2, name: 'Jane Smith', email: 'jane@example.com', status: 'Inactive', role: 'User', lastLogin: '2024-01-10' },
  { id: 3, name: 'Bob Johnson', email: 'bob@example.com', status: 'Active', role: 'Manager', lastLogin: '2024-01-14' },
  { id: 4, name: 'Alice Brown', email: 'alice@example.com', status: 'Pending', role: 'User', lastLogin: '2024-01-12' },
  { id: 5, name: 'Charlie Wilson', email: 'charlie@example.com', status: 'Active', role: 'Admin', lastLogin: '2024-01-13' },
];

const columns: GridColDef[] = [
  { field: 'name', headerName: 'Name', width: 150 },
  { field: 'email', headerName: 'Email', width: 200 },
  {
    field: 'status',
    headerName: 'Status',
    width: 120,
    renderCell: (params) => (
      <Chip
        label={params.value}
        color={
          params.value === 'Active' ? 'success' :
          params.value === 'Inactive' ? 'error' :
          params.value === 'Pending' ? 'warning' : 'default'
        }
        size="small"
      />
    ),
  },
  { field: 'role', headerName: 'Role', width: 120 },
  { field: 'lastLogin', headerName: 'Last Login', width: 130 },
  {
    field: 'actions',
    headerName: 'Actions',
    width: 120,
    renderCell: () => (
      <Box sx={{ display: 'flex', gap: 0.5 }}>
        <Tooltip title="Edit">
          <IconButton size="small" color="primary">
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Delete">
          <IconButton size="small" color="error">
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
    ),
  },
];

interface DashboardExampleProps {
  sizing?: 'dense' | 'compact' | 'comfortable';
}

export function DashboardExample({ sizing = 'comfortable' }: DashboardExampleProps) {
  const [selectedTab, setSelectedTab] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const theme = dashboardTheme({ customVars: { sizing } });

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setSelectedTab(newValue);
  };

  return (
    <Box sx={{ display: 'flex', height: '100vh' }}>
      {/* App Bar */}
      <AppBar position="fixed" sx={{ zIndex: theme.zIndex.drawer + 1 }}>
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Dashboard Example
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <TextField
              size="small"
              placeholder="Search..."
              InputProps={{
                startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />,
              }}
              sx={{ width: 200 }}
            />
            <Tooltip title="Notifications">
              <IconButton color="inherit">
                <Badge badgeContent={3} color="error">
                  <NotificationsIcon />
                </Badge>
              </IconButton>
            </Tooltip>
            <Avatar sx={{ width: 32, height: 32 }}>U</Avatar>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Drawer */}
      <Drawer
        variant="permanent"
        sx={{
          width: theme.sizing === 'dense' ? 240 : theme.sizing === 'comfortable' ? 280 : 260,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: theme.sizing === 'dense' ? 240 : theme.sizing === 'comfortable' ? 280 : 260,
            boxSizing: 'border-box',
            top: 64,
            height: 'calc(100vh - 64px)',
          },
        }}
      >
        <List>
          <ListItem disablePadding>
            <ListItemButton>
              <ListItemIcon>
                <DashboardIcon />
              </ListItemIcon>
              <ListItemText primary="Dashboard" />
            </ListItemButton>
          </ListItem>
          <ListItem disablePadding>
            <ListItemButton>
              <ListItemIcon>
                <AnalyticsIcon />
              </ListItemIcon>
              <ListItemText primary="Analytics" />
            </ListItemButton>
          </ListItem>
          <ListItem disablePadding>
            <ListItemButton>
              <ListItemIcon>
                <PeopleIcon />
              </ListItemIcon>
              <ListItemText primary="Users" />
            </ListItemButton>
          </ListItem>
          <ListItem disablePadding>
            <ListItemButton>
              <ListItemIcon>
                <SettingsIcon />
              </ListItemIcon>
              <ListItemText primary="Settings" />
            </ListItemButton>
          </ListItem>
        </List>
      </Drawer>

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: theme.sizing === 'dense' ? 2 : theme.sizing === 'comfortable' ? 4 : 3,
          mt: 8,
          backgroundColor: 'background.default',
        }}
      >
        {/* Header */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="h4" gutterBottom>
            Dashboard Overview
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Welcome to your dashboard. Here's an overview of your data and metrics.
          </Typography>
        </Box>

        {/* Stats Cards */}
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 2, mb: 3 }}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Total Users
              </Typography>
              <Typography variant="h4" component="div">
                1,234
              </Typography>
              <LinearProgress variant="determinate" value={70} sx={{ mt: 1 }} />
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Active Sessions
              </Typography>
              <Typography variant="h4" component="div">
                567
              </Typography>
              <LinearProgress variant="determinate" value={45} sx={{ mt: 1 }} />
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Revenue
              </Typography>
              <Typography variant="h4" component="div">
                $12,345
              </Typography>
              <LinearProgress variant="determinate" value={85} sx={{ mt: 1 }} />
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Conversion Rate
              </Typography>
              <Typography variant="h4" component="div">
                23.4%
              </Typography>
              <LinearProgress variant="determinate" value={23.4} sx={{ mt: 1 }} />
            </CardContent>
          </Card>
        </Box>

        {/* Alerts */}
        <Box sx={{ mb: 3 }}>
          <Alert severity="info" sx={{ mb: 1 }}>
            System maintenance scheduled for tonight at 2:00 AM.
          </Alert>
          <Alert severity="success">
            All systems are running smoothly.
          </Alert>
        </Box>

        {/* Tabs */}
        <Paper sx={{ mb: 3 }}>
          <Tabs value={selectedTab} onChange={handleTabChange}>
            <Tab label="Users" />
            <Tab label="Analytics" />
            <Tab label="Settings" />
          </Tabs>
          <Divider />
          <Box sx={{ p: 2 }}>
            {selectedTab === 0 && (
              <Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6">User Management</Typography>
                  <Button variant="contained" startIcon={<AddIcon />}>
                    Add User
                  </Button>
                </Box>
                <DataGrid
                  rows={sampleData}
                  columns={columns}
                  paginationModel={{ pageSize: 5, page: 0 }}
                  pageSizeOptions={[5, 10, 25]}
                  checkboxSelection
                  disableRowSelectionOnClick
                  sx={{ height: 400 }}
                />
              </Box>
            )}
            {selectedTab === 1 && (
              <Typography variant="body1">
                Analytics content would go here with charts and graphs.
              </Typography>
            )}
            {selectedTab === 2 && (
              <Typography variant="body1">
                Settings content would go here with configuration options.
              </Typography>
            )}
          </Box>
        </Paper>

        {/* Status Chips */}
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 3 }}>
          <Chip label="Active" color="success" />
          <Chip label="Pending" color="warning" />
          <Chip label="Error" color="error" />
          <Chip label="Info" color="info" />
          <Chip label="Default" />
        </Box>

        {/* Action Buttons */}
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Button variant="contained" color="primary">
            Primary Action
          </Button>
          <Button variant="outlined" color="secondary">
            Secondary Action
          </Button>
          <Button variant="text" color="primary">
            Text Button
          </Button>
          <Button variant="contained" color="success">
            Success Action
          </Button>
          <Button variant="contained" color="warning">
            Warning Action
          </Button>
          <Button variant="contained" color="error">
            Error Action
          </Button>
        </Box>
      </Box>
    </Box>
  );
}

export default DashboardExample; 