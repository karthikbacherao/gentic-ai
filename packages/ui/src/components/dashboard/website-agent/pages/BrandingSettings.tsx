// @ts-nocheck
"use client";

import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  TextField,
  Button,
  Avatar,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  FormGroup,
  Alert,
  AlertTitle,
  Divider,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Palette,
  Upload,
  Save,
  Preview,
  ColorLens,
  Typography as TypographyIcon,
  Image,
  Settings,
} from '@mui/icons-material';

interface BrandingSettingsProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface BrandingConfig {
  logo: {
    url: string;
    altText: string;
    size: 'small' | 'medium' | 'large';
  };
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
  };
  typography: {
    fontFamily: string;
    fontSize: 'small' | 'medium' | 'large';
    fontWeight: 'normal' | 'bold';
  };
  layout: {
    position: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
    size: 'compact' | 'standard' | 'large';
    showAvatar: boolean;
    showBranding: boolean;
  };
  customization: {
    customCSS: string;
    customHTML: string;
    enableCustomStyling: boolean;
  };
}

const mockBrandingConfig: BrandingConfig = {
  logo: {
    url: '/static/images/logo.png',
    altText: 'Company Logo',
    size: 'medium',
  },
  colors: {
    primary: '#1976d2',
    secondary: '#dc004e',
    accent: '#ff9800',
    background: '#ffffff',
    text: '#000000',
  },
  typography: {
    fontFamily: 'Roboto, sans-serif',
    fontSize: 'medium',
    fontWeight: 'normal',
  },
  layout: {
    position: 'bottom-right',
    size: 'standard',
    showAvatar: true,
    showBranding: true,
  },
  customization: {
    customCSS: '',
    customHTML: '',
    enableCustomStyling: false,
  },
};

const fontOptions = [
  { value: 'Roboto, sans-serif', label: 'Roboto' },
  { value: 'Open Sans, sans-serif', label: 'Open Sans' },
  { value: 'Lato, sans-serif', label: 'Lato' },
  { value: 'Poppins, sans-serif', label: 'Poppins' },
  { value: 'Inter, sans-serif', label: 'Inter' },
  { value: 'Montserrat, sans-serif', label: 'Montserrat' },
];

const templateOptions = [
  { value: 'modern', label: 'Modern', description: 'Clean and contemporary design' },
  { value: 'classic', label: 'Classic', description: 'Traditional and professional' },
  { value: 'minimal', label: 'Minimal', description: 'Simple and focused' },
  { value: 'playful', label: 'Playful', description: 'Fun and engaging' },
  { value: 'corporate', label: 'Corporate', description: 'Business and formal' },
];

