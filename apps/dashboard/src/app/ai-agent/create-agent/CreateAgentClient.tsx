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
import Alert from '@mui/material/Alert';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import SaveIcon from '@mui/icons-material/Save';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import CircularProgress from '@mui/material/CircularProgress';

import { TemplateCard } from '@repo/ui/dashboard/ai-agent';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter, useSearchParams } from 'next/navigation';

// Types for the data received from server
interface AgentTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  features: string[];
  estimatedSetupTime: string;
  useCases: string[];
  type: string;
  status: string;
  configuration: any;
  knowledgeSourceIds: string[];
  workflowIds: string[];
}

interface KnowledgeSource {
  id: string;
  name: string;
  type: string;
  status: string;
  source: any;
  metadata: any;
  indexing: any;
  accessControl: any;
}

interface Workflow {
  id: string;
  name: string;
  description: string;
  type: string;
  status: string;
  triggers: any[];
  steps: any[];
  conditions: any[];
  actions: any[];
  metadata: any;
}

interface CreateAgentClientProps {
  initialTemplates: AgentTemplate[];
  initialKnowledgeSources: KnowledgeSource[];
  initialWorkflows: Workflow[];
  initialCategories: string[];
  initialTypes: string[];
}

const steps = [
  'Choose Template',
  'Configure Agent',
  'Review & Create'
];

