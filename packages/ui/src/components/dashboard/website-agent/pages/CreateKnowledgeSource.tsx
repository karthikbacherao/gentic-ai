// @ts-nocheck
"use client";

import * as React from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Stepper from '@mui/material/Stepper';
import Step from '@mui/material/Step';
import StepLabel from '@mui/material/StepLabel';
import StepContent from '@mui/material/StepContent';
import Paper from '@mui/material/Paper';
import Divider from '@mui/material/Divider';
import Alert from '@mui/material/Alert';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Avatar from '@mui/material/Avatar';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import SaveIcon from '@mui/icons-material/Save';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import LinkIcon from '@mui/icons-material/Link';
import StorageIcon from '@mui/icons-material/Storage';
import ApiIcon from '@mui/icons-material/Api';
import PeopleIcon from '@mui/icons-material/People';
import BookIcon from '@mui/icons-material/Book';

import TemplateCard from '../components/TemplateCard';
import { 
  knowledgeSourceTypes, 
  syncFrequencies, 
  supportedFileFormats,
  connectedAgents 
} from './demo-data/knowledgeData';
import { useWebsiteAgentContext } from '../context/WebsiteAgentContext';

const steps = [
  'Choose Source Type',
  'Configure Source',
  'Connect Agents',
  'Review & Create'
];

