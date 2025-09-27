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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextareaAutosize,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Avatar,
  Chip,
  Alert,
  AlertTitle,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  ContactSupport,
  Chat,
  Email,
  Phone,
  Schedule,
  PriorityHigh,
  CheckCircle,
  Info,
  Send,
  AccessTime,
  Language,
  Business,
} from '@mui/icons-material';

interface ContactSupportProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface SupportChannel {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  availability: string;
  responseTime: string;
  priority: 'high' | 'medium' | 'low';
  color: string;
}

const supportChannels: SupportChannel[] = [
  {
    id: 'live-chat',
    title: 'Live Chat',
    description: 'Get instant help from our support team',
    icon: <Chat />,
    availability: '24/7',
    responseTime: '< 2 minutes',
    priority: 'high',
    color: 'primary.main',
  },
  {
    id: 'email',
    title: 'Email Support',
    description: 'Send us a detailed message and get a response within hours',
    icon: <Email />,
    availability: '24/7',
    responseTime: '2-4 hours',
    priority: 'medium',
    color: 'secondary.main',
  },
  {
    id: 'phone',
    title: 'Phone Support',
    description: 'Speak directly with our support specialists',
    icon: <Phone />,
    availability: 'Mon-Fri, 9AM-6PM EST',
    responseTime: 'Immediate',
    priority: 'high',
    color: 'success.main',
  },
  {
    id: 'schedule',
    title: 'Schedule a Call',
    description: 'Book a dedicated support session with our team',
    icon: <Schedule />,
    availability: 'Mon-Fri, 9AM-6PM EST',
    responseTime: 'Scheduled',
    priority: 'medium',
    color: 'warning.main',
  },
];

const supportTopics = [
  'Technical Issues',
  'Account & Billing',
  'Feature Requests',
  'API & Integration',
  'Training & Onboarding',
  'Security & Compliance',
  'Performance Issues',
  'General Questions',
];

const faqItems = [
  {
    question: 'What are your support hours?',
    answer: 'Our live chat and email support are available 24/7. Phone support is available Monday through Friday, 9 AM to 6 PM EST.',
  },
  {
    question: 'How quickly will I get a response?',
    answer: 'Live chat responses are typically under 2 minutes. Email responses are within 2-4 hours during business hours.',
  },
  {
    question: 'Do you offer priority support?',
    answer: 'Yes, Enterprise customers receive priority support with dedicated account managers and faster response times.',
  },
  {
    question: 'Can I schedule a training session?',
    answer: 'Absolutely! We offer free training sessions for all customers. Contact us to schedule a personalized session.',
  },
];

