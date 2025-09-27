'use client';
import React, { useState } from 'react';
import { 
  TextField, 
  Button, 
  Select, 
  MenuItem, 
  FormControl, 
  InputLabel, 
  FormHelperText,
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Alert,
  Snackbar,
  BoxProps
} from '@mui/material';
import { SettingsCustomizations } from './customizations';

export interface SettingsField {
  name: string;
  label: string;
  type: 'text' | 'email' | 'password' | 'select' | 'textarea' | 'number' | 'tel' | 'url';
  defaultValue?: string | number;
  placeholder?: string;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  options?: Array<{ label: string; value: string | number }>;
  validation?: (value: any) => string | null;
  renderFieldFn?: (props: {
    field: SettingsField;
    value: any;
    onChange: (value: any) => void;
    error: string | null;
    helperText: string;
  }) => React.ReactNode;
}

export interface SettingsProps {
  /**
   * The variant of the settings component
   * @default 'standard'
   */
  variant?: 'standard' | 'compact' | 'elevated' | 'minimal';
  /**
   * The title of the settings section
   */
  title?: string;
  /**
   * The subtitle/description
   */
  subtitle?: string;
  /**
   * The settings fields to display
   */
  fields: SettingsField[];
  /**
   * Initial values for the form
   */
  initialValues?: Record<string, any>;
  /**
   * Whether to show success messages
   * @default true
   */
  showSuccessMessages?: boolean;
  /**
   * Whether to show error messages
   * @default true
   */
  showErrorMessages?: boolean;
  /**
   * Whether to auto-save changes
   * @default false
   */
  autoSave?: boolean;
  /**
   * Callback when settings are saved
   */
  onSave?: (values: Record<string, any>) => Promise<void>;
  /**
   * Callback when settings are reset
   */
  onReset?: () => void;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'standard' as const,
  title: 'Settings',
  subtitle: 'Manage your account settings and preferences',
  showSuccessMessages: true,
  showErrorMessages: true,
  autoSave: false,
};

const SettingsField: React.FC<{
  field: SettingsField;
  value: any;
  onChange: (value: any) => void;
  error: string | null;
  customizations: any;
}> = ({ field, value, onChange, error, customizations }) => {
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value);
  };

  const handleSelectChange = (event: any) => {
    onChange(event.target.value);
  };

  if (field.renderFieldFn) {
    return field.renderFieldFn({
      field,
      value,
      onChange,
      error,
      helperText: error || field.helperText || '',
    });
  }

  switch (field.type) {
    case 'select':
      return (
        <FormControl 
          fullWidth 
          error={!!error}
          sx={customizations.formControl}
        >
          <InputLabel>{field.label}</InputLabel>
          <Select
            value={value || ''}
            label={field.label}
            onChange={handleSelectChange}
            disabled={field.disabled}
            sx={customizations.select}
          >
            {field.options?.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
          {(error || field.helperText) && (
            <FormHelperText sx={customizations.helperText}>
              {error || field.helperText}
            </FormHelperText>
          )}
        </FormControl>
      );

    case 'textarea':
      return (
        <TextField
          fullWidth
          label={field.label}
          value={value || ''}
          onChange={handleChange}
          error={!!error}
          helperText={error || field.helperText}
          placeholder={field.placeholder}
          required={field.required}
          disabled={field.disabled}
          multiline
          rows={4}
          sx={customizations.textField}
        />
      );

    default:
      return (
        <TextField
          fullWidth
          label={field.label}
          type={field.type}
          value={value || ''}
          onChange={handleChange}
          error={!!error}
          helperText={error || field.helperText}
          placeholder={field.placeholder}
          required={field.required}
          disabled={field.disabled}
          sx={customizations.textField}
        />
      );
  }
};

export const Settings: React.FC<SettingsProps> = (props) => {
  const {
    variant = defaultProps.variant,
    title = defaultProps.title,
    subtitle = defaultProps.subtitle,
    fields,
    initialValues = {},
    showSuccessMessages = defaultProps.showSuccessMessages,
    showErrorMessages = defaultProps.showErrorMessages,
    autoSave = defaultProps.autoSave,
    onSave,
    onReset,
    containerSx,
  } = props;

  const [values, setValues] = useState<Record<string, any>>(initialValues);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const customizations = SettingsCustomizations[variant] || SettingsCustomizations.common;

  const validateField = (field: SettingsField, value: any): string | null => {
    if (field.required && !value) {
      return `${field.label} is required`;
    }
    if (field.validation) {
      return field.validation(value);
    }
    return null;
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string | null> = {};
    let isValid = true;

    fields.forEach((field) => {
      const error = validateField(field, values[field.name]);
      newErrors[field.name] = error;
      if (error) isValid = false;
    });

    setErrors(newErrors);
    return isValid;
  };

  const handleFieldChange = (fieldName: string, value: any) => {
    const newValues = { ...values, [fieldName]: value };
    setValues(newValues);

    // Validate field
    const field = fields.find(f => f.name === fieldName);
    if (field) {
      const error = validateField(field, value);
      setErrors(prev => ({ ...prev, [fieldName]: error }));
    }

    // Auto-save if enabled
    if (autoSave && onSave) {
      handleSave(newValues);
    }
  };

  const handleSave = async (valuesToSave = values) => {
    if (!validateForm()) {
      if (showErrorMessages) {
        setErrorMessage('Please fix the errors before saving');
        setShowError(true);
      }
      return;
    }

    if (!onSave) return;

    setIsSubmitting(true);
    try {
      await onSave(valuesToSave);
      if (showSuccessMessages) {
        setShowSuccess(true);
      }
    } catch (error) {
      if (showErrorMessages) {
        setErrorMessage(error instanceof Error ? error.message : 'Failed to save settings');
        setShowError(true);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setValues(initialValues);
    setErrors({});
    onReset?.();
  };

  return (
    <Box sx={containerSx}>
      <Card sx={customizations.card}>
        <CardContent sx={customizations.cardContent}>
          <Typography variant="h4" gutterBottom sx={customizations.title}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body1" sx={customizations.subtitle} gutterBottom>
              {subtitle}
            </Typography>
          )}

          <Box component="form" sx={customizations.form}>
            <Grid container spacing={3}>
              {fields.map((field) => (
                <Grid item xs={12} sm={6} key={field.name}>
                  <SettingsField
                    field={field}
                    value={values[field.name]}
                    onChange={(value) => handleFieldChange(field.name, value)}
                    error={errors[field.name]}
                    customizations={customizations}
                  />
                </Grid>
              ))}
            </Grid>

            <Box sx={customizations.actions}>
              <Button
                variant="contained"
                onClick={() => handleSave()}
                disabled={isSubmitting}
                sx={customizations.saveButton}
              >
                {isSubmitting ? 'Saving...' : 'Save Settings'}
              </Button>
              <Button
                variant="outlined"
                onClick={handleReset}
                disabled={isSubmitting}
                sx={customizations.resetButton}
              >
                Reset
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>

      <Snackbar
        open={showSuccess}
        autoHideDuration={6000}
        onClose={() => setShowSuccess(false)}
      >
        <Alert severity="success" sx={customizations.alert}>
          Settings saved successfully!
        </Alert>
      </Snackbar>

      <Snackbar
        open={showError}
        autoHideDuration={6000}
        onClose={() => setShowError(false)}
      >
        <Alert severity="error" sx={customizations.alert}>
          {errorMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
};

Settings.defaultProps = defaultProps;

export default Settings; 