export default function CreateKnowledgeSource() {
  const { setSelectedPage } = useWebsiteAgentContext();
  const [activeStep, setActiveStep] = React.useState(0);
  const [selectedType, setSelectedType] = React.useState<any>(null);
  const [sourceConfig, setSourceConfig] = React.useState({
    name: '',
    description: '',
    url: '',
    syncFrequency: 'Daily',
    tags: [] as string[],
    customTag: '',
  });
  const [selectedAgents, setSelectedAgents] = React.useState<string[]>([]);

  const handleNext = () => {
    setActiveStep((prevActiveStep) => prevActiveStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevActiveStep) => prevActiveStep - 1);
  };

  const handleTypeSelect = (type: any) => {
    setSelectedType(type);
    setSourceConfig(prev => ({
      ...prev,
      name: type.name,
      description: type.description,
    }));
  };

  const handleCreateSource = () => {
    // Handle knowledge source creation
    console.log('Creating knowledge source:', { selectedType, sourceConfig, selectedAgents });
    if (setSelectedPage) {
      setSelectedPage('knowledge');
    }
  };

  const handleBackToKnowledge = () => {
    if (setSelectedPage) {
      setSelectedPage('knowledge');
    }
  };

  const handleAddTag = () => {
    if (sourceConfig.customTag && !sourceConfig.tags.includes(sourceConfig.customTag)) {
      setSourceConfig(prev => ({
        ...prev,
        tags: [...prev.tags, prev.customTag],
        customTag: '',
      }));
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setSourceConfig(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove),
    }));
  };

  const handleAgentToggle = (agent: string) => {
    setSelectedAgents(prev => 
      prev.includes(agent) 
        ? prev.filter(a => a !== agent)
        : [...prev, agent]
    );
  };

  const getTypeIcon = (type: string) => {
    const icons: { [key: string]: any } = {
      website: <LinkIcon />,
      document: <CloudUploadIcon />,
      database: <StorageIcon />,
      api: <ApiIcon />,
      crm: <PeopleIcon />,
      'knowledge-base': <BookIcon />,
    };
    return icons[type] || <CloudUploadIcon />;
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={handleBackToKnowledge}
          sx={{ mr: 2 }}
        >
          Back to Knowledge Sources
        </Button>
        <Typography component="h2" variant="h6">
          Add Knowledge Source
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {/* Stepper */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Setup Progress
              </Typography>
              <Stepper activeStep={activeStep} orientation="vertical">
                {steps.map((label, index) => (
                  <Step key={label}>
                    <StepLabel
                      StepIconComponent={index < activeStep ? CheckCircleIcon : undefined}
                    >
                      {label}
                    </StepLabel>
                    <StepContent>
                      <Typography variant="body2" color="text.secondary">
                        {index === 0 && 'Choose the type of knowledge source to add'}
                        {index === 1 && 'Configure the source settings and connection details'}
                        {index === 2 && 'Select which agents should use this knowledge source'}
                        {index === 3 && 'Review your configuration and create the source'}
                      </Typography>
                    </StepContent>
                  </Step>
                ))}
              </Stepper>
            </CardContent>
          </Card>
        </Grid>

        {/* Main Content */}
        <Grid size={{ xs: 12, lg: 8 }}>
          {activeStep === 0 && (
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                  Choose Source Type
                </Typography>
                
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  Select the type of knowledge source you want to add. Each type has different setup requirements and capabilities.
                </Typography>

                <Grid container spacing={3}>
                  {knowledgeSourceTypes.map((type) => (
                    <Grid key={type.id} size={{ xs: 12, md: 6 }}>
                      <TemplateCard
                        template={type}
                        onSelect={handleTypeSelect}
                        selected={selectedType?.id === type.id}
                      />
                    </Grid>
                  ))}
                </Grid>

                {selectedType && (
                  <Alert severity="info" sx={{ mt: 3 }}>
                    <Typography variant="body2">
                      Selected: <strong>{selectedType.name}</strong> - {selectedType.description}
                    </Typography>
                  </Alert>
                )}

                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
                  <Button
                    variant="contained"
                    onClick={handleNext}
                    disabled={!selectedType}
                    endIcon={<ArrowForwardIcon />}
                  >
                    Next: Configure Source
                  </Button>
                </Box>
              </CardContent>
            </Card>
          )}

          {activeStep === 1 && (
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                  Configure Your Knowledge Source
                </Typography>

                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <TextField
                      fullWidth
                      label="Source Name"
                      value={sourceConfig.name}
                      onChange={(e) => setSourceConfig(prev => ({ ...prev, name: e.target.value }))}
                      sx={{ mb: 3 }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <FormControl fullWidth sx={{ mb: 3 }}>
                      <InputLabel>Sync Frequency</InputLabel>
                      <Select
                        value={sourceConfig.syncFrequency}
                        label="Sync Frequency"
                        onChange={(e) => setSourceConfig(prev => ({ ...prev, syncFrequency: e.target.value }))}
                      >
                        {syncFrequencies.map((frequency) => (
                          <MenuItem key={frequency} value={frequency}>
                            {frequency}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      label="Description"
                      value={sourceConfig.description}
                      onChange={(e) => setSourceConfig(prev => ({ ...prev, description: e.target.value }))}
                      multiline
                      rows={3}
                      sx={{ mb: 3 }}
                    />
                  </Grid>

                  {/* Type-specific configuration */}
                  {selectedType?.id === 'website' && (
                    <Grid size={{ xs: 12 }}>
                      <TextField
                        fullWidth
                        label="Website URL"
                        value={sourceConfig.url}
                        onChange={(e) => setSourceConfig(prev => ({ ...prev, url: e.target.value }))}
                        placeholder="https://example.com"
                        sx={{ mb: 3 }}
                      />
                    </Grid>
                  )}

                  {selectedType?.id === 'document' && (
                    <Grid size={{ xs: 12 }}>
                      <Paper sx={{ p: 3, mb: 3, border: '2px dashed', borderColor: 'divider' }}>
                        <Box sx={{ textAlign: 'center' }}>
                          <CloudUploadIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                          <Typography variant="h6" sx={{ mb: 1 }}>
                            Upload Documents
                          </Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            Supported formats: {supportedFileFormats.join(', ')}
                          </Typography>
                          <Button variant="outlined" startIcon={<CloudUploadIcon />}>
                            Choose Files
                          </Button>
                        </Box>
                      </Paper>
                    </Grid>
                  )}

                  {selectedType?.id === 'database' && (
                    <>
                      <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                          fullWidth
                          label="Database Host"
                          placeholder="localhost"
                          sx={{ mb: 3 }}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                          fullWidth
                          label="Database Port"
                          placeholder="5432"
                          sx={{ mb: 3 }}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                          fullWidth
                          label="Database Name"
                          placeholder="mydatabase"
                          sx={{ mb: 3 }}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                          fullWidth
                          label="Username"
                          placeholder="username"
                          sx={{ mb: 3 }}
                        />
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <TextField
                          fullWidth
                          label="Password"
                          type="password"
                          placeholder="password"
                          sx={{ mb: 3 }}
                        />
                      </Grid>
                    </>
                  )}

                  {selectedType?.id === 'api' && (
                    <>
                      <Grid size={{ xs: 12 }}>
                        <TextField
                          fullWidth
                          label="API Endpoint"
                          value={sourceConfig.url}
                          onChange={(e) => setSourceConfig(prev => ({ ...prev, url: e.target.value }))}
                          placeholder="https://api.example.com/data"
                          sx={{ mb: 3 }}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, md: 6 }}>
                        <TextField
                          fullWidth
                          label="API Key"
                          placeholder="your-api-key"
                          sx={{ mb: 3 }}
                        />
                      </Grid>
                      <Grid size={{ xs: 12, md: 6 }}>
                        <FormControl fullWidth sx={{ mb: 3 }}>
                          <InputLabel>Authentication Type</InputLabel>
                          <Select label="Authentication Type">
                            <MenuItem value="bearer">Bearer Token</MenuItem>
                            <MenuItem value="basic">Basic Auth</MenuItem>
                            <MenuItem value="api-key">API Key</MenuItem>
                            <MenuItem value="oauth">OAuth 2.0</MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>
                    </>
                  )}

                  {/* Tags */}
                  <Grid size={{ xs: 12 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
                      Tags
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                      <TextField
                        size="small"
                        placeholder="Add a tag..."
                        value={sourceConfig.customTag}
                        onChange={(e) => setSourceConfig(prev => ({ ...prev, customTag: e.target.value }))}
                        onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
                        sx={{ flex: 1 }}
                      />
                      <Button variant="outlined" onClick={handleAddTag}>
                        Add
                      </Button>
                    </Box>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      {sourceConfig.tags.map((tag, index) => (
                        <Chip
                          key={index}
                          label={tag}
                          onDelete={() => handleRemoveTag(tag)}
                          size="small"
                        />
                      ))}
                    </Box>
                  </Grid>
                </Grid>

                {selectedType && (
                  <Alert severity="info" sx={{ mt: 3 }}>
                    <Typography variant="body2">
                      Configuring: <strong>{selectedType.name}</strong>
                    </Typography>
                  </Alert>
                )}

                <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
                  <Button
                    onClick={handleBack}
                    startIcon={<ArrowBackIcon />}
                  >
                    Back
                  </Button>
                  <Button
                    variant="contained"
                    onClick={handleNext}
                    endIcon={<ArrowForwardIcon />}
                    disabled={!sourceConfig.name || !sourceConfig.description}
                  >
                    Next: Connect Agents
                  </Button>
                </Box>
              </CardContent>
            </Card>
          )}

          {activeStep === 2 && (
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                  Connect to Agents
                </Typography>

                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  Select which agents should have access to this knowledge source. Agents will use this data to provide more accurate and relevant responses.
                </Typography>

                <Grid container spacing={2}>
                  {connectedAgents.map((agent) => (
                    <Grid key={agent} size={{ xs: 12, sm: 6, md: 4 }}>
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={selectedAgents.includes(agent)}
                            onChange={() => handleAgentToggle(agent)}
                          />
                        }
                        label={agent}
                        sx={{
                          border: '1px solid',
                          borderColor: selectedAgents.includes(agent) ? 'primary.main' : 'divider',
                          borderRadius: 1,
                          p: 2,
                          m: 0,
                          width: '100%',
                          '&:hover': {
                            borderColor: 'primary.main',
                            backgroundColor: 'action.hover',
                          },
                        }}
                      />
                    </Grid>
                  ))}
                </Grid>

                <Alert severity="info" sx={{ mt: 3 }}>
                  <Typography variant="body2">
                    Selected {selectedAgents.length} agent{selectedAgents.length !== 1 ? 's' : ''} to connect to this knowledge source.
                  </Typography>
                </Alert>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
                  <Button
                    onClick={handleBack}
                    startIcon={<ArrowBackIcon />}
                  >
                    Back
                  </Button>
                  <Button
                    variant="contained"
                    onClick={handleNext}
                    endIcon={<ArrowForwardIcon />}
                  >
                    Next: Review & Create
                  </Button>
                </Box>
              </CardContent>
            </Card>
          )}

          {activeStep === 3 && (
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                  Review & Create Knowledge Source
                </Typography>

                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Paper sx={{ p: 3, mb: 3 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                        Source Details
                      </Typography>
                      <Stack spacing={2}>
                        <Box>
                          <Typography variant="body2" color="text.secondary">Name</Typography>
                          <Typography variant="body1">{sourceConfig.name}</Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" color="text.secondary">Description</Typography>
                          <Typography variant="body1">{sourceConfig.description}</Typography>
                        </Box>
                        {sourceConfig.url && (
                          <Box>
                            <Typography variant="body2" color="text.secondary">URL</Typography>
                            <Typography variant="body1">{sourceConfig.url}</Typography>
                          </Box>
                        )}
                        <Box>
                          <Typography variant="body2" color="text.secondary">Sync Frequency</Typography>
                          <Typography variant="body1">{sourceConfig.syncFrequency}</Typography>
                        </Box>
                        {sourceConfig.tags.length > 0 && (
                          <Box>
                            <Typography variant="body2" color="text.secondary">Tags</Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
                              {sourceConfig.tags.map((tag, index) => (
                                <Chip key={index} label={tag} size="small" />
                              ))}
                            </Box>
                          </Box>
                        )}
                      </Stack>
                    </Paper>
                  </Grid>

                  <Grid size={{ xs: 12, md: 6 }}>
                    <Paper sx={{ p: 3, mb: 3 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                        Type Information
                      </Typography>
                      {selectedType && (
                        <Stack spacing={2}>
                          <Box>
                            <Typography variant="body2" color="text.secondary">Type</Typography>
                            <Typography variant="body1">{selectedType.name}</Typography>
                          </Box>
                          <Box>
                            <Typography variant="body2" color="text.secondary">Setup Time</Typography>
                            <Typography variant="body1">{selectedType.setupTime}</Typography>
                          </Box>
                          <Box>
                            <Typography variant="body2" color="text.secondary">Features</Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
                              {selectedType.features.slice(0, 3).map((feature, index) => (
                                <Chip key={index} label={feature} size="small" />
                              ))}
                            </Box>
                          </Box>
                        </Stack>
                      )}
                    </Paper>
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <Paper sx={{ p: 3, mb: 3 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                        Connected Agents ({selectedAgents.length})
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        {selectedAgents.map((agent, index) => (
                          <Chip key={index} label={agent} size="small" />
                        ))}
                      </Box>
                    </Paper>
                  </Grid>
                </Grid>

                <Alert severity="success" sx={{ mb: 3 }}>
                  <Typography variant="body2">
                    Your knowledge source is ready to be created! Click the button below to add it to your knowledge base.
                  </Typography>
                </Alert>

                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Button
                    onClick={handleBack}
                    startIcon={<ArrowBackIcon />}
                  >
                    Back
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<SaveIcon />}
                    onClick={handleCreateSource}
                  >
                    Create Knowledge Source
                  </Button>
                </Box>
              </CardContent>
            </Card>
          )}
        </Grid>
      </Grid>
    </Box>
  );
} 