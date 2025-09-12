// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemSecondaryAction from '@mui/material/ListItemSecondaryAction';
import DeleteIcon from '@mui/icons-material/Delete';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import { styled } from '@mui/material/styles';

export interface FileUploadProps {
  files: File[];
  onFilesChange: (files: File[]) => void;
  multiple?: boolean;
  accept?: string;
  maxSize?: number; // in bytes
  label?: string;
  helperText?: string;
  disabled?: boolean;
  sx?: any;
}

const DropZone = styled(Paper, {
  shouldForwardProp: (prop) => !['isDragOver', 'isDisabled'].includes(prop as string),
})<{ isDragOver: boolean; isDisabled: boolean }>(({ theme, isDragOver, isDisabled }) => ({
  border: '2px dashed',
  borderColor: isDragOver 
    ? theme.palette.primary.main 
    : isDisabled 
    ? theme.palette.action.disabled 
    : theme.palette.divider,
  borderRadius: theme.shape.borderRadius,
  padding: theme.spacing(3),
  textAlign: 'center',
  cursor: isDisabled ? 'not-allowed' : 'pointer',
  backgroundColor: isDragOver 
    ? theme.palette.action.hover 
    : theme.palette.background.paper,
  transition: theme.transitions.create(['border-color', 'background-color']),
  '&:hover': {
    borderColor: isDisabled ? theme.palette.action.disabled : theme.palette.primary.main,
    backgroundColor: isDisabled ? theme.palette.background.paper : theme.palette.action.hover,
  },
  ...(theme.sizing === 'compact' && {
    padding: theme.spacing(2),
  }),
  ...(theme.sizing === 'dense' && {
    padding: theme.spacing(2.5),
  }),
}));

export default function FileUpload({
  files,
  onFilesChange,
  multiple = true,
  accept,
  maxSize,
  label = 'Upload Files',
  helperText = 'Drag and drop files here or click to browse',
  disabled = false,
  sx,
}: FileUploadProps) {
  const theme = useTheme();
  const [isDragOver, setIsDragOver] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    if (!disabled) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragOver(false);
    
    if (disabled) return;

    const droppedFiles = Array.from(event.dataTransfer.files);
    processFiles(droppedFiles);
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files || []);
    processFiles(selectedFiles);
  };

  const processFiles = (newFiles: File[]) => {
    if (!multiple && newFiles.length > 1) {
      newFiles = [newFiles[0]];
    }

    // Filter by file type if accept is specified
    if (accept) {
      const acceptTypes = accept.split(',').map(type => type.trim());
      newFiles = newFiles.filter(file => {
        return acceptTypes.some(type => {
          if (type.startsWith('.')) {
            return file.name.toLowerCase().endsWith(type.toLowerCase());
          }
          return file.type.match(new RegExp(type.replace('*', '.*')));
        });
      });
    }

    // Filter by file size if maxSize is specified
    if (maxSize) {
      newFiles = newFiles.filter(file => file.size <= maxSize);
    }

    if (multiple) {
      onFilesChange([...files, ...newFiles]);
    } else {
      onFilesChange(newFiles);
    }
  };

  const handleRemoveFile = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    onFilesChange(newFiles);
  };

  const handleClick = () => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <Box sx={{ width: '100%', ...sx }}>
      <input
        ref={fileInputRef}
        type="file"
        multiple={multiple}
        accept={accept}
        onChange={handleFileSelect}
        style={{ display: 'none' }}
        disabled={disabled}
      />
      
      <DropZone
        isDragOver={isDragOver}
        isDisabled={disabled}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <CloudUploadIcon
          sx={{
            fontSize: theme.sizing === 'compact' ? '2rem' : theme.sizing === 'dense' ? '2.5rem' : '3rem',
            color: disabled ? 'action.disabled' : 'primary.main',
            mb: 1,
          }}
        />
        <Typography
          variant="h6"
          component="h3"
          sx={{
            fontSize: theme.sizing === 'dense' ? '1rem' : theme.sizing === 'compact' ? '0.875rem' : '1.125rem',
            fontWeight: 600,
            color: disabled ? 'text.disabled' : 'text.primary',
            mb: 0.5,
          }}
        >
          {label}
        </Typography>
        <Typography
          variant="body2"
          color={disabled ? 'text.disabled' : 'text.secondary'}
          sx={{
            fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
          }}
        >
          {helperText}
        </Typography>
        {accept && (
          <Typography
            variant="caption"
            color={disabled ? 'text.disabled' : 'text.secondary'}
            sx={{
              fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
              mt: 0.5,
            }}
          >
            Accepted formats: {accept}
          </Typography>
        )}
        {maxSize && (
          <Typography
            variant="caption"
            color={disabled ? 'text.disabled' : 'text.secondary'}
            sx={{
              fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
            }}
          >
            Max size: {formatFileSize(maxSize)}
          </Typography>
        )}
      </DropZone>

      {files.length > 0 && (
        <List sx={{ mt: 2 }}>
          {files.map((file, index) => (
            <ListItem
              key={`${file.name}-${index}`}
              sx={{
                border: 1,
                borderColor: 'divider',
                borderRadius: 1,
                mb: 1,
                ...(theme.sizing === 'compact' && {
                  py: 0.5,
                }),
              }}
            >
              <InsertDriveFileIcon
                sx={{
                  mr: 1,
                  color: 'primary.main',
                  fontSize: theme.sizing === 'compact' ? '1.25rem' : '1.5rem',
                }}
              />
              <ListItemText
                primary={file.name}
                secondary={formatFileSize(file.size)}
                sx={{
                  '& .MuiListItemText-primary': {
                    fontSize: theme.sizing === 'compact' ? '0.875rem' : '1rem',
                  },
                  '& .MuiListItemText-secondary': {
                    fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                  },
                }}
              />
              <ListItemSecondaryAction>
                <IconButton
                  edge="end"
                  aria-label="delete"
                  onClick={() => handleRemoveFile(index)}
                  disabled={disabled}
                  size="small"
                >
                  <DeleteIcon />
                </IconButton>
              </ListItemSecondaryAction>
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
} 