export default function ContactSupport({ variant = 'standard' }: ContactSupportProps) {
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;
  const [selectedChannel, setSelectedChannel] = React.useState<string | null>(null);
  const [showContactForm, setShowContactForm] = React.useState(false);
  const [formData, setFormData] = React.useState({
    name: '',
    email: '',
    topic: '',
    priority: 'medium',
    message: '',
  });

  const handleChannelSelect = (channelId: string) => {
    setSelectedChannel(channelId);
    if (channelId === 'live-chat') {
      // This would typically open a live chat widget
      console.log('Opening live chat...');
    } else if (channelId === 'phone') {
      // This would typically show phone number or initiate call
      console.log('Initiating phone call...');
    } else {
      setShowContactForm(true);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Submitting support request:', formData);
    setShowContactForm(false);
    setFormData({ name: '', email: '', topic: '', priority: 'medium', message: '' });
  };

  const handleFormChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        Contact Support
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 3 }}>
        Get help from our support team. Choose the best way to reach us based on your needs.
      </Typography>

      {/* Support Channels */}
      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden', mb: spacing * 3 }}>
        {supportChannels.map((channel) => (
          <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={channel.id}>
            <Card 
              sx={{ 
                height: '100%',
                cursor: 'pointer',
                transition: 'all 0.2s ease-in-out',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow: 3,
                },
              }}
              onClick={() => handleChannelSelect(channel.id)}
            >
              <CardContent sx={{ textAlign: 'center', p: spacing * 2 }}>
                <Avatar 
                  sx={{ 
                    width: 64, 
                    height: 64, 
                    mx: 'auto', 
                    mb: 2,
                    bgcolor: channel.color,
                  }}
                >
                  {channel.icon}
                </Avatar>
                <Typography variant="h6" gutterBottom>
                  {channel.title}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {channel.description}
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, alignItems: 'center' }}>
                  <Chip 
                    label={channel.availability} 
                    size="small" 
                    variant="outlined"
                    icon={<AccessTime />}
                  />
                  <Chip 
                    label={channel.responseTime} 
                    size="small"
                    color={channel.priority === 'high' ? 'success' : channel.priority === 'medium' ? 'warning' : 'default'}
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Contact Form */}
      <Card sx={{ mb: spacing * 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
            Send us a Message
          </Typography>
          <form onSubmit={handleFormSubmit}>
            <Grid container spacing={spacing}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Name"
                  value={formData.name}
                  onChange={(e) => handleFormChange('name', e.target.value)}
                  required
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleFormChange('email', e.target.value)}
                  required
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>Topic</InputLabel>
                  <Select
                    value={formData.topic}
                    label="Topic"
                    onChange={(e) => handleFormChange('topic', e.target.value)}
                    required
                  >
                    {supportTopics.map((topic) => (
                      <MenuItem key={topic} value={topic}>
                        {topic}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>Priority</InputLabel>
                  <Select
                    value={formData.priority}
                    label="Priority"
                    onChange={(e) => handleFormChange('priority', e.target.value)}
                  >
                    <MenuItem value="low">Low</MenuItem>
                    <MenuItem value="medium">Medium</MenuItem>
                    <MenuItem value="high">High</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  label="Message"
                  multiline
                  rows={4}
                  value={formData.message}
                  onChange={(e) => handleFormChange('message', e.target.value)}
                  required
                  placeholder="Please describe your issue or question in detail..."
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <Button
                  type="submit"
                  variant="contained"
                  startIcon={<Send />}
                  size="large"
                >
                  Send Message
                </Button>
              </Grid>
            </Grid>
          </form>
        </CardContent>
      </Card>

      {/* FAQ Section */}
      <Card sx={{ mb: spacing * 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
            Frequently Asked Questions
          </Typography>
          <List>
            {faqItems.map((item, index) => (
              <React.Fragment key={index}>
                <ListItem>
                  <ListItemIcon>
                    <Info color="primary" />
                  </ListItemIcon>
                  <ListItemText
                    primary={item.question}
                    secondary={item.answer}
                    primaryTypographyProps={{ variant: 'subtitle1', fontWeight: 'medium' }}
                    secondaryTypographyProps={{ variant: 'body2', sx: { mt: 1 } }}
                  />
                </ListItem>
                {index < faqItems.length - 1 && <Divider />}
              </React.Fragment>
            ))}
          </List>
        </CardContent>
      </Card>

      {/* Support Information */}
      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden' }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Alert severity="info">
            <AlertTitle>Before Contacting Support</AlertTitle>
            Check our Help Center for quick answers to common questions. You might find the solution you need right away.
            <Box sx={{ mt: 1 }}>
              <Button variant="outlined" size="small">
                Visit Help Center
              </Button>
            </Box>
          </Alert>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Alert severity="success">
            <AlertTitle>Enterprise Support</AlertTitle>
            Enterprise customers get priority support with dedicated account managers and faster response times.
            <Box sx={{ mt: 1 }}>
              <Button variant="outlined" size="small">
                Learn More
              </Button>
            </Box>
          </Alert>
        </Grid>
      </Grid>

      {/* Contact Form Dialog */}
      <Dialog 
        open={showContactForm} 
        onClose={() => setShowContactForm(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Contact Support - {supportChannels.find(c => c.id === selectedChannel)?.title}
        </DialogTitle>
        <DialogContent>
          <form onSubmit={handleFormSubmit}>
            <Grid container spacing={spacing} sx={{ mt: 1 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Name"
                  value={formData.name}
                  onChange={(e) => handleFormChange('name', e.target.value)}
                  required
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleFormChange('email', e.target.value)}
                  required
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>Topic</InputLabel>
                  <Select
                    value={formData.topic}
                    label="Topic"
                    onChange={(e) => handleFormChange('topic', e.target.value)}
                    required
                  >
                    {supportTopics.map((topic) => (
                      <MenuItem key={topic} value={topic}>
                        {topic}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>Priority</InputLabel>
                  <Select
                    value={formData.priority}
                    label="Priority"
                    onChange={(e) => handleFormChange('priority', e.target.value)}
                  >
                    <MenuItem value="low">Low</MenuItem>
                    <MenuItem value="medium">Medium</MenuItem>
                    <MenuItem value="high">High</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  label="Message"
                  multiline
                  rows={4}
                  value={formData.message}
                  onChange={(e) => handleFormChange('message', e.target.value)}
                  required
                  placeholder="Please describe your issue or question in detail..."
                />
              </Grid>
            </Grid>
          </form>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowContactForm(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleFormSubmit}>
            Send Message
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
} 