export default function BrandingSettings({ variant = 'standard' }: BrandingSettingsProps) {
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;
  const [brandingConfig, setBrandingConfig] = React.useState<BrandingConfig>(mockBrandingConfig);
  const [selectedTemplate, setSelectedTemplate] = React.useState('modern');
  const [showCustomCSSDialog, setShowCustomCSSDialog] = React.useState(false);
  const [showCustomHTMLDialog, setShowCustomHTMLDialog] = React.useState(false);

  const handleConfigChange = (section: keyof BrandingConfig, field: string, value: any) => {
    setBrandingConfig(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
  };

  const handleColorChange = (colorField: keyof BrandingConfig['colors'], value: string) => {
    setBrandingConfig(prev => ({
      ...prev,
      colors: {
        ...prev.colors,
        [colorField]: value,
      },
    }));
  };

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const url = e.target?.result as string;
        setBrandingConfig(prev => ({
          ...prev,
          logo: {
            ...prev.logo,
            url,
          },
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTemplateChange = (template: string) => {
    setSelectedTemplate(template);
    // Apply template-specific configurations
    const templateConfigs = {
      modern: {
        colors: { primary: '#1976d2', secondary: '#dc004e', accent: '#ff9800' },
        typography: { fontFamily: 'Inter, sans-serif', fontSize: 'medium' as const },
      },
      classic: {
        colors: { primary: '#2c3e50', secondary: '#34495e', accent: '#e74c3c' },
        typography: { fontFamily: 'Roboto, sans-serif', fontSize: 'medium' as const },
      },
      minimal: {
        colors: { primary: '#000000', secondary: '#666666', accent: '#ffffff' },
        typography: { fontFamily: 'Open Sans, sans-serif', fontSize: 'small' as const },
      },
      playful: {
        colors: { primary: '#ff6b6b', secondary: '#4ecdc4', accent: '#45b7d1' },
        typography: { fontFamily: 'Poppins, sans-serif', fontSize: 'large' as const },
      },
      corporate: {
        colors: { primary: '#1a237e', secondary: '#0d47a1', accent: '#2962ff' },
        typography: { fontFamily: 'Roboto, sans-serif', fontSize: 'medium' as const },
      },
    };
    
    const config = templateConfigs[template as keyof typeof templateConfigs];
    if (config) {
      setBrandingConfig(prev => ({
        ...prev,
        colors: { ...prev.colors, ...config.colors },
        typography: { ...prev.typography, ...config.typography },
      }));
    }
  };

  const handleSave = () => {
    console.log('Branding settings saved:', brandingConfig);
  };

  const handlePreview = () => {
    console.log('Preview branding configuration');
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        Branding & Customization
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 3 }}>
        Customize the appearance and branding of your AI agents to match your brand identity.
      </Typography>

      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden' }}>
        {/* Logo & Branding */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Logo & Branding
              </Typography>
              
              <Box sx={{ textAlign: 'center', mb: spacing * 2 }}>
                <Avatar
                  src={brandingConfig.logo.url}
                  sx={{ 
                    width: 120, 
                    height: 120, 
                    mx: 'auto', 
                    mb: 2,
                    border: '2px dashed',
                    borderColor: 'divider',
                  }}
                />
                <input
                  accept="image/*"
                  style={{ display: 'none' }}
                  id="logo-upload"
                  type="file"
                  onChange={handleLogoUpload}
                />
                <label htmlFor="logo-upload">
                  <Button
                    variant="outlined"
                    component="span"
                    startIcon={<Upload />}
                  >
                    Upload Logo
                  </Button>
                </label>
              </Box>

              <TextField
                fullWidth
                label="Logo Alt Text"
                value={brandingConfig.logo.altText}
                onChange={(e) => handleConfigChange('logo', 'altText', e.target.value)}
                sx={{ mb: spacing * 2 }}
              />

              <FormControl fullWidth>
                <InputLabel>Logo Size</InputLabel>
                <Select
                  value={brandingConfig.logo.size}
                  label="Logo Size"
                  onChange={(e) => handleConfigChange('logo', 'size', e.target.value)}
                >
                  <MenuItem value="small">Small</MenuItem>
                  <MenuItem value="medium">Medium</MenuItem>
                  <MenuItem value="large">Large</MenuItem>
                </Select>
              </FormControl>
            </CardContent>
          </Card>
        </Grid>

        {/* Color Scheme */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Color Scheme
              </Typography>
              
              <Grid container spacing={spacing}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Primary Color"
                    type="color"
                    value={brandingConfig.colors.primary}
                    onChange={(e) => handleColorChange('primary', e.target.value)}
                    sx={{ mb: spacing }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Secondary Color"
                    type="color"
                    value={brandingConfig.colors.secondary}
                    onChange={(e) => handleColorChange('secondary', e.target.value)}
                    sx={{ mb: spacing }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Accent Color"
                    type="color"
                    value={brandingConfig.colors.accent}
                    onChange={(e) => handleColorChange('accent', e.target.value)}
                    sx={{ mb: spacing }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Background Color"
                    type="color"
                    value={brandingConfig.colors.background}
                    onChange={(e) => handleColorChange('background', e.target.value)}
                    sx={{ mb: spacing }}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Typography */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Typography
              </Typography>
              
              <FormControl fullWidth sx={{ mb: spacing * 2 }}>
                <InputLabel>Font Family</InputLabel>
                <Select
                  value={brandingConfig.typography.fontFamily}
                  label="Font Family"
                  onChange={(e) => handleConfigChange('typography', 'fontFamily', e.target.value)}
                >
                  {fontOptions.map((font) => (
                    <MenuItem key={font.value} value={font.value}>
                      {font.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Grid container spacing={spacing}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <InputLabel>Font Size</InputLabel>
                    <Select
                      value={brandingConfig.typography.fontSize}
                      label="Font Size"
                      onChange={(e) => handleConfigChange('typography', 'fontSize', e.target.value)}
                    >
                      <MenuItem value="small">Small</MenuItem>
                      <MenuItem value="medium">Medium</MenuItem>
                      <MenuItem value="large">Large</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <InputLabel>Font Weight</InputLabel>
                    <Select
                      value={brandingConfig.typography.fontWeight}
                      label="Font Weight"
                      onChange={(e) => handleConfigChange('typography', 'fontWeight', e.target.value)}
                    >
                      <MenuItem value="normal">Normal</MenuItem>
                      <MenuItem value="bold">Bold</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Layout & Position */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Layout & Position
              </Typography>
              
              <FormControl fullWidth sx={{ mb: spacing * 2 }}>
                <InputLabel>Position</InputLabel>
                <Select
                  value={brandingConfig.layout.position}
                  label="Position"
                  onChange={(e) => handleConfigChange('layout', 'position', e.target.value)}
                >
                  <MenuItem value="bottom-right">Bottom Right</MenuItem>
                  <MenuItem value="bottom-left">Bottom Left</MenuItem>
                  <MenuItem value="top-right">Top Right</MenuItem>
                  <MenuItem value="top-left">Top Left</MenuItem>
                </Select>
              </FormControl>

              <FormControl fullWidth sx={{ mb: spacing * 2 }}>
                <InputLabel>Size</InputLabel>
                <Select
                  value={brandingConfig.layout.size}
                  label="Size"
                  onChange={(e) => handleConfigChange('layout', 'size', e.target.value)}
                >
                  <MenuItem value="compact">Compact</MenuItem>
                  <MenuItem value="standard">Standard</MenuItem>
                  <MenuItem value="large">Large</MenuItem>
                </Select>
              </FormControl>

              <FormGroup>
                <FormControlLabel
                  control={
                    <Switch
                      checked={brandingConfig.layout.showAvatar}
                      onChange={(e) => handleConfigChange('layout', 'showAvatar', e.target.checked)}
                    />
                  }
                  label="Show Agent Avatar"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={brandingConfig.layout.showBranding}
                      onChange={(e) => handleConfigChange('layout', 'showBranding', e.target.checked)}
                    />
                  }
                  label="Show Branding"
                />
              </FormGroup>
            </CardContent>
          </Card>
        </Grid>

        {/* Templates */}
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Design Templates
              </Typography>
              
              <Grid container spacing={spacing}>
                {templateOptions.map((template) => (
                  <Grid size={{ xs: 12, sm: 6, md: 4 }} key={template.value}>
                    <Card
                      variant={selectedTemplate === template.value ? 'outlined' : 'elevation'}
                      sx={{
                        cursor: 'pointer',
                        borderColor: selectedTemplate === template.value ? 'primary.main' : 'divider',
                        '&:hover': {
                          borderColor: 'primary.main',
                        },
                      }}
                      onClick={() => handleTemplateChange(template.value)}
                    >
                      <CardContent>
                        <Typography variant="h6" gutterBottom>
                          {template.label}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {template.description}
                        </Typography>
                        {selectedTemplate === template.value && (
                          <Chip
                            label="Selected"
                            color="primary"
                            size="small"
                            sx={{ mt: 1 }}
                          />
                        )}
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Advanced Customization */}
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: spacing * 2 }}>
                <Typography variant="h6">
                  Advanced Customization
                </Typography>
                <FormControlLabel
                  control={
                    <Switch
                      checked={brandingConfig.customization.enableCustomStyling}
                      onChange={(e) => handleConfigChange('customization', 'enableCustomStyling', e.target.checked)}
                    />
                  }
                  label="Enable Custom Styling"
                />
              </Box>

              {brandingConfig.customization.enableCustomStyling && (
                <Grid container spacing={spacing}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Button
                      fullWidth
                      variant="outlined"
                      startIcon={<Settings />}
                      onClick={() => setShowCustomCSSDialog(true)}
                      sx={{ mb: spacing }}
                    >
                      Edit Custom CSS
                    </Button>
                  </Grid>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Button
                      fullWidth
                      variant="outlined"
                      startIcon={<Settings />}
                      onClick={() => setShowCustomHTMLDialog(true)}
                      sx={{ mb: spacing }}
                    >
                      Edit Custom HTML
                    </Button>
                  </Grid>
                </Grid>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Information */}
        <Grid size={{ xs: 12 }}>
          <Alert severity="info">
            <AlertTitle>Branding Guidelines</AlertTitle>
            Your branding will be applied to all AI agents. Ensure your logo is high-quality and your color scheme 
            provides good contrast for accessibility. Custom CSS and HTML are available for advanced users.
          </Alert>
        </Grid>

        {/* Action Buttons */}
        <Grid size={{ xs: 12 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
            <Button
              variant="outlined"
              startIcon={<Preview />}
              onClick={handlePreview}
            >
              Preview
            </Button>
            <Button
              variant="contained"
              startIcon={<Save />}
              onClick={handleSave}
            >
              Save Changes
            </Button>
          </Box>
        </Grid>
      </Grid>

      {/* Custom CSS Dialog */}
      <Dialog 
        open={showCustomCSSDialog} 
        onClose={() => setShowCustomCSSDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Custom CSS</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            multiline
            rows={10}
            label="Custom CSS"
            value={brandingConfig.customization.customCSS}
            onChange={(e) => handleConfigChange('customization', 'customCSS', e.target.value)}
            placeholder="/* Add your custom CSS here */"
            sx={{ fontFamily: 'monospace' }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowCustomCSSDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => setShowCustomCSSDialog(false)}>Save</Button>
        </DialogActions>
      </Dialog>

      {/* Custom HTML Dialog */}
      <Dialog 
        open={showCustomHTMLDialog} 
        onClose={() => setShowCustomHTMLDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Custom HTML</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            multiline
            rows={10}
            label="Custom HTML"
            value={brandingConfig.customization.customHTML}
            onChange={(e) => handleConfigChange('customization', 'customHTML', e.target.value)}
            placeholder="<!-- Add your custom HTML here -->"
            sx={{ fontFamily: 'monospace' }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowCustomHTMLDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={() => setShowCustomHTMLDialog(false)}>Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
} 