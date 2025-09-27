// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';
import { styled } from '@mui/material/styles';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  fullWidth?: boolean;
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
  sx?: any;
}

const StyledDialog = styled(Dialog)(({ theme }) => ({
  '& .MuiDialog-paper': {
    borderRadius: theme.shape.borderRadius,
    ...(theme.sizing === 'compact' && {
      '& .MuiDialogTitle-root': {
        padding: theme.spacing(1.5),
      },
      '& .MuiDialogContent-root': {
        padding: theme.spacing(1.5),
      },
      '& .MuiDialogActions-root': {
        padding: theme.spacing(1.5),
      },
    }),
    ...(theme.sizing === 'dense' && {
      '& .MuiDialogTitle-root': {
        padding: theme.spacing(2),
      },
      '& .MuiDialogContent-root': {
        padding: theme.spacing(2),
      },
      '& .MuiDialogActions-root': {
        padding: theme.spacing(2),
      },
    }),
  },
}));

export default function Modal({
  open,
  onClose,
  title,
  children,
  actions,
  maxWidth = 'md',
  fullWidth = true,
  closeOnBackdropClick = true,
  closeOnEscape = true,
  sx,
}: ModalProps) {
  const theme = useTheme();

  const handleClose = (event: React.MouseEvent<HTMLElement>, reason: string) => {
    if (reason === 'backdropClick' && !closeOnBackdropClick) {
      return;
    }
    if (reason === 'escapeKeyDown' && !closeOnEscape) {
      return;
    }
    onClose();
  };

  return (
    <StyledDialog
      open={open}
      onClose={handleClose}
      maxWidth={maxWidth}
      fullWidth={fullWidth}
      sx={sx}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pr: 1,
        }}
      >
        <Typography
          variant="h6"
          component="span"
          sx={{
            fontSize: theme.sizing === 'dense' ? '1rem' : theme.sizing === 'compact' ? '0.875rem' : '1.125rem',
            fontWeight: 600,
          }}
        >
          {title}
        </Typography>
        <IconButton
          aria-label="close"
          onClick={onClose}
          sx={{
            color: (theme) => theme.palette.grey[500],
            ...(theme.sizing === 'compact' && {
              padding: theme.spacing(0.5),
            }),
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      
      <DialogContent
        sx={{
          ...(theme.sizing === 'compact' && {
            fontSize: '0.875rem',
          }),
        }}
      >
        {children}
      </DialogContent>
      
      {actions && (
        <DialogActions
          sx={{
            ...(theme.sizing === 'compact' && {
              gap: 1,
            }),
          }}
        >
          {actions}
        </DialogActions>
      )}
    </StyledDialog>
  );
} 