// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Chip from '@mui/material/Chip';
import Avatar from '@mui/material/Avatar';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemText from '@mui/material/ListItemText';
import ListItemSecondaryAction from '@mui/material/ListItemSecondaryAction';
import IconButton from '@mui/material/IconButton';
import {
  DashboardCard,
  ComplianceCalendar,
  DataTable,
  Modal,
  StatusBadge,
  TextInput,
} from '../components';
import {
  Add,
  CalendarToday,
  List as ListIcon,
  Event,
  People,
  Description,
  Download,
  Edit,
  Delete,
  CheckCircle,
  Schedule,
  Warning,
  Person,
} from '@mui/icons-material';

// Types
export interface Meeting {
  id: string;
  title: string;
  type: 'Board' | 'AGM' | 'EGM';
  date: string;
  time: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  agenda: string;
  minutes_text?: string;
  attendees: string[];
  actionItems?: string[];
  location?: string;
  duration?: string;
}

export interface Director {
  id: string;
  name: string;
  designation: string;
  mbp1Status: 'Received' | 'Pending' | 'Overdue';
  lastSubmissionDate?: string;
  nextDueDate?: string;
}

// Mock data
const mockMeetings: Meeting[] = [
  {
    id: '1',
    title: 'Q1 2024 Board Meeting',
    type: 'Board',
    date: '2024-03-15',
    time: '10:00 AM',
    status: 'Completed',
    agenda: 'Review Q1 financial performance, discuss strategic initiatives, approve budget for Q2',
    minutes_text: 'Meeting commenced at 10:00 AM. All directors present. Q1 performance reviewed and approved. Strategic initiatives discussed and approved. Q2 budget approved unanimously.',
    attendees: ['John Smith', 'Jane Doe', 'Mike Johnson', 'Sarah Wilson'],
    actionItems: ['Prepare Q2 budget details', 'Review strategic plan', 'Schedule follow-up meeting'],
    location: 'Conference Room A',
    duration: '2 hours',
  },
  {
    id: '2',
    title: 'Annual General Meeting 2024',
    type: 'AGM',
    date: '2024-06-30',
    time: '2:00 PM',
    status: 'Scheduled',
    agenda: 'Annual accounts presentation, director elections, dividend declaration, shareholder queries',
    attendees: ['John Smith', 'Jane Doe', 'Mike Johnson', 'Sarah Wilson', 'Shareholders'],
    location: 'Main Auditorium',
    duration: '3 hours',
  },
  {
    id: '3',
    title: 'Emergency Board Meeting',
    type: 'Board',
    date: '2024-04-10',
    time: '3:00 PM',
    status: 'Scheduled',
    agenda: 'Discuss urgent regulatory compliance matters and required actions',
    attendees: ['John Smith', 'Jane Doe', 'Mike Johnson'],
    location: 'Board Room',
    duration: '1 hour',
  },
  {
    id: '4',
    title: 'Extraordinary General Meeting',
    type: 'EGM',
    date: '2024-05-20',
    time: '11:00 AM',
    status: 'Scheduled',
    agenda: 'Approval of major business transaction and capital restructuring',
    attendees: ['John Smith', 'Jane Doe', 'Mike Johnson', 'Sarah Wilson', 'Shareholders'],
    location: 'Main Auditorium',
    duration: '2.5 hours',
  },
  {
    id: '5',
    title: 'Q4 2023 Board Meeting',
    type: 'Board',
    date: '2023-12-20',
    time: '9:00 AM',
    status: 'Completed',
    agenda: 'Year-end review, annual planning, compliance audit results',
    minutes_text: 'Meeting held to review year-end performance and plan for next year. All compliance requirements met. Annual budget approved.',
    attendees: ['John Smith', 'Jane Doe', 'Mike Johnson', 'Sarah Wilson'],
    actionItems: ['Implement new compliance procedures', 'Prepare annual report', 'Schedule AGM'],
    location: 'Conference Room A',
    duration: '2.5 hours',
  },
];

const mockDirectors: Director[] = [
  {
    id: '1',
    name: 'John Smith',
    designation: 'Chairman & Managing Director',
    mbp1Status: 'Received',
    lastSubmissionDate: '2024-01-15',
    nextDueDate: '2025-01-15',
  },
  {
    id: '2',
    name: 'Jane Doe',
    designation: 'Independent Director',
    mbp1Status: 'Received',
    lastSubmissionDate: '2024-01-20',
    nextDueDate: '2025-01-20',
  },
  {
    id: '3',
    name: 'Mike Johnson',
    designation: 'Executive Director',
    mbp1Status: 'Pending',
    lastSubmissionDate: '2023-12-15',
    nextDueDate: '2024-04-15',
  },
  {
    id: '4',
    name: 'Sarah Wilson',
    designation: 'Independent Director',
    mbp1Status: 'Overdue',
    lastSubmissionDate: '2023-11-30',
    nextDueDate: '2024-03-30',
  },
];

