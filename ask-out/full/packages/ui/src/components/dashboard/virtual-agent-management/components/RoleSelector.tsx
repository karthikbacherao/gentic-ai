// @ts-nocheck
import React from 'react';
import { Box, FormControl, InputLabel, Select, MenuItem, Typography } from '@mui/material';
import { useUser, UserRole } from '../context/UserContext';

const RoleSelector: React.FC = () => {
  const { userRole, setUserRole } = useUser();

  return (
    <Box sx={{ 
      position: 'fixed', 
      top: 80, 
      right: 20, 
      zIndex: 1000,
      backgroundColor: 'background.paper',
      border: '1px solid',
      borderColor: 'divider',
      borderRadius: 1,
      p: 2,
      boxShadow: 2,
    }}>
      <Typography variant="caption" sx={{ mb: 1, display: 'block' }}>
        Test Role:
      </Typography>
      <FormControl size="small" sx={{ minWidth: 150 }}>
        <InputLabel>Role</InputLabel>
        <Select
          value={userRole}
          label="Role"
          onChange={(e) => setUserRole(e.target.value as UserRole)}
        >
          <MenuItem value="Ops Manager">Ops Manager</MenuItem>
          <MenuItem value="Supervisor">Supervisor</MenuItem>
          <MenuItem value="Virtual Agent Manager">Virtual Agent Manager</MenuItem>
          <MenuItem value="IT/Dev">IT/Dev</MenuItem>
        </Select>
      </FormControl>
    </Box>
  );
};

export default RoleSelector; 