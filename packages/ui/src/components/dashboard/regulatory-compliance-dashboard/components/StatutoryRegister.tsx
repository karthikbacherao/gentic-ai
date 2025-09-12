// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import { styled } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import VisibilityIcon from '@mui/icons-material/Visibility';
import DownloadIcon from '@mui/icons-material/Download';
import PrintIcon from '@mui/icons-material/Print';
import BookIcon from '@mui/icons-material/Book';

export interface RegisterEntry {
  id: string;
  name: string;
  designation: string;
  address: string;
  contactNumber: string;
  email: string;
  dateOfAppointment: Date;
  dateOfCessation?: Date;
  status: 'active' | 'inactive' | 'resigned';
  documents?: Array<{
    name: string;
    url: string;
    uploadedAt: Date;
  }>;
}

export interface StatutoryRegisterProps {
  title: string;
  registerType: 'directors' | 'members' | 'charges' | 'debentures' | 'other';
  entries: RegisterEntry[];
  onAddEntry?: () => void;
  onEditEntry?: (entry: RegisterEntry) => void;
  onViewEntry?: (entry: RegisterEntry) => void;
  onDownload?: () => void;
  onPrint?: () => void;
  variant?: 'compact' | 'detailed';
  sx?: any;
}

const registerTypeConfig = {
  directors: {
    color: '#1976d2',
    label: 'Directors Register',
    icon: BookIcon,
  },
  members: {
    color: '#388e3c',
    label: 'Members Register',
    icon: BookIcon,
  },
  charges: {
    color: '#7b1fa2',
    label: 'Charges Register',
    icon: BookIcon,
  },
  debentures: {
    color: '#ff6f00',
    label: 'Debentures Register',
    icon: BookIcon,
  },
  other: {
    color: '#757575',
    label: 'Other Register',
    icon: BookIcon,
  },
};

const statusConfig = {
  active: {
    color: '#4caf50',
    label: 'Active',
  },
  inactive: {
    color: '#757575',
    label: 'Inactive',
  },
  resigned: {
    color: '#f44336',
    label: 'Resigned',
  },
};

const StyledCard = styled(Card)(({ theme }) => ({
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  ...(theme.sizing === 'compact' && {
    '& .MuiCardContent-root': {
      padding: theme.spacing(1.5),
    },
  }),
}));

const StyledTableRow = styled(TableRow)(({ theme }) => ({
  '&:nth-of-type(odd)': {
    backgroundColor: theme.palette.action.hover,
  },
  '&:hover': {
    backgroundColor: theme.palette.action.selected,
  },
  ...(theme.sizing === 'compact' && {
    '& .MuiTableCell-root': {
      padding: theme.spacing(1),
      fontSize: '0.875rem',
    },
  }),
}));

