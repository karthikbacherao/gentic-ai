// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import {
  DashboardCard,
  StatusBadge,
  ProgressBar,
  DeadlineListItem,
  ActivityLogItem,
  NotificationItem,
  ComplianceCalendar,
  RiskAssessmentWidget,
} from '../components';
import { ComplianceDeadline } from '../components/ComplianceCalendar';
import { ActivityLogItemProps } from '../components/ActivityLogItem';
import { NotificationItemProps } from '../components/NotificationItem';
import {
  TrendingUp,
  Schedule,
  Warning,
  AttachMoney,
  Add,
  Upload,
  Event,
  Notifications,
} from '@mui/icons-material';

// Mock data interfaces
interface Deadline {
  id: string;
  title: string;
  dueDate: string;
  urgency: 'high' | 'medium' | 'low';
  category: 'roc' | 'tax' | 'gst' | 'meeting' | 'other';
  status: 'pending' | 'completed' | 'overdue';
  description?: string;
}

interface Activity {
  id: string;
  description: string;
  timestamp: string;
  user: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'upload' | 'update';
  actor: 'user' | 'ai' | 'system';
}

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success' | 'deadline';
  priority: 'low' | 'medium' | 'high' | 'critical';
  timestamp: Date;
  read: boolean;
  actionable?: boolean;
  actionLabel?: string;
}

// Mock data
const mockDeadlines: Deadline[] = [
  {
    id: '1',
    title: 'Form AOC-4 Filing',
    dueDate: '2024-03-31',
    urgency: 'high',
    category: 'roc',
    status: 'pending',
    description: 'Annual Return filing for the financial year 2023-24',
  },
  {
    id: '2',
    title: 'GST Return GSTR-3B',
    dueDate: '2024-04-20',
    urgency: 'medium',
    category: 'gst',
    status: 'pending',
    description: 'Monthly GST return for March 2024',
  },
  {
    id: '3',
    title: 'Board Meeting',
    dueDate: '2024-04-15',
    urgency: 'medium',
    category: 'meeting',
    status: 'pending',
    description: 'Quarterly board meeting to review financial statements',
  },
  {
    id: '4',
    title: 'TDS Payment',
    dueDate: '2024-04-07',
    urgency: 'high',
    category: 'tax',
    status: 'pending',
    description: 'TDS payment for March 2024 quarter',
  },
  {
    id: '5',
    title: 'DIR-3 KYC Update',
    dueDate: '2024-05-15',
    urgency: 'low',
    category: 'roc',
    status: 'pending',
    description: 'Director KYC update for financial year 2024-25',
  },
  {
    id: '6',
    title: 'Form MGT-7 Filing',
    dueDate: '2024-03-25',
    urgency: 'high',
    category: 'roc',
    status: 'overdue',
    description: 'Annual Return filing - Overdue',
  },
  {
    id: '7',
    title: 'GST Registration Renewal',
    dueDate: '2024-06-30',
    urgency: 'low',
    category: 'gst',
    status: 'pending',
    description: 'GST registration renewal application',
  },
];

const mockActivities: Activity[] = [
  {
    id: '1',
    description: 'User Admin filed Form ADT-1',
    timestamp: '2 hours ago',
    user: 'Admin',
    type: 'success',
    actor: 'user',
  },
  {
    id: '2',
    description: 'AI Assistant updated compliance calendar',
    timestamp: '4 hours ago',
    user: 'AI Assistant',
    type: 'update',
    actor: 'ai',
  },
  {
    id: '3',
    description: 'Document uploaded: Board Resolution',
    timestamp: '1 day ago',
    user: 'Legal Team',
    type: 'upload',
    actor: 'user',
  },
  {
    id: '4',
    description: 'System generated reminder for AOC-4 filing',
    timestamp: '2 days ago',
    user: 'System',
    type: 'info',
    actor: 'system',
  },
  {
    id: '5',
    description: 'GST return GSTR-1 filed successfully',
    timestamp: '3 days ago',
    user: 'Finance Team',
    type: 'success',
    actor: 'user',
  },
  {
    id: '6',
    description: 'Warning: MGT-7 filing overdue',
    timestamp: '5 days ago',
    user: 'System',
    type: 'warning',
    actor: 'system',
  },
];

const mockNotifications: Notification[] = [
  {
    id: '1',
    title: 'Deadline Approaching',
    message: 'Form AOC-4 filing is due in 5 days',
    type: 'deadline',
    priority: 'high',
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
    read: false,
    actionable: true,
    actionLabel: 'View Details',
  },
  {
    id: '2',
    title: 'Document Upload Required',
    message: 'Please upload board resolution for AGM',
    type: 'warning',
    priority: 'medium',
    timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
    read: false,
    actionable: true,
    actionLabel: 'Upload',
  },
  {
    id: '3',
    title: 'Compliance Update',
    message: 'New GST notification issued by CBIC',
    type: 'info',
    priority: 'low',
    timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
    read: true,
  },
  {
    id: '4',
    title: 'Task Completed',
    message: 'Form ADT-1 filed successfully',
    type: 'success',
    priority: 'low',
    timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
    read: true,
  },
];

