// @ts-nocheck
'use client';

import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Slider,
  Typography,
  Chip,
  Switch,
  FormControlLabel,
  Grid,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
} from '@mui/icons-material';

import DashboardHeader from '../components/common/DashboardHeader';
import SectionContainer from '../components/common/SectionContainer';
import DataTable from '../components/common/DataTable';
import StatusBadge from '../components/common/StatusBadge';
import { useUser } from '../context/UserContext';
import {
  GuidanceCard,
  CallSummaryTemplate,
  NextBestActionRule,
  ComplianceRule,
  AutoQACriteria,
  fetchGuidanceCards,
  fetchCallSummaryTemplates,
  fetchNextBestActionRules,
  fetchComplianceRules,
  fetchAutoQACriteria,
} from './demo-data/configurationData';

export default function Configuration() {
  const { hasPermission } = useUser();
  const [guidanceCards, setGuidanceCards] = useState<GuidanceCard[]>([]);
  const [callSummaryTemplates, setCallSummaryTemplates] = useState<CallSummaryTemplate[]>([]);
  const [nextBestActionRules, setNextBestActionRules] = useState<NextBestActionRule[]>([]);
  const [complianceRules, setComplianceRules] = useState<ComplianceRule[]>([]);
  const [autoQACriteria, setAutoQACriteria] = useState<AutoQACriteria[]>([]);
  const [autoQAPercentage, setAutoQAPercentage] = useState(25);
  
  // Modal states
  const [guidanceCardModal, setGuidanceCardModal] = useState(false);
  const [editingCard, setEditingCard] = useState<GuidanceCard | null>(null);
  const [newCard, setNewCard] = useState({
    title: '',
    content: '',
    triggerKeywords: '',
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const [cards, templates, rules, compliance, criteria] = await Promise.all([
          fetchGuidanceCards(),
          fetchCallSummaryTemplates(),
          fetchNextBestActionRules(),
          fetchComplianceRules(),
          fetchAutoQACriteria(),
        ]);
        
        setGuidanceCards(cards);
        setCallSummaryTemplates(templates);
        setNextBestActionRules(rules);
        setComplianceRules(compliance);
        setAutoQACriteria(criteria);
      } catch (error) {
        console.error('Error loading configuration data:', error);
      }
    };

    loadData();
  }, []);

  const handleAddGuidanceCard = () => {
    setEditingCard(null);
    setNewCard({ title: '', content: '', triggerKeywords: '' });
    setGuidanceCardModal(true);
  };

  const handleEditGuidanceCard = (card: GuidanceCard) => {
    setEditingCard(card);
    setNewCard({
      title: card.title,
      content: card.content,
      triggerKeywords: card.triggerKeywords.join(', '),
    });
    setGuidanceCardModal(true);
  };

  const handleSaveGuidanceCard = () => {
    if (editingCard) {
      // Update existing card
      setGuidanceCards(prev => prev.map(card => 
        card.id === editingCard.id 
          ? {
              ...card,
              title: newCard.title,
              content: newCard.content,
              triggerKeywords: newCard.triggerKeywords.split(',').map(k => k.trim()),
              lastModified: new Date().toISOString().split('T')[0],
            }
          : card
      ));
    } else {
      // Add new card
      const newGuidanceCard: GuidanceCard = {
        id: Date.now().toString(),
        title: newCard.title,
        triggerCondition: 'Custom trigger',
        lastModified: new Date().toISOString().split('T')[0],
        content: newCard.content,
        triggerKeywords: newCard.triggerKeywords.split(',').map(k => k.trim()),
      };
      setGuidanceCards(prev => [...prev, newGuidanceCard]);
    }
    setGuidanceCardModal(false);
  };

  const guidanceCardColumns = [
    { field: 'title', headerName: 'Card Title', width: 200 },
    { field: 'triggerCondition', headerName: 'Trigger Condition', width: 200 },
    { field: 'lastModified', headerName: 'Last Modified', width: 120 },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 120,
      renderCell: (params: any) => (
        <Box>
          <Tooltip title="Edit">
            <IconButton size="small" onClick={() => handleEditGuidanceCard(params.row)}>
              <EditIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton size="small" color="error">
              <DeleteIcon />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  const nextBestActionColumns = [
    { field: 'ruleName', headerName: 'Rule Name', width: 200 },
    { field: 'condition', headerName: 'Condition', width: 250 },
    { field: 'action', headerName: 'Action', width: 200 },
    { field: 'priority', headerName: 'Priority', width: 100 },
    {
      field: 'isActive',
      headerName: 'Status',
      width: 100,
      renderCell: (params: any) => (
        <StatusBadge 
          status={params.row.isActive ? 'Active' : 'Inactive'} 
        />
      ),
    },
  ];

  const complianceColumns = [
    { field: 'keyword', headerName: 'Keyword', width: 200 },
    { field: 'category', headerName: 'Category', width: 150 },
    {
      field: 'severity',
      headerName: 'Severity',
      width: 100,
      renderCell: (params: any) => (
        <StatusBadge 
          status={params.row.severity === 'high' ? 'Error' : params.row.severity === 'medium' ? 'Needs Training' : 'Active'} 
        />
      ),
    },
    {
      field: 'isActive',
      headerName: 'Active',
      width: 100,
      renderCell: (params: any) => (
        <Switch checked={params.row.isActive} size="small" />
      ),
    },
  ];

  const autoQAColumns = [
    { field: 'criteria', headerName: 'Criteria', width: 300 },
    { field: 'category', headerName: 'Category', width: 150 },
    { field: 'weight', headerName: 'Weight (%)', width: 100 },
    {
      field: 'isActive',
      headerName: 'Active',
      width: 100,
      renderCell: (params: any) => (
        <Switch checked={params.row.isActive} size="small" />
      ),
    },
  ];

  return (
    <Box sx={{ width: '100%' }}>
      <DashboardHeader 
        title="Agent Assist Configuration"
        description="Configure guidance, automation, compliance rules, and quality assurance settings for your agent assist system."
      />

      <Box sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
        {/* Guidance & Automation Section */}
        <SectionContainer title="Guidance & Automation">
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {/* Knowledge Card Builder */}
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Knowledge Card Builder</Typography>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={handleAddGuidanceCard}
                >
                  Add New Card
                </Button>
              </Box>
              <DataTable
                rows={guidanceCards}
                columns={guidanceCardColumns}
              />
            </Box>

            {/* Call Summary Templates */}
            <Box>
              <Typography variant="h6" sx={{ mb: 2 }}>Call Summary Templates</Typography>
              <TextField
                fullWidth
                multiline
                rows={6}
                variant="outlined"
                placeholder="Enter template with placeholders like {{customer_name}}, {{issue}}, {{resolution}}..."
                defaultValue={callSummaryTemplates.find(t => t.isActive)?.template || ''}
                helperText="Use placeholders like {{customer_name}}, {{issue}}, {{resolution}}, {{agent_name}}, {{call_duration}}"
              />
            </Box>

            {/* Next-Best Action Engine */}
            <Box>
              <Typography variant="h6" sx={{ mb: 2 }}>Next-Best Action Engine</Typography>
              <DataTable
                rows={nextBestActionRules}
                columns={nextBestActionColumns}
              />
            </Box>
          </Box>
        </SectionContainer>

        {/* Compliance & Quality Section */}
        <SectionContainer title="Compliance & Quality">
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {/* Compliance Rule Editor */}
            <Box>
              <Typography variant="h6" sx={{ mb: 2 }}>Compliance Rule Editor</Typography>
              <TextField
                fullWidth
                multiline
                rows={4}
                variant="outlined"
                placeholder="Enter keywords and phrases to monitor for compliance (one per line)..."
                defaultValue={complianceRules.map(r => r.keyword).join('\n')}
                helperText="Enter keywords and phrases that the AI should monitor during calls to ensure compliance"
              />
            </Box>

            {/* Auto-QA Configuration */}
            <Box>
              <Typography variant="h6" sx={{ mb: 2 }}>Auto-QA Configuration</Typography>
              <Box sx={{ mb: 3 }}>
                <Typography gutterBottom>
                  Percentage of interactions to automatically score: {autoQAPercentage}%
                </Typography>
                <Slider
                  value={autoQAPercentage}
                  onChange={(_, value) => setAutoQAPercentage(value as number)}
                  min={0}
                  max={100}
                  step={5}
                  marks
                  valueLabelDisplay="auto"
                  sx={{ maxWidth: 400 }}
                />
              </Box>
              <DataTable
                rows={autoQACriteria}
                columns={autoQAColumns}
              />
            </Box>
          </Box>
        </SectionContainer>
      </Box>

      {/* Guidance Card Modal */}
      <Dialog 
        open={guidanceCardModal} 
        onClose={() => setGuidanceCardModal(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {editingCard ? 'Edit Guidance Card' : 'Add New Guidance Card'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              label="Card Title"
              fullWidth
              value={newCard.title}
              onChange={(e) => setNewCard(prev => ({ ...prev, title: e.target.value }))}
            />
            <TextField
              label="Content"
              fullWidth
              multiline
              rows={4}
              value={newCard.content}
              onChange={(e) => setNewCard(prev => ({ ...prev, content: e.target.value }))}
              placeholder="Enter the guidance content that will be shown to agents..."
            />
            <TextField
              label="Trigger Keywords"
              fullWidth
              value={newCard.triggerKeywords}
              onChange={(e) => setNewCard(prev => ({ ...prev, triggerKeywords: e.target.value }))}
              placeholder="Enter keywords separated by commas (e.g., cancel, billing, technical)"
              helperText="Keywords that will trigger this guidance card to appear"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setGuidanceCardModal(false)}>
            Cancel
          </Button>
          <Button 
            variant="contained" 
            onClick={handleSaveGuidanceCard}
            disabled={!newCard.title || !newCard.content}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
} 