export default function CreateAgentClient({
  initialTemplates,
  initialKnowledgeSources,
  initialWorkflows,
  initialCategories,
  initialTypes
}: CreateAgentClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { getAuthHeaders } = useAuth();
  const [activeStep, setActiveStep] = React.useState(0);
  const [selectedTemplate, setSelectedTemplate] = React.useState<AgentTemplate | null>(null);
  const [templatePrefApplied, setTemplatePrefApplied] = React.useState(false);
  const [categoryFilter, setCategoryFilter] = React.useState('All Categories');
  const [agentConfig, setAgentConfig] = React.useState({
    name: '',
    description: '',
    website: '',
    language: 'en',
    timezone: 'UTC',
  });
  const [isCreating, setIsCreating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleNext = () => {
    setActiveStep((prevActiveStep) => prevActiveStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevActiveStep) => prevActiveStep - 1);
  };

  const handleTemplateSelect = (template: AgentTemplate) => {
    setSelectedTemplate(template);
    setAgentConfig(prev => ({
      ...prev,
      name: template.name,
      description: template.description,
    }));
  };

  React.useEffect(() => {
    if (templatePrefApplied) return;
    const templateId = searchParams.get('templateId');
    if (!templateId) return;
    const template = initialTemplates.find((item) => item.id === templateId);
    if (!template) return;
    handleTemplateSelect(template);
    setActiveStep(1);
    setTemplatePrefApplied(true);
  }, [initialTemplates, searchParams, templatePrefApplied]);

  const handleCreateAgent = async () => {
    if (!selectedTemplate) return;

    setIsCreating(true);
    setError(null);

    try {
      const collectionIds = selectedTemplate.knowledgeSourceIds.filter((id) =>
        initialKnowledgeSources.some((source) => source.id === id && source.type === 'collection'),
      );

      const res = await fetch('/api/gentic/admin/agents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          name: agentConfig.name,
          type: selectedTemplate.type,
          status: 'draft',
          configuration: {
            ...selectedTemplate.configuration,
            description: agentConfig.description,
            language: agentConfig.language,
            timezone: agentConfig.timezone,
            website: agentConfig.website,
            ...(collectionIds.length > 0
              ? {
                  knowledgeCollectionIds: collectionIds,
                  knowledgeCollectionId: collectionIds[0],
                }
              : {}),
          },
          knowledgeSourceIds: selectedTemplate.knowledgeSourceIds,
        }),
      });
      const result = await res.json();

      if (res.ok && result.success) {
        router.push(`/agents/${result.agent.id}`);
      } else {
        setError(result.error || 'Failed to create agent');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsCreating(false);
    }
  };

  const handleBackToAgents = () => {
    router.push('/agents');
  };

  const filteredTemplates = initialTemplates.filter(
    (template) =>
      categoryFilter === 'All Categories' || template.category === categoryFilter,
  );

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={handleBackToAgents}
          sx={{ mr: 2 }}
        >
          Back to Agents
        </Button>
        <Typography component="h2" variant="h6">
          Create New Agent
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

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
                    <StepLabel>
                      {label}
                    </StepLabel>
                    <StepContent>
                      <Typography variant="body2" color="text.secondary">
                        {index === 0 && 'Choose a template to get started quickly'}
                        {index === 1 && 'Configure your agent settings and preferences'}
                        {index === 2 && 'Review your configuration and create the agent'}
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
                  Choose a Template
                </Typography>
                
                <FormControl fullWidth sx={{ mb: 3 }}>
                  <InputLabel>Filter by Category</InputLabel>
                  <Select
                    value={categoryFilter}
                    label="Filter by Category"
                    onChange={(e) => setCategoryFilter(e.target.value)}
                  >
                    {initialCategories.map((category) => (
                      <MenuItem key={category} value={category}>
                        {category}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Grid container spacing={3}>
                  {filteredTemplates.map((template) => (
                    <Grid key={template.id} size={{ xs: 12, md: 6 }}>
                      <TemplateCard
                        template={template}
                        onSelect={handleTemplateSelect}
                        selected={selectedTemplate?.id === template.id}
                      />
                    </Grid>
                  ))}
                </Grid>

                {filteredTemplates.length === 0 && (
                  <Alert severity="info" sx={{ mt: 3 }}>
                    No templates found for the selected category.
                  </Alert>
                )}

                {selectedTemplate && (
                  <Alert severity="info" sx={{ mt: 3 }}>
                    <Typography variant="body2">
                      Selected: <strong>{selectedTemplate.name}</strong> - {selectedTemplate.description}
                    </Typography>
                  </Alert>
                )}

                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
                  <Button
                    variant="contained"
                    onClick={handleNext}
                    disabled={!selectedTemplate}
                    endIcon={<ArrowForwardIcon />}
                  >
                    Next: Configure Agent
                  </Button>
                </Box>
              </CardContent>
            </Card>
          )}

          {activeStep === 1 && (
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                  Configure Your Agent
                </Typography>

                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <TextField
                      fullWidth
                      label="Agent Name"
                      value={agentConfig.name}
                      onChange={(e) => setAgentConfig(prev => ({ ...prev, name: e.target.value }))}
                      sx={{ mb: 3 }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <TextField
                      fullWidth
                      label="Website URL"
                      value={agentConfig.website}
                      onChange={(e) => setAgentConfig(prev => ({ ...prev, website: e.target.value }))}
                      placeholder="https://example.com"
                      sx={{ mb: 3 }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      label="Description"
                      value={agentConfig.description}
                      onChange={(e) => setAgentConfig(prev => ({ ...prev, description: e.target.value }))}
                      multiline
                      rows={3}
                      sx={{ mb: 3 }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <FormControl fullWidth sx={{ mb: 3 }}>
                      <InputLabel>Language</InputLabel>
                      <Select
                        value={agentConfig.language}
                        label="Language"
                        onChange={(e) => setAgentConfig(prev => ({ ...prev, language: e.target.value }))}
                      >
                        <MenuItem value="en">English</MenuItem>
                        <MenuItem value="es">Spanish</MenuItem>
                        <MenuItem value="fr">French</MenuItem>
                        <MenuItem value="de">German</MenuItem>
                        <MenuItem value="it">Italian</MenuItem>
                        <MenuItem value="pt">Portuguese</MenuItem>
                        <MenuItem value="ja">Japanese</MenuItem>
                        <MenuItem value="ko">Korean</MenuItem>
                        <MenuItem value="zh">Chinese</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <FormControl fullWidth sx={{ mb: 3 }}>
                      <InputLabel>Timezone</InputLabel>
                      <Select
                        value={agentConfig.timezone}
                        label="Timezone"
                        onChange={(e) => setAgentConfig(prev => ({ ...prev, timezone: e.target.value }))}
                      >
                        <MenuItem value="UTC">UTC</MenuItem>
                        <MenuItem value="America/New_York">Eastern Time</MenuItem>
                        <MenuItem value="America/Chicago">Central Time</MenuItem>
                        <MenuItem value="America/Denver">Mountain Time</MenuItem>
                        <MenuItem value="America/Los_Angeles">Pacific Time</MenuItem>
                        <MenuItem value="Europe/London">London</MenuItem>
                        <MenuItem value="Europe/Paris">Paris</MenuItem>
                        <MenuItem value="Asia/Tokyo">Tokyo</MenuItem>
                        <MenuItem value="Asia/Shanghai">Shanghai</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                </Grid>

                {selectedTemplate && (
                  <Alert severity="info" sx={{ mt: 3 }}>
                    <Typography variant="body2">
                      Based on template: <strong>{selectedTemplate.name}</strong>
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
                    disabled={!agentConfig.name || !agentConfig.website}
                  >
                    Next: Review & Create
                  </Button>
                </Box>
              </CardContent>
            </Card>
          )}

          {activeStep === 2 && (
            <Card>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                  Review & Create Agent
                </Typography>

                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Paper sx={{ p: 3, mb: 3 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                        Agent Details
                      </Typography>
                      <Stack spacing={2}>
                        <Box>
                          <Typography variant="body2" color="text.secondary">Name</Typography>
                          <Typography variant="body1">{agentConfig.name}</Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" color="text.secondary">Description</Typography>
                          <Typography variant="body1">{agentConfig.description}</Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" color="text.secondary">Website</Typography>
                          <Typography variant="body1">{agentConfig.website}</Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" color="text.secondary">Language</Typography>
                          <Typography variant="body1">{agentConfig.language.toUpperCase()}</Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" color="text.secondary">Timezone</Typography>
                          <Typography variant="body1">{agentConfig.timezone}</Typography>
                        </Box>
                      </Stack>
                    </Paper>
                  </Grid>

                  <Grid size={{ xs: 12, md: 6 }}>
                    <Paper sx={{ p: 3, mb: 3 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                        Template Information
                      </Typography>
                      {selectedTemplate && (
                        <Stack spacing={2}>
                          <Box>
                            <Typography variant="body2" color="text.secondary">Template</Typography>
                            <Typography variant="body1">{selectedTemplate.name}</Typography>
                          </Box>
                          <Box>
                            <Typography variant="body2" color="text.secondary">Category</Typography>
                            <Typography variant="body1">{selectedTemplate.category}</Typography>
                          </Box>
                          <Box>
                            <Typography variant="body2" color="text.secondary">Setup Time</Typography>
                            <Typography variant="body1">{selectedTemplate.estimatedSetupTime}</Typography>
                          </Box>
                          <Box>
                            <Typography variant="body2" color="text.secondary">Features</Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1 }}>
                              {selectedTemplate.features.slice(0, 3).map((feature, index) => (
                                <Chip key={index} label={feature} size="small" />
                              ))}
                            </Box>
                          </Box>
                        </Stack>
                      )}
                    </Paper>
                  </Grid>
                </Grid>

                <Alert severity="success" sx={{ mb: 3 }}>
                  <Typography variant="body2">
                    Your agent is ready to be created! Click the button below to create your agent and start configuring it.
                  </Typography>
                </Alert>

                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Button
                    onClick={handleBack}
                    startIcon={<ArrowBackIcon />}
                    disabled={isCreating}
                  >
                    Back
                  </Button>
                  <Stack direction="row" spacing={2}>
                    <Button
                      variant="outlined"
                      startIcon={<PlayArrowIcon />}
                      onClick={() => {
                        router.push('/ai-agent/preview');
                      }}
                      disabled={isCreating}
                    >
                      Preview Agent
                    </Button>
                    <Button
                      variant="contained"
                      startIcon={isCreating ? <CircularProgress size={20} /> : <SaveIcon />}
                      onClick={handleCreateAgent}
                      disabled={isCreating}
                    >
                      {isCreating ? 'Creating...' : 'Create Agent'}
                    </Button>
                  </Stack>
                </Box>
              </CardContent>
            </Card>
          )}
        </Grid>
      </Grid>
    </Box>
  );
}
