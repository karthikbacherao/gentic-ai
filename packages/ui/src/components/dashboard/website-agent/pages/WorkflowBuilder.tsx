// @ts-nocheck
"use client";

import * as React from 'react';
import { styled } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import SaveIcon from '@mui/icons-material/Save';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import StopIcon from '@mui/icons-material/Stop';
import UndoIcon from '@mui/icons-material/Undo';
import RedoIcon from '@mui/icons-material/Redo';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import FitScreenIcon from '@mui/icons-material/FitScreen';
import AddIcon from '@mui/icons-material/Add';
import SettingsIcon from '@mui/icons-material/Settings';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import ChatIcon from '@mui/icons-material/Chat';
import PsychologyIcon from '@mui/icons-material/Psychology';
import SupportIcon from '@mui/icons-material/Support';
import ApiIcon from '@mui/icons-material/Api';
import StorageIcon from '@mui/icons-material/Storage';
import { useRouter, useSearchParams } from 'next/navigation';
import { workflowData } from './demo-data/workflowData';

const nodeTypes = [
  {
    type: 'input',
    name: 'User Input',
    description: 'Starting point for user interactions',
    icon: <ChatIcon />,
    color: '#2196f3',
  },
  {
    type: 'condition',
    name: 'Condition',
    description: 'Branch logic based on conditions',
    icon: <PsychologyIcon />,
    color: '#ff9800',
  },
  {
    type: 'action',
    name: 'Action',
    description: 'Perform specific actions',
    icon: <SettingsIcon />,
    color: '#4caf50',
  },
  {
    type: 'api',
    name: 'API Call',
    description: 'Make external API requests',
    icon: <ApiIcon />,
    color: '#9c27b0',
  },
  {
    type: 'database',
    name: 'Database',
    description: 'Store or retrieve data',
    icon: <StorageIcon />,
    color: '#607d8b',
  },
  {
    type: 'escalation',
    name: 'Human Escalation',
    description: 'Transfer to human agent',
    icon: <SupportIcon />,
    color: '#f44336',
  },
];

const initialNodes = [
  {
    id: '1',
    type: 'input',
    position: { x: 250, y: 100 },
    data: { label: 'User Input', description: 'Start conversation' },
  },
  {
    id: '2',
    type: 'condition',
    position: { x: 450, y: 100 },
    data: { label: 'Intent Detection', description: 'Analyze user intent' },
  },
  {
    id: '3',
    type: 'action',
    position: { x: 650, y: 100 },
    data: { label: 'Response', description: 'Generate response' },
  },
];

const initialEdges = [
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e2-3', source: '2', target: '3' },
];