// Convert mock data to component interfaces
const convertDeadlinesToComplianceDeadlines = (deadlines: Deadline[]): ComplianceDeadline[] => {
  return deadlines.map(deadline => ({
    id: deadline.id,
    title: deadline.title,
    dueDate: new Date(deadline.dueDate),
    type: deadline.category,
    urgency: deadline.urgency === 'high' ? 'high' : deadline.urgency === 'medium' ? 'medium' : 'low',
    status: deadline.status,
    description: deadline.description,
  }));
};

const convertActivitiesToActivityLogItems = (activities: Activity[]): ActivityLogItemProps[] => {
  return activities.map(activity => ({
    id: activity.id,
    action: activity.description,
    description: `Action performed by ${activity.user}`,
    actor: activity.actor,
    actorName: activity.user,
    timestamp: new Date(), // In real app, parse the timestamp
    type: activity.type,
  }));
};

const convertNotificationsToNotificationItems = (notifications: Notification[]): NotificationItemProps[] => {
  return notifications.map(notification => ({
    id: notification.id,
    title: notification.title,
    message: notification.message,
    type: notification.type,
    priority: notification.priority,
    timestamp: notification.timestamp,
    read: notification.read,
    actionable: notification.actionable,
    actionLabel: notification.actionLabel,
  }));
};

