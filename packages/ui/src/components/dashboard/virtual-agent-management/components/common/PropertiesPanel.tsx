// @ts-nocheck
import React from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  Button,
  Divider,
  Stack,
} from '@mui/material';
import { Save, Delete } from '@mui/icons-material';

interface NodeProperty {
  id: string;
  name: string;
  type: 'text' | 'number' | 'select' | 'boolean' | 'textarea';
  value: any;
  options?: string[];
  required?: boolean;
  description?: string;
}

interface PropertiesPanelProps {
  title?: string;
  height?: number;
  spacing?: 'compact' | 'dense' | 'standard';
  properties?: NodeProperty[];
  onPropertyChange?: (propertyId: string, value: any) => void;
  onSave?: () => void;
  onDelete?: () => void;
  selectedNode?: { id: string; name: string; type: string };
}

const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  title = 'Properties',
  height = 500,
  spacing = 'standard',
  properties = [],
  onPropertyChange,
  onSave,
  onDelete,
  selectedNode,
}) => {
  const getSpacingValue = () => {
    switch (spacing) {
      case 'compact':
        return { padding: 1, fontSize: '0.75rem' };
      case 'dense':
        return { padding: 1.5, fontSize: '0.875rem' };
      case 'standard':
      default:
        return { padding: 2, fontSize: '1rem' };
    }
  };

  const spacingConfig = getSpacingValue();

  const renderPropertyField = (property: NodeProperty) => {
    const commonProps = {
      size: (spacing === 'compact' ? 'small' : 'medium') as 'small' | 'medium',
      fullWidth: true,
      sx: { mb: 1 },
    };

    switch (property.type) {
      case 'text':
        return (
          <TextField
            {...commonProps}
            label={property.name}
            value={property.value || ''}
            onChange={(e) => onPropertyChange?.(property.id, e.target.value)}
            required={property.required}
            helperText={property.description}
          />
        );
      case 'number':
        return (
          <TextField
            {...commonProps}
            label={property.name}
            type="number"
            value={property.value || ''}
            onChange={(e) => onPropertyChange?.(property.id, Number(e.target.value))}
            required={property.required}
            helperText={property.description}
          />
        );
      case 'select':
        return (
          <FormControl {...commonProps}>
            <InputLabel>{property.name}</InputLabel>
            <Select
              value={property.value || ''}
              label={property.name}
              onChange={(e) => onPropertyChange?.(property.id, e.target.value)}
              required={property.required}
            >
              {property.options?.map((option) => (
                <MenuItem key={option} value={option}>
                  {option}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        );
      case 'boolean':
        return (
          <FormControlLabel
            control={
              <Switch
                checked={property.value || false}
                onChange={(e) => onPropertyChange?.(property.id, e.target.checked)}
                size={spacing === 'compact' ? 'small' : 'medium'}
              />
            }
            label={property.name}
            sx={{ mb: 1 }}
          />
        );
      case 'textarea':
        return (
          <TextField
            {...commonProps}
            label={property.name}
            multiline
            rows={3}
            value={property.value || ''}
            onChange={(e) => onPropertyChange?.(property.id, e.target.value)}
            required={property.required}
            helperText={property.description}
          />
        );
      default:
        return null;
    }
  };

  return (
    <Paper 
      elevation={0} 
      sx={{ 
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        overflow: 'hidden',
      }}
    >
      <Box sx={{ p: spacingConfig.padding, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography 
          variant="h6" 
          sx={{ 
            fontSize: spacingConfig.fontSize,
            fontWeight: 600,
          }}
        >
          {title}
        </Typography>
        {selectedNode && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ fontSize: spacing === 'compact' ? '0.625rem' : '0.75rem' }}
          >
            {selectedNode.name} ({selectedNode.type})
          </Typography>
        )}
      </Box>
      
      <Box sx={{ height: height - 60, overflow: 'auto', p: spacingConfig.padding }}>
        {selectedNode ? (
          <Stack spacing={1}>
            {properties.map((property) => (
              <Box key={property.id}>
                {renderPropertyField(property)}
              </Box>
            ))}
            
            <Divider sx={{ my: 2 }} />
            
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                variant="contained"
                size="small"
                startIcon={<Save />}
                onClick={onSave}
                sx={{ flex: 1 }}
              >
                Save
              </Button>
              <Button
                variant="outlined"
                size="small"
                startIcon={<Delete />}
                onClick={onDelete}
                color="error"
              >
                Delete
              </Button>
            </Box>
          </Stack>
        ) : (
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            height: '100%',
            textAlign: 'center',
          }}>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ fontSize: spacingConfig.fontSize }}
            >
              Select a node to edit its properties
            </Typography>
          </Box>
        )}
      </Box>
    </Paper>
  );
};

export default PropertiesPanel; 