// @ts-nocheck
import React from 'react';
import { Box, Typography, Paper } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs, { Dayjs } from 'dayjs';

interface DashboardHeaderProps {
  title: string;
  description?: string;
  showDatePicker?: boolean;
  startDate?: Dayjs;
  endDate?: Dayjs;
  onStartDateChange?: (date: Dayjs | null) => void;
  onEndDateChange?: (date: Dayjs | null) => void;
  spacing?: 'compact' | 'dense' | 'standard';
}

const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  title,
  description,
  showDatePicker = false,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  spacing = 'standard',
}) => {
  const getSpacingValue = () => {
    switch (spacing) {
      case 'compact':
        return 2;
      case 'dense':
        return 3;
      case 'standard':
      default:
        return 4;
    }
  };

  return (
    <Paper 
      elevation={0} 
      sx={{ 
        p: getSpacingValue(),
        mb: getSpacingValue(),
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box sx={{ flex: 1 }}>
          <Typography 
            variant="h4" 
            component="h1" 
            sx={{ 
              fontWeight: 'bold',
              fontSize: spacing === 'compact' ? '1.5rem' : spacing === 'dense' ? '1.75rem' : '2rem',
              mb: description ? 1 : 0,
            }}
          >
            {title}
          </Typography>
          {description && (
            <Typography 
              variant="body1" 
              color="text.secondary"
              sx={{ 
                fontSize: spacing === 'compact' ? '0.875rem' : '1rem',
              }}
            >
              {description}
            </Typography>
          )}
        </Box>
        
        {showDatePicker && (
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <DatePicker
                label="Start Date"
                value={startDate}
                onChange={onStartDateChange}
                slotProps={{
                  textField: {
                    size: spacing === 'compact' ? 'small' : 'medium',
                    sx: { minWidth: 140 },
                  },
                }}
              />
              <Typography variant="body2" color="text.secondary">
                to
              </Typography>
              <DatePicker
                label="End Date"
                value={endDate}
                onChange={onEndDateChange}
                slotProps={{
                  textField: {
                    size: spacing === 'compact' ? 'small' : 'medium',
                    sx: { minWidth: 140 },
                  },
                }}
              />
            </Box>
          </LocalizationProvider>
        )}
      </Box>
    </Paper>
  );
};

export default DashboardHeader; 