export default function StatutoryRegister({
  title,
  registerType,
  entries,
  onAddEntry,
  onEditEntry,
  onViewEntry,
  onDownload,
  onPrint,
  variant = 'detailed',
  sx,
}: StatutoryRegisterProps) {
  const theme = useTheme();
  const config = registerTypeConfig[registerType];

  const formatDate = (date: Date) => {
    return date.toLocaleDateString();
  };

  const activeEntries = entries.filter(entry => entry.status === 'active');
  const inactiveEntries = entries.filter(entry => entry.status === 'inactive');
  const resignedEntries = entries.filter(entry => entry.status === 'resigned');

  return (
    <StyledCard sx={sx}>
      <CardContent>
        {/* Header */}
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <config.icon sx={{ color: config.color }} />
            <Typography
              variant="h6"
              sx={{
                fontSize: theme.sizing === 'dense' ? '1rem' : theme.sizing === 'compact' ? '0.875rem' : '1.125rem',
                fontWeight: 600,
              }}
            >
              {title}
            </Typography>
          </Stack>
          
          <Stack direction="row" spacing={1}>
            <Chip
              label={`${activeEntries.length} Active`}
              size="small"
              sx={{
                backgroundColor: '#4caf50',
                color: 'white',
                fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
              }}
            />
            {inactiveEntries.length > 0 && (
              <Chip
                label={`${inactiveEntries.length} Inactive`}
                size="small"
                sx={{
                  backgroundColor: '#757575',
                  color: 'white',
                  fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                }}
              />
            )}
            {resignedEntries.length > 0 && (
              <Chip
                label={`${resignedEntries.length} Resigned`}
                size="small"
                sx={{
                  backgroundColor: '#f44336',
                  color: 'white',
                  fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                }}
              />
            )}
          </Stack>
        </Stack>

        {/* Actions */}
        <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
          {onAddEntry && (
            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon />}
              onClick={onAddEntry}
              sx={{
                backgroundColor: config.color,
                fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                '&:hover': {
                  backgroundColor: config.color,
                  opacity: 0.8,
                },
              }}
            >
              Add Entry
            </Button>
          )}
          
          {onDownload && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<DownloadIcon />}
              onClick={onDownload}
              sx={{
                fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
              }}
            >
              Download
            </Button>
          )}
          
          {onPrint && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<PrintIcon />}
              onClick={onPrint}
              sx={{
                fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
              }}
            >
              Print
            </Button>
          )}
        </Stack>

        {/* Register Table */}
        <TableContainer component={Paper} variant="outlined">
          <Table size={theme.sizing === 'compact' ? 'small' : 'medium'}>
            <TableHead>
              <TableRow>
                <TableCell
                  sx={{
                    fontWeight: 600,
                    fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                  }}
                >
                  Name
                </TableCell>
                <TableCell
                  sx={{
                    fontWeight: 600,
                    fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                  }}
                >
                  Designation
                </TableCell>
                {variant === 'detailed' && (
                  <>
                    <TableCell
                      sx={{
                        fontWeight: 600,
                        fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                      }}
                    >
                      Contact
                    </TableCell>
                    <TableCell
                      sx={{
                        fontWeight: 600,
                        fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                      }}
                    >
                      Appointment Date
                    </TableCell>
                  </>
                )}
                <TableCell
                  sx={{
                    fontWeight: 600,
                    fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                  }}
                >
                  Status
                </TableCell>
                <TableCell
                  align="center"
                  sx={{
                    fontWeight: 600,
                    fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                  }}
                >
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {entries.map((entry) => {
                const statusInfo = statusConfig[entry.status];
                
                return (
                  <StyledTableRow key={entry.id}>
                    <TableCell
                      sx={{
                        fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                        fontWeight: 500,
                      }}
                    >
                      {entry.name}
                    </TableCell>
                    <TableCell
                      sx={{
                        fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                      }}
                    >
                      {entry.designation}
                    </TableCell>
                    {variant === 'detailed' && (
                      <>
                        <TableCell
                          sx={{
                            fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                          }}
                        >
                          <Stack spacing={0.5}>
                            <Typography
                              variant="body2"
                              sx={{
                                fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                              }}
                            >
                              {entry.contactNumber}
                            </Typography>
                            <Typography
                              variant="body2"
                              color="text.secondary"
                              sx={{
                                fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                              }}
                            >
                              {entry.email}
                            </Typography>
                          </Stack>
                        </TableCell>
                        <TableCell
                          sx={{
                            fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                          }}
                        >
                          {formatDate(entry.dateOfAppointment)}
                          {entry.dateOfCessation && (
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{
                                fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                                display: 'block',
                              }}
                            >
                              Cessation: {formatDate(entry.dateOfCessation)}
                            </Typography>
                          )}
                        </TableCell>
                      </>
                    )}
                    <TableCell>
                      <Chip
                        label={statusInfo.label}
                        size="small"
                        sx={{
                          backgroundColor: statusInfo.color,
                          color: 'white',
                          fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                          height: theme.sizing === 'compact' ? 20 : 24,
                        }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={0.5} justifyContent="center">
                        {onViewEntry && (
                          <IconButton
                            size="small"
                            onClick={() => onViewEntry(entry)}
                            sx={{
                              padding: theme.sizing === 'compact' ? theme.spacing(0.25) : theme.spacing(0.5),
                            }}
                          >
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        )}
                        {onEditEntry && (
                          <IconButton
                            size="small"
                            onClick={() => onEditEntry(entry)}
                            sx={{
                              padding: theme.sizing === 'compact' ? theme.spacing(0.25) : theme.spacing(0.5),
                            }}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        )}
                      </Stack>
                    </TableCell>
                  </StyledTableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Summary */}
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 2 }}>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{
              fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
            }}
          >
            Total Entries: {entries.length}
          </Typography>
          
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{
              fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
            }}
          >
            Last Updated: {new Date().toLocaleDateString()}
          </Typography>
        </Stack>
      </CardContent>
    </StyledCard>
  );
} 