// Mock Workflow Editor Component
const MockWorkflowEditor = ({ nodes, edges, onNodesChange, onEdgesChange }: any) => {
  return (
    <Box sx={{ 
      width: '100%', 
      height: '100%', 
      bgcolor: 'grey.50',
      position: 'relative',
      overflow: 'auto'
    }}>
      {/* Canvas Grid */}
      <Box sx={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundImage: `
          linear-gradient(rgba(0,0,0,0.1) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0,0,0,0.1) 1px, transparent 1px)
        `,
        backgroundSize: '20px 20px',
        opacity: 0.3,
      }} />
      
      {/* Nodes */}
      {nodes.map((node: any) => (
        <Box
          key={node.id}
          sx={{
            position: 'absolute',
            left: node.position.x,
            top: node.position.y,
            width: 200,
            height: 80,
            bgcolor: 'white',
            border: 2,
            borderColor: 'primary.main',
            borderRadius: 2,
            p: 2,
            cursor: 'move',
            '&:hover': {
              boxShadow: 3,
              transform: 'scale(1.02)',
              transition: 'all 0.2s ease-in-out',
            },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            {nodeTypes.find(nt => nt.type === node.type)?.icon}
            <Typography variant="subtitle2" fontWeight="bold">
              {node.data.label}
            </Typography>
          </Box>
          <Typography variant="caption" color="text.secondary">
            {node.data.description}
          </Typography>
        </Box>
      ))}
      
      {/* Edges */}
      {edges.map((edge: any) => {
        const sourceNode = nodes.find((n: any) => n.id === edge.source);
        const targetNode = nodes.find((n: any) => n.id === edge.target);
        if (!sourceNode || !targetNode) return null;
        
        const startX = sourceNode.position.x + 200;
        const startY = sourceNode.position.y + 40;
        const endX = targetNode.position.x;
        const endY = targetNode.position.y + 40;
        
        return (
          <svg
            key={edge.id}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          >
            <defs>
              <marker
                id={`arrow-${edge.id}`}
                markerWidth="10"
                markerHeight="10"
                refX="9"
                refY="3"
                orient="auto"
                markerUnits="strokeWidth"
              >
                <polygon points="0,0 0,6 9,3" fill="#666" />
              </marker>
            </defs>
            <line
              x1={startX}
              y1={startY}
              x2={endX}
              y2={endY}
              stroke="#666"
              strokeWidth="2"
              markerEnd={`url(#arrow-${edge.id})`}
            />
          </svg>
        );
      })}
      
      {/* Add Node Button */}
      <Box sx={{
        position: 'absolute',
        bottom: 20,
        right: 20,
      }}>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          sx={{ borderRadius: '50%', width: 56, height: 56, minWidth: 0 }}
        >
          <AddIcon />
        </Button>
      </Box>
    </Box>
  );
};

export default function WorkflowBuilder() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const workflowId = searchParams.get('id');
  const template = searchParams.get('template');

  const [workflow, setWorkflow] = React.useState<any>(null);
  const [workflowName, setWorkflowName] = React.useState('New Workflow');
  const [workflowDescription, setWorkflowDescription] = React.useState('');
  const [workflowType, setWorkflowType] = React.useState('Lead Qualification');
  const [isEditing, setIsEditing] = React.useState(false);
  const [isRunning, setIsRunning] = React.useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = React.useState(false);
  const [settingsDialogOpen, setSettingsDialogOpen] = React.useState(false);
  const [nodes, setNodes] = React.useState(initialNodes);
  const [edges, setEdges] = React.useState(initialEdges);
  const [snackbar, setSnackbar] = React.useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'info',
  });

  React.useEffect(() => {
    if (workflowId) {
      // Load existing workflow
      const existingWorkflow = workflowData.find(w => w.id === workflowId);
      if (existingWorkflow) {
        setWorkflow(existingWorkflow);
        setWorkflowName(existingWorkflow.name);
        setWorkflowDescription(existingWorkflow.description);
        setWorkflowType(existingWorkflow.type);
        setIsEditing(true);
      }
    } else if (template) {
      // Load template
      setWorkflowName(`${template.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} Workflow`);
      setWorkflowDescription(`Template-based workflow for ${template.replace(/-/g, ' ')}`);
      setWorkflowType(template.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()));
    }
  }, [workflowId, template]);

  const handleSave = () => {
    setSaveDialogOpen(true);
  };

  const handleSaveWorkflow = () => {
    setSaveDialogOpen(false);
    setSnackbar({
      open: true,
      message: `Workflow "${workflowName}" saved successfully`,
      severity: 'success',
    });
  };

  const handleRun = () => {
    setIsRunning(true);
    setSnackbar({
      open: true,
      message: 'Workflow is now running in test mode',
      severity: 'info',
    });
  };

  const handleStop = () => {
    setIsRunning(false);
    setSnackbar({
      open: true,
      message: 'Workflow stopped',
      severity: 'info',
    });
  };

  const handleUndo = () => {
    setSnackbar({
      open: true,
      message: 'Undo action performed',
      severity: 'info',
    });
  };

  const handleRedo = () => {
    setSnackbar({
      open: true,
      message: 'Redo action performed',
      severity: 'info',
    });
  };

  const handleZoomIn = () => {
    setSnackbar({
      open: true,
      message: 'Zoomed in',
      severity: 'info',
    });
  };

  const handleZoomOut = () => {
    setSnackbar({
      open: true,
      message: 'Zoomed out',
      severity: 'info',
    });
  };

  const handleFitScreen = () => {
    setSnackbar({
      open: true,
      message: 'Fitted to screen',
      severity: 'info',
    });
  };

  const handleAddNode = (nodeType: any) => {
    const newNode = {
      id: `node-${Date.now()}`,
      type: nodeType.type,
      position: { x: Math.random() * 400 + 100, y: Math.random() * 300 + 100 },
      data: { label: nodeType.name, description: nodeType.description },
    };
    setNodes([...nodes, newNode]);
    setSnackbar({
      open: true,
      message: `Added ${nodeType.name} node`,
      severity: 'success',
    });
  };

  return (
    <Box sx={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, sm: 6 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <AccountTreeIcon color="primary" />
              <Box>
                <Typography variant="h6">
                  {isEditing ? 'Edit Workflow' : 'Create Workflow'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {workflowName}
                </Typography>
              </Box>
            </Box>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Stack direction="row" spacing={1} justifyContent="flex-end">
              <Button
                variant="outlined"
                startIcon={<UndoIcon />}
                onClick={handleUndo}
                size="small"
              >
                Undo
              </Button>
              <Button
                variant="outlined"
                startIcon={<RedoIcon />}
                onClick={handleRedo}
                size="small"
              >
                Redo
              </Button>
              <Button
                variant="outlined"
                startIcon={<SettingsIcon />}
                onClick={() => setSettingsDialogOpen(true)}
                size="small"
              >
                Settings
              </Button>
              <Button
                variant="contained"
                startIcon={<SaveIcon />}
                onClick={handleSave}
                size="small"
              >
                Save
              </Button>
              {isRunning ? (
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<StopIcon />}
                  onClick={handleStop}
                  size="small"
                >
                  Stop
                </Button>
              ) : (
                <Button
                  variant="contained"
                  color="success"
                  startIcon={<PlayArrowIcon />}
                  onClick={handleRun}
                  size="small"
                >
                  Run
                </Button>
              )}
            </Stack>
          </Grid>
        </Grid>
      </Box>

      {/* Main Content */}
      <Box sx={{ flex: 1, display: 'flex' }}>
        {/* Sidebar - Node Palette */}
        <Box sx={{ width: 280, borderRight: 1, borderColor: 'divider', bgcolor: 'background.paper', p: 2 }}>
          <Typography variant="h6" gutterBottom>
            Node Palette
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Click nodes to add them to the canvas
          </Typography>
          
          <Stack spacing={1}>
            {nodeTypes.map((nodeType) => (
              <Card
                key={nodeType.type}
                sx={{
                  cursor: 'pointer',
                  '&:hover': {
                    boxShadow: (theme) => theme.shadows[4],
                    transform: 'translateY(-1px)',
                    transition: 'all 0.2s ease-in-out',
                  },
                }}
                onClick={() => handleAddNode(nodeType)}
              >
                <CardContent sx={{ py: 1.5, px: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: 1,
                        bgcolor: nodeType.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                      }}
                    >
                      {nodeType.icon}
                    </Box>
                    <Box sx={{ flexGrow: 1 }}>
                      <Typography variant="subtitle2">
                        {nodeType.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {nodeType.description}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Stack>

          <Divider sx={{ my: 3 }} />

          {/* Zoom Controls */}
          <Typography variant="subtitle2" gutterBottom>
            View Controls
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
            <Tooltip title="Zoom In">
              <IconButton size="small" onClick={handleZoomIn}>
                <ZoomInIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Zoom Out">
              <IconButton size="small" onClick={handleZoomOut}>
                <ZoomOutIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Fit to Screen">
              <IconButton size="small" onClick={handleFitScreen}>
                <FitScreenIcon />
              </IconButton>
            </Tooltip>
          </Stack>

          {/* Workflow Info */}
          <Divider sx={{ my: 3 }} />
          <Typography variant="subtitle2" gutterBottom>
            Workflow Info
          </Typography>
          <Stack spacing={1}>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Nodes: {nodes.length}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Connections: {edges.length}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Status: {isRunning ? 'Running' : 'Stopped'}
              </Typography>
            </Box>
          </Stack>
        </Box>

        {/* Canvas Area */}
        <Box sx={{ flex: 1, bgcolor: 'grey.50', position: 'relative' }}>
          <MockWorkflowEditor
            nodes={nodes}
            edges={edges}
            onNodesChange={() => {}}
            onEdgesChange={() => {}}
          />
        </Box>
      </Box>

      {/* Save Dialog */}
      <Dialog open={saveDialogOpen} onClose={() => setSaveDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Save Workflow
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Workflow Name"
              value={workflowName}
              onChange={(e) => setWorkflowName(e.target.value)}
              fullWidth
            />
            <TextField
              label="Description"
              value={workflowDescription}
              onChange={(e) => setWorkflowDescription(e.target.value)}
              multiline
              rows={3}
              fullWidth
            />
            <FormControl fullWidth>
              <InputLabel>Workflow Type</InputLabel>
              <Select
                value={workflowType}
                label="Workflow Type"
                onChange={(e) => setWorkflowType(e.target.value)}
              >
                <MenuItem value="Lead Qualification">Lead Qualification</MenuItem>
                <MenuItem value="Customer Support">Customer Support</MenuItem>
                <MenuItem value="Appointment Booking">Appointment Booking</MenuItem>
                <MenuItem value="Product Recommendations">Product Recommendations</MenuItem>
                <MenuItem value="Order Management">Order Management</MenuItem>
                <MenuItem value="HR & Recruitment">HR & Recruitment</MenuItem>
                <MenuItem value="Technical Support">Technical Support</MenuItem>
                <MenuItem value="Feedback Collection">Feedback Collection</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSaveDialogOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSaveWorkflow} variant="contained">
            Save Workflow
          </Button>
        </DialogActions>
      </Dialog>

      {/* Settings Dialog */}
      <Dialog open={settingsDialogOpen} onClose={() => setSettingsDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Workflow Settings
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="h6" gutterBottom>
                General Settings
              </Typography>
              <Stack spacing={2}>
                <TextField
                  label="Timeout (seconds)"
                  type="number"
                  defaultValue={30}
                  fullWidth
                />
                <TextField
                  label="Max Retries"
                  type="number"
                  defaultValue={3}
                  fullWidth
                />
                <FormControl fullWidth>
                  <InputLabel>Error Handling</InputLabel>
                  <Select defaultValue="escalate" label="Error Handling">
                    <MenuItem value="escalate">Escalate to Human</MenuItem>
                    <MenuItem value="retry">Retry</MenuItem>
                    <MenuItem value="fallback">Use Fallback Response</MenuItem>
                  </Select>
                </FormControl>
              </Stack>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="h6" gutterBottom>
                Advanced Settings
              </Typography>
              <Stack spacing={2}>
                <FormControl fullWidth>
                  <InputLabel>Execution Mode</InputLabel>
                  <Select defaultValue="sequential" label="Execution Mode">
                    <MenuItem value="sequential">Sequential</MenuItem>
                    <MenuItem value="parallel">Parallel</MenuItem>
                    <MenuItem value="conditional">Conditional</MenuItem>
                  </Select>
                </FormControl>
                <TextField
                  label="Memory Limit (MB)"
                  type="number"
                  defaultValue={512}
                  fullWidth
                />
                <FormControl fullWidth>
                  <InputLabel>Logging Level</InputLabel>
                  <Select defaultValue="info" label="Logging Level">
                    <MenuItem value="debug">Debug</MenuItem>
                    <MenuItem value="info">Info</MenuItem>
                    <MenuItem value="warn">Warning</MenuItem>
                    <MenuItem value="error">Error</MenuItem>
                  </Select>
                </FormControl>
              </Stack>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSettingsDialogOpen(false)}>
            Cancel
          </Button>
          <Button onClick={() => setSettingsDialogOpen(false)} variant="contained">
            Apply Settings
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
} 