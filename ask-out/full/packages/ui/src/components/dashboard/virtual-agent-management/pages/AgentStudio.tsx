// @ts-nocheck
'use client';
import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Tabs,
  Tab,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
  Checkbox,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip,
  Divider,
  Paper,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  PlayCircle,
  Message,
  QuestionAnswer,
  DataObject,
  Api,
  CallSplit,
  Storage,
  Schedule,
  Cloud,
  Psychology,
  SupportAgent,
  Campaign,
  SmartToy,
  Add,
  Settings,
  PsychologyAlt,
  IntegrationInstructions,
} from '@mui/icons-material';
import {
  DraggableNodePalette,
  FlowCanvas,
  PropertiesPanel,
} from '../components/common';
import {
  NodeType,
  FlowNode,
  KnowledgeBase,
  Integration,
  ChannelConfig,
  ABTestVariant,
  fetchNodeTypes,
  fetchFlowNodes,
  fetchKnowledgeBases,
  fetchIntegrations,
  fetchChannelConfigs,
  fetchABTestVariants,
} from './demo-data/agentStudioData';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`agent-studio-tabpanel-${index}`}
      aria-labelledby={`agent-studio-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 2 }}>{children}</Box>}
    </div>
  );
}

const AgentStudio: React.FC = () => {
  const [selectedNode, setSelectedNode] = useState<FlowNode | null>(null);
  const [flowNodes, setFlowNodes] = useState<FlowNode[]>([]);
  const [nodeTypes, setNodeTypes] = useState<NodeType[]>([]);
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [channelConfigs, setChannelConfigs] = useState<ChannelConfig[]>([]);
  const [abTestVariants, setABTestVariants] = useState<ABTestVariant[]>([]);
  const [loading, setLoading] = useState(true);
  const [tabValue, setTabValue] = useState(0);
  const [integrationDialogOpen, setIntegrationDialogOpen] = useState(false);

  // Form states for different tabs
  const [knowledgeBaseUrl, setKnowledgeBaseUrl] = useState('');
  const [behavioralGuardrails, setBehavioralGuardrails] = useState('');
  const [memoryType, setMemoryType] = useState('short-term');
  const [selectedChannels, setSelectedChannels] = useState<string[]>(['web-chat']);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [nodes, types, kb, ints, channels, abTests] = await Promise.all([
          fetchFlowNodes(),
          fetchNodeTypes(),
          fetchKnowledgeBases(),
          fetchIntegrations(),
          fetchChannelConfigs(),
          fetchABTestVariants(),
        ]);

        setFlowNodes(nodes);
        setNodeTypes(types);
        setKnowledgeBases(kb);
        setIntegrations(ints);
        setChannelConfigs(channels);
        setABTestVariants(abTests);
      } catch (error) {
        console.error('Error loading agent studio data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const handleNodeSelect = (node: FlowNode) => {
    setSelectedNode(node);
    setTabValue(0); // Switch to Node Properties tab
  };

  const handleNodeAdd = (nodeType: NodeType) => {
    const newNode: FlowNode = {
      id: `node-${Date.now()}`,
      type: nodeType.id,
      name: nodeType.name,
      position: { x: 200, y: 200 },
      data: { ...nodeType.defaultData },
      connections: [],
    };
    setFlowNodes([...flowNodes, newNode]);
  };

  const handlePropertyChange = (propertyId: string, value: any) => {
    if (selectedNode) {
      const updatedNode = {
        ...selectedNode,
        data: {
          ...selectedNode.data,
          [propertyId]: value,
        },
      };
      setSelectedNode(updatedNode);
      
      // Update the node in the flow
      setFlowNodes(flowNodes.map(node => 
        node.id === selectedNode.id ? updatedNode : node
      ));
    }
  };

  const getNodeIcon = (iconName: string) => {
    const iconMap: Record<string, React.ReactNode> = {
      play_circle: <PlayCircle />,
      message: <Message />,
      question_answer: <QuestionAnswer />,
      data_object: <DataObject />,
      api: <Api />,
      call_split: <CallSplit />,
      storage: <Storage />,
      schedule: <Schedule />,
    };
    return iconMap[iconName] || <Settings />;
  };

  const getIntegrationIcon = (iconName: string) => {
    const iconMap: Record<string, React.ReactNode> = {
      cloud: <Cloud />,
      psychology: <Psychology />,
      support_agent: <SupportAgent />,
      campaign: <Campaign />,
      smart_toy: <SmartToy />,
    };
    return iconMap[iconName] || <IntegrationInstructions />;
  };

  const handleChannelToggle = (channelId: string) => {
    setSelectedChannels(prev => 
      prev.includes(channelId)
        ? prev.filter(id => id !== channelId)
        : [...prev, channelId]
    );
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <Typography>Loading Agent Studio...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold' }}>
          Agent Studio
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Design, train, and customize conversational flows for virtual agents
        </Typography>
      </Box>

      {/* Main Content */}
      <Box sx={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Left Column - Node Palette */}
        <Box sx={{ width: 280, borderRight: '1px solid', borderColor: 'divider' }}>
          <DraggableNodePalette
            title="Node Palette"
            height="100%"
            spacing="standard"
            onNodeSelect={handleNodeAdd}
          />
        </Box>

        {/* Center Column - Flow Canvas */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <FlowCanvas
            title="Conversation Flow"
            height="100%"
            spacing="standard"
            onNodeAdd={() => handleNodeAdd(nodeTypes[0])}
          />
        </Box>

        {/* Right Column - Properties Panel */}
        <Box sx={{ width: 400, borderLeft: '1px solid', borderColor: 'divider' }}>
          <Paper elevation={0} sx={{ height: '100%', borderRadius: 0 }}>
            <Tabs
              value={tabValue}
              onChange={(_, newValue) => setTabValue(newValue)}
              sx={{ borderBottom: '1px solid', borderColor: 'divider' }}
            >
              <Tab label="Node Properties" />
              <Tab label="Knowledge & Personalization" />
              <Tab label="Integrations & Deployment" />
            </Tabs>

            {/* Tab 1: Node Properties */}
            <TabPanel value={tabValue} index={0}>
              {selectedNode ? (
                <PropertiesPanel
                  title="Node Configuration"
                  height={600}
                  spacing="standard"
                  selectedNode={{
                    id: selectedNode.id,
                    name: selectedNode.name,
                    type: selectedNode.type,
                  }}
                  properties={Object.entries(selectedNode.data).map(([key, value]) => ({
                    id: key,
                    name: key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1'),
                    type: typeof value === 'boolean' ? 'boolean' : 
                          typeof value === 'number' ? 'number' : 'text',
                    value: value,
                    required: key === 'name',
                  }))}
                  onPropertyChange={handlePropertyChange}
                  onSave={() => console.log('Saving node properties...')}
                  onDelete={() => {
                    setFlowNodes(flowNodes.filter(node => node.id !== selectedNode.id));
                    setSelectedNode(null);
                  }}
                />
              ) : (
                <Box sx={{ p: 3, textAlign: 'center' }}>
                  <Typography color="text.secondary">
                    Select a node on the canvas to configure its properties
                  </Typography>
                </Box>
              )}
            </TabPanel>

            {/* Tab 2: Knowledge & Personalization */}
            <TabPanel value={tabValue} index={1}>
              <Box sx={{ height: 600, overflow: 'auto' }}>
                <Typography variant="h6" sx={{ mb: 2 }}>
                  Knowledge Base Integration
                </Typography>
                <TextField
                  fullWidth
                  label="Knowledge Base API URL"
                  value={knowledgeBaseUrl}
                  onChange={(e) => setKnowledgeBaseUrl(e.target.value)}
                  placeholder="https://api.company.com/knowledge"
                  sx={{ mb: 3 }}
                />

                <Typography variant="h6" sx={{ mb: 2 }}>
                  Behavioral Guardrails
                </Typography>
                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  label="Define rules and boundaries"
                  value={behavioralGuardrails}
                  onChange={(e) => setBehavioralGuardrails(e.target.value)}
                  placeholder="Example: Always be polite and professional. Never share sensitive information. Redirect to human agent for billing disputes."
                  sx={{ mb: 3 }}
                />

                <Typography variant="h6" sx={{ mb: 2 }}>
                  Contextual Memory
                </Typography>
                <FormControl component="fieldset">
                  <RadioGroup
                    value={memoryType}
                    onChange={(e) => setMemoryType(e.target.value)}
                  >
                    <FormControlLabel
                      value="short-term"
                      control={<Radio />}
                      label="Short-term (current conversation only)"
                    />
                    <FormControlLabel
                      value="long-term"
                      control={<Radio />}
                      label="Long-term (across multiple conversations)"
                    />
                  </RadioGroup>
                </FormControl>
              </Box>
            </TabPanel>

            {/* Tab 3: Integrations & Deployment */}
            <TabPanel value={tabValue} index={2}>
              <Box sx={{ height: 600, overflow: 'auto' }}>
                <Typography variant="h6" sx={{ mb: 2 }}>
                  API & LLM Connector Hub
                </Typography>
                <Button
                  variant="outlined"
                  startIcon={<Add />}
                  onClick={() => setIntegrationDialogOpen(true)}
                  sx={{ mb: 3 }}
                >
                  Connect New Integration
                </Button>

                <Typography variant="h6" sx={{ mb: 2 }}>
                  Omnichannel Configuration
                </Typography>
                {channelConfigs.map((channel) => (
                  <FormControlLabel
                    key={channel.id}
                    control={
                      <Checkbox
                        checked={selectedChannels.includes(channel.id)}
                        onChange={() => handleChannelToggle(channel.id)}
                      />
                    }
                    label={channel.name}
                    sx={{ display: 'block', mb: 1 }}
                  />
                ))}

                <Divider sx={{ my: 3 }} />

                <Typography variant="h6" sx={{ mb: 2 }}>
                  A/B Testing Configuration
                </Typography>
                {abTestVariants.map((variant) => (
                  <Box key={variant.id} sx={{ mb: 2, p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>
                      {variant.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      {variant.description}
                    </Typography>
                    <Chip
                      label={`${variant.trafficPercentage}% traffic`}
                      size="small"
                      color="primary"
                    />
                  </Box>
                ))}
              </Box>
            </TabPanel>
          </Paper>
        </Box>
      </Box>

      {/* Integration Dialog */}
      <Dialog
        open={integrationDialogOpen}
        onClose={() => setIntegrationDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Connect Integration</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Choose an integration to connect to your virtual agent
          </Typography>
          <List>
            {integrations.map((integration) => (
              <ListItem
                key={integration.id}
                sx={{
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 1,
                  mb: 1,
                  cursor: 'pointer',
                  '&:hover': {
                    backgroundColor: 'action.hover',
                  },
                }}
                onClick={() => {
                  console.log('Connecting to:', integration.name);
                  setIntegrationDialogOpen(false);
                }}
              >
                <ListItemIcon>
                  {getIntegrationIcon(integration.icon)}
                </ListItemIcon>
                <ListItemText
                  primary={integration.name}
                  secondary={integration.description}
                />
                <Chip
                  label={integration.status}
                  size="small"
                  color={integration.status === 'connected' ? 'success' : 'default'}
                />
              </ListItem>
            ))}
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIntegrationDialogOpen(false)}>
            Cancel
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AgentStudio; 