export default function HomePage() {
  const theme = useTheme();
  const [notifications, setNotifications] = React.useState(mockNotifications);

  // Convert mock data
  const complianceDeadlines = convertDeadlinesToComplianceDeadlines(mockDeadlines);
  const activityLogItems = convertActivitiesToActivityLogItems(mockActivities);
  const notificationItems = convertNotificationsToNotificationItems(notifications);

  // Calculate summary statistics
  const allCompliant = 85; // Mock percentage
  const upcomingDeadlines = mockDeadlines.filter(d => d.status === 'pending').length;
  const overdueTasks = mockDeadlines.filter(d => d.status === 'overdue').length;
  const potentialRisks = 50000; // Mock penalty amount in INR

  const handleDeadlineClick = (deadline: ComplianceDeadline) => {
    console.log('Navigate to deadline details:', deadline);
  };

  const handleActivityClick = (activity: ActivityLogItemProps) => {
    console.log('View activity details:', activity);
  };

  const handleNotificationAction = (notificationId: string) => {
    console.log('Handle notification action:', notificationId);
  };

  const handleNotificationDismiss = (notificationId: string) => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
  };

  const handleNotificationMarkAsRead = (notificationId: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
    );
  };

  const handleQuickAction = (action: string) => {
    console.log('Quick action:', action);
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
        Compliance - Dashboard
      </Typography>

      {/* Compliance Status Summary */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="All Compliant"
            subtitle="Overall compliance score"
            headerAction={
              <StatusBadge status="compliant" label={`${allCompliant}%`} size="small" />
            }
          >
            <Stack spacing={2}>
              <ProgressBar
                value={allCompliant}
                label="Compliance Score"
                showPercentage
                color="success"
              />
              <Typography variant="body2" color="text.secondary">
                17 of 20 requirements completed
              </Typography>
            </Stack>
          </DashboardCard>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="Upcoming Deadlines"
            subtitle="Tasks due soon"
            headerAction={
              <StatusBadge status="warning" label={upcomingDeadlines.toString()} size="small" />
            }
          >
            <Stack spacing={2}>
              <Typography variant="h4" component="div" color="warning.main">
                {upcomingDeadlines}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Deadlines in next 30 days
              </Typography>
              <Button variant="outlined" size="small">
                View All
              </Button>
            </Stack>
          </DashboardCard>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="Overdue Tasks"
            subtitle="Requires immediate attention"
            headerAction={
              <StatusBadge status="overdue" label={overdueTasks.toString()} size="small" />
            }
          >
            <Stack spacing={2}>
              <Typography variant="h4" component="div" color="error.main">
                {overdueTasks}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Tasks past due date
              </Typography>
              <Button variant="outlined" size="small" color="error">
                Take Action
              </Button>
            </Stack>
          </DashboardCard>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <DashboardCard
            title="Potential Risks"
            subtitle="Projected penalties"
            headerAction={
              <StatusBadge status="warning" label="High" size="small" />
            }
          >
            <Stack spacing={2}>
              <Typography variant="h4" component="div" color="warning.main">
                ₹{potentialRisks.toLocaleString()}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Based on current compliance status
              </Typography>
              <Button variant="outlined" size="small">
                Risk Assessment
              </Button>
            </Stack>
          </DashboardCard>
        </Grid>
      </Grid>

      {/* Main Content Grid */}
      <Grid container spacing={3}>
        {/* Upcoming Deadlines */}
        <Grid item xs={12} lg={6}>
          <DashboardCard
            title="Upcoming Deadlines"
            subtitle="Tasks requiring attention"
            headerAction={
              <Button variant="outlined" size="small">
                View Calendar
              </Button>
            }
          >
            <Stack spacing={1}>
              {complianceDeadlines.slice(0, 5).map((deadline) => (
                <DeadlineListItem
                  key={deadline.id}
                  deadline={deadline}
                  onDeadlineClick={handleDeadlineClick}
                  variant="compact"
                />
              ))}
              {complianceDeadlines.length > 5 && (
                <Button
                  variant="text"
                  size="small"
                  sx={{ alignSelf: 'center', mt: 1 }}
                >
                  View {complianceDeadlines.length - 5} more deadlines
                </Button>
              )}
            </Stack>
          </DashboardCard>
        </Grid>

        {/* Recent Activity */}
        <Grid item xs={12} lg={6}>
          <DashboardCard
            title="Recent Activity"
            subtitle="Latest compliance activities"
            headerAction={
              <Button variant="outlined" size="small">
                View All
              </Button>
            }
          >
            <Box sx={{ maxHeight: 400, overflowY: 'auto' }}>
              <Stack spacing={1}>
                {activityLogItems.slice(0, 6).map((activity) => (
                  <ActivityLogItem
                    key={activity.id}
                    {...activity}
                    variant="compact"
                  />
                ))}
              </Stack>
            </Box>
          </DashboardCard>
        </Grid>

        {/* Quick Actions */}
        <Grid item xs={12} md={6}>
          <DashboardCard
            title="Quick Actions"
            subtitle="Common compliance tasks"
          >
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Button
                  variant="contained"
                  fullWidth
                  startIcon={<Schedule />}
                  onClick={() => handleQuickAction('Schedule Board Meeting')}
                  sx={{ mb: 1 }}
                >
                  Schedule Board Meeting
                </Button>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Button
                  variant="contained"
                  fullWidth
                  startIcon={<Upload />}
                  onClick={() => handleQuickAction('Upload Document')}
                  sx={{ mb: 1 }}
                >
                  Upload Document
                </Button>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Button
                  variant="contained"
                  fullWidth
                  startIcon={<Event />}
                  onClick={() => handleQuickAction('Log Event')}
                  sx={{ mb: 1 }}
                >
                  Log Event
                </Button>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Button
                  variant="contained"
                  fullWidth
                  startIcon={<Add />}
                  onClick={() => handleQuickAction('Add Deadline')}
                  sx={{ mb: 1 }}
                >
                  Add Deadline
                </Button>
              </Grid>
            </Grid>
          </DashboardCard>
        </Grid>

        {/* Alerts & Notifications */}
        <Grid item xs={12} md={6}>
          <DashboardCard
            title="Alerts & Notifications"
            subtitle="Important updates and reminders"
            headerAction={
              <IconButton size="small">
                <Notifications />
              </IconButton>
            }
          >
            <Stack spacing={1}>
              {notificationItems.slice(0, 4).map((notification) => (
                <NotificationItem
                  key={notification.id}
                  {...notification}
                  onAction={handleNotificationAction}
                  onDismiss={handleNotificationDismiss}
                  onMarkAsRead={handleNotificationMarkAsRead}
                  variant="compact"
                />
              ))}
              {notificationItems.length > 4 && (
                <Button
                  variant="text"
                  size="small"
                  sx={{ alignSelf: 'center', mt: 1 }}
                >
                  View {notificationItems.length - 4} more notifications
                </Button>
              )}
            </Stack>
          </DashboardCard>
        </Grid>

        {/* Compliance Calendar Widget */}
        <Grid item xs={12} lg={8}>
          <DashboardCard
            title="Compliance Calendar"
            subtitle="Monthly view of deadlines and events"
          >
            <ComplianceCalendar
              deadlines={complianceDeadlines}
              onDeadlineClick={handleDeadlineClick}
              variant="widget"
            />
          </DashboardCard>
        </Grid>

        {/* Risk Assessment Widget */}
        <Grid item xs={12} lg={4}>
          <RiskAssessmentWidget
            overallRiskScore={65}
            riskFactors={[
              {
                id: '1',
                name: 'Overdue Filings',
                riskLevel: 'high',
                score: 75,
                impact: 'high',
                description: 'Multiple overdue ROC filings',
              },
              {
                id: '2',
                name: 'Document Compliance',
                riskLevel: 'medium',
                score: 45,
                impact: 'medium',
                description: 'Missing board resolutions',
              },
            ]}
            projectedPenalty={50000}
            lastUpdated={new Date()}
            trend="up"
            variant="compact"
          />
        </Grid>
      </Grid>
    </Box>
  );
} 