export default function MeetingsPage() {
  const theme = useTheme();
  const [activeTab, setActiveTab] = React.useState(0);
  const [meetings, setMeetings] = React.useState<Meeting[]>(mockMeetings);
  const [directors] = React.useState<Director[]>(mockDirectors);
  const [showNewMeetingModal, setShowNewMeetingModal] = React.useState(false);
  const [showMeetingDetailsModal, setShowMeetingDetailsModal] = React.useState(false);
  const [selectedMeeting, setSelectedMeeting] = React.useState<Meeting | null>(null);
  const [newMeeting, setNewMeeting] = React.useState<Partial<Meeting>>({
    type: 'Board',
    attendees: [],
  });

  // Handle tab change
  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  // Handle new meeting form
  const handleNewMeetingSubmit = () => {
    const meeting: Meeting = {
      id: Date.now().toString(),
      title: newMeeting.title || 'New Meeting',
      type: newMeeting.type || 'Board',
      date: newMeeting.date || '',
      time: newMeeting.time || '',
      status: 'Scheduled',
      agenda: newMeeting.agenda || '',
      attendees: newMeeting.attendees || [],
      location: newMeeting.location || '',
      duration: newMeeting.duration || '',
    };

    setMeetings(prev => [meeting, ...prev]);
    setShowNewMeetingModal(false);
    setNewMeeting({ type: 'Board', attendees: [] });
  };

  // Handle meeting selection
  const handleMeetingSelect = (meeting: Meeting) => {
    setSelectedMeeting(meeting);
    setShowMeetingDetailsModal(true);
  };

  // Handle attendees input
  const handleAttendeesChange = (value: string) => {
    const attendees = value.split(',').map(name => name.trim()).filter(name => name);
    setNewMeeting(prev => ({ ...prev, attendees }));
  };

  // Calendar deadlines for ComplianceCalendar
  const calendarDeadlines = meetings.map(meeting => {
    let type: 'roc' | 'tax' | 'gst' | 'meeting' | 'other' = 'other';
    if (meeting.type === 'Board') type = 'meeting';
    else if (meeting.type === 'AGM' || meeting.type === 'EGM') type = 'roc';

    let urgency: 'low' | 'medium' | 'high' | 'critical' = 'high';
    if (meeting.status === 'Completed') urgency = 'low';
    else if (meeting.status === 'Scheduled') urgency = 'high';
    else if (meeting.status === 'Cancelled') urgency = 'critical';

    let status: 'pending' | 'completed' | 'overdue' = 'pending';
    if (meeting.status === 'Completed') status = 'completed';
    else if (meeting.status === 'Scheduled') status = 'pending';
    else if (meeting.status === 'Cancelled') status = 'overdue';

    return {
      id: meeting.id,
      title: meeting.title,
      dueDate: new Date(meeting.date),
      type,
      urgency,
      status,
      description: meeting.agenda,
    };
  });

  // DataTable columns and rows
  const tableColumns = [
    { field: 'title', headerName: 'Meeting Title', width: 250 },
    { field: 'date', headerName: 'Date', width: 120 },
    { field: 'time', headerName: 'Time', width: 100 },
    { field: 'type', headerName: 'Type', width: 100 },
    { field: 'status', headerName: 'Status', width: 120 },
    { field: 'actions', headerName: 'Actions', width: 120 },
  ];

  const tableRows = meetings.map(meeting => ({
    id: meeting.id,
    title: meeting.title,
    date: new Date(meeting.date).toLocaleDateString(),
    time: meeting.time,
    type: meeting.type,
    status: meeting.status,
    actions: (
      <Button
        variant="outlined"
        size="small"
        onClick={() => handleMeetingSelect(meeting)}
      >
        View Details
      </Button>
    ),
  }));

  // Get status badge color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Received':
        return 'success';
      case 'Pending':
        return 'warning';
      case 'Overdue':
        return 'error';
      default:
        return 'default';
    }
  };

  return (
    <Box sx={{ width: '100%', p: 3 }}>
      {/* Page Header */}
      <Typography
        variant="h4"
        component="h1"
        sx={{
          fontSize: theme.sizing === 'dense' ? '1.5rem' : theme.sizing === 'compact' ? '1.25rem' : '2rem',
          fontWeight: 700,
          mb: 3,
          color: 'text.primary',
        }}
      >
        Meetings Management
      </Typography>

      {/* Schedule New Meeting Button */}
      <Box sx={{ mb: 3 }}>
        <Button
          variant="contained"
          size="large"
          startIcon={<Add />}
          onClick={() => setShowNewMeetingModal(true)}
          sx={{
            px: 3,
            py: 1.5,
            fontSize: '1rem',
            fontWeight: 600,
          }}
        >
          Schedule New Meeting
        </Button>
      </Box>

      {/* Tabbed View */}
      <DashboardCard title="Meetings" sx={{ mb: 3 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
          <Tabs value={activeTab} onChange={handleTabChange}>
            <Tab 
              icon={<CalendarToday />} 
              label="Calendar View" 
              iconPosition="start"
            />
            <Tab 
              icon={<ListIcon />} 
              label="List View" 
              iconPosition="start"
            />
          </Tabs>
        </Box>

        {/* Tab Content */}
        {activeTab === 0 && (
          <ComplianceCalendar
            deadlines={calendarDeadlines}
            onDeadlineClick={(deadline) => {
              const meeting = meetings.find(m => m.id === deadline.id);
              if (meeting) handleMeetingSelect(meeting);
            }}
          />
        )}

        {activeTab === 1 && (
          <DataTable
            columns={tableColumns}
            rows={tableRows}
            title="All Meetings"
            searchable
            filterable
          />
        )}
      </DashboardCard>

      {/* Director Disclosures */}
      <DashboardCard title="Annual Director Disclosures (MBP-1)">
        <List>
          {directors.map((director) => (
            <ListItem key={director.id} divider>
              <ListItemAvatar>
                <Avatar>
                  <Person />
                </Avatar>
              </ListItemAvatar>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Stack spacing={0.5}>
                  <Typography variant="body1" fontWeight={500}>
                    {director.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {director.designation}
                  </Typography>
                  <Stack direction="row" spacing={2} alignItems="center">
                    <StatusBadge
                      status={
                        director.mbp1Status === 'Received'
                          ? 'success'
                          : director.mbp1Status === 'Pending'
                          ? 'warning'
                          : 'error'
                      }
                      label={director.mbp1Status}
                      color={getStatusColor(director.mbp1Status)}
                    />
                    {director.lastSubmissionDate && (
                      <Typography variant="caption" color="text.secondary">
                        Last: {new Date(director.lastSubmissionDate).toLocaleDateString()}
                      </Typography>
                    )}
                    {director.nextDueDate && (
                      <Typography variant="caption" color="text.secondary">
                        Due: {new Date(director.nextDueDate).toLocaleDateString()}
                      </Typography>
                    )}
                  </Stack>
                </Stack>
              </Box>
              <ListItemSecondaryAction>
                <IconButton size="small">
                  <Edit />
                </IconButton>
              </ListItemSecondaryAction>
            </ListItem>
          ))}
        </List>
      </DashboardCard>

      {/* New Meeting Modal */}
      <Modal
        open={showNewMeetingModal}
        onClose={() => setShowNewMeetingModal(false)}
        title="Schedule New Meeting"
        maxWidth="md"
      >
        <Stack spacing={3}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Meeting Type</InputLabel>
                <Select
                  value={newMeeting.type}
                  onChange={(e) => setNewMeeting(prev => ({ ...prev, type: e.target.value as any }))}
                  label="Meeting Type"
                >
                  <MenuItem value="Board">Board Meeting</MenuItem>
                  <MenuItem value="AGM">Annual General Meeting (AGM)</MenuItem>
                  <MenuItem value="EGM">Extraordinary General Meeting (EGM)</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Meeting Title"
                value={newMeeting.title || ''}
                onChange={(e) => setNewMeeting(prev => ({ ...prev, title: e.target.value }))}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                type="date"
                label="Date"
                value={newMeeting.date || ''}
                onChange={(e) => setNewMeeting(prev => ({ ...prev, date: e.target.value }))}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                type="time"
                label="Time"
                value={newMeeting.time || ''}
                onChange={(e) => setNewMeeting(prev => ({ ...prev, time: e.target.value }))}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Location"
                value={newMeeting.location || ''}
                onChange={(e) => setNewMeeting(prev => ({ ...prev, location: e.target.value }))}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Duration"
                value={newMeeting.duration || ''}
                onChange={(e) => setNewMeeting(prev => ({ ...prev, duration: e.target.value }))}
                placeholder="e.g., 2 hours"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={4}
                label="Agenda"
                value={newMeeting.agenda || ''}
                onChange={(e) => setNewMeeting(prev => ({ ...prev, agenda: e.target.value }))}
                placeholder="Enter meeting agenda..."
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Attendees"
                value={newMeeting.attendees?.join(', ') || ''}
                onChange={(e) => handleAttendeesChange(e.target.value)}
                placeholder="Enter attendee names separated by commas"
                helperText="Separate multiple attendees with commas"
              />
            </Grid>
          </Grid>

          <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
            <Button
              variant="contained"
              onClick={handleNewMeetingSubmit}
              disabled={!newMeeting.title || !newMeeting.date || !newMeeting.time}
            >
              Schedule Meeting
            </Button>
            <Button
              variant="outlined"
              onClick={() => setShowNewMeetingModal(false)}
            >
              Cancel
            </Button>
          </Stack>
        </Stack>
      </Modal>

      {/* Meeting Details Modal */}
      <Modal
        open={showMeetingDetailsModal}
        onClose={() => setShowMeetingDetailsModal(false)}
        title={selectedMeeting?.title || 'Meeting Details'}
        maxWidth="lg"
      >
        {selectedMeeting && (
          <Stack spacing={3}>
            {/* Meeting Info */}
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Meeting Type
                </Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  {selectedMeeting.type}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Status
                </Typography>
                <StatusBadge
                  status={selectedMeeting.status}
                  label={selectedMeeting.status}
                  color={selectedMeeting.status === 'Completed' ? 'success' : 
                         selectedMeeting.status === 'Scheduled' ? 'warning' : 'error'}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Date & Time
                </Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  {new Date(selectedMeeting.date).toLocaleDateString()} at {selectedMeeting.time}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle2" color="text.secondary">
                  Duration
                </Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  {selectedMeeting.duration || 'Not specified'}
                </Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="subtitle2" color="text.secondary">
                  Location
                </Typography>
                <Typography variant="body1" sx={{ mb: 2 }}>
                  {selectedMeeting.location || 'Not specified'}
                </Typography>
              </Grid>
            </Grid>

            {/* Attendees */}
            <Box>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Attendees
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                {selectedMeeting.attendees.map((attendee, index) => (
                  <Chip
                    key={index}
                    label={attendee}
                    icon={<Person />}
                    variant="outlined"
                    size="small"
                  />
                ))}
              </Stack>
            </Box>

            {/* Agenda */}
            <Box>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Agenda
              </Typography>
              <Typography variant="body1" sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                {selectedMeeting.agenda}
              </Typography>
            </Box>

            {/* Minutes */}
            {selectedMeeting.status === 'Completed' && (
              <Box>
                <Typography variant="h6" sx={{ mb: 2 }}>
                  Minutes of Meeting
                </Typography>
                <TextField
                  fullWidth
                  multiline
                  rows={6}
                  value={selectedMeeting.minutes_text || ''}
                  placeholder="Enter meeting minutes..."
                  variant="outlined"
                />
              </Box>
            )}

            {/* Action Items */}
            {selectedMeeting.actionItems && selectedMeeting.actionItems.length > 0 && (
              <Box>
                <Typography variant="h6" sx={{ mb: 2 }}>
                  Action Items
                </Typography>
                <List dense>
                  {selectedMeeting.actionItems.map((item, index) => (
                    <ListItem key={index}>
                      <ListItemText primary={item} />
                    </ListItem>
                  ))}
                </List>
              </Box>
            )}

            {/* Actions */}
            <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
              {selectedMeeting.status === 'Completed' && (
                <Button
                  variant="outlined"
                  startIcon={<Download />}
                  onClick={() => {
                    // In a real app, this would generate and download a PDF
                    console.log('Downloading minutes as PDF...');
                    alert('Downloading minutes as PDF...');
                  }}
                >
                  Download Minutes as PDF
                </Button>
              )}
              <Button
                variant="outlined"
                startIcon={<Edit />}
                onClick={() => {
                  // In a real app, this would open edit mode
                  console.log('Editing meeting...');
                }}
              >
                Edit Meeting
              </Button>
              <Button
                variant="outlined"
                onClick={() => setShowMeetingDetailsModal(false)}
              >
                Close
              </Button>
            </Stack>
          </Stack>
        )}
      </Modal>
    </Box>
  );
} 