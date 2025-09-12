// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Grid from '@mui/material/Grid';
import { styled } from '@mui/material/styles';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import TodayIcon from '@mui/icons-material/Today';
import EventIcon from '@mui/icons-material/Event';

export interface ComplianceDeadline {
  id: string;
  title: string;
  dueDate: Date;
  type: 'roc' | 'tax' | 'gst' | 'meeting' | 'other';
  urgency: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'completed' | 'overdue';
  description?: string;
}

export interface ComplianceCalendarProps {
  deadlines: ComplianceDeadline[];
  onDeadlineClick?: (deadline: ComplianceDeadline) => void;
  onDateClick?: (date: Date) => void;
  variant?: 'full' | 'widget';
  sx?: any;
}

const urgencyColors = {
  low: '#4caf50',
  medium: '#ff9800',
  high: '#f44336',
  critical: '#d32f2f',
};

const typeColors = {
  roc: '#1976d2',
  tax: '#388e3c',
  gst: '#7b1fa2',
  meeting: '#ff6f00',
  other: '#757575',
};

const CalendarDay = styled(Box, {
  shouldForwardProp: (prop) => !['isToday', 'hasDeadlines', 'isCurrentMonth'].includes(prop as string),
})<{ isToday: boolean; hasDeadlines: boolean; isCurrentMonth: boolean }>(({ theme, isToday, hasDeadlines, isCurrentMonth }) => ({
  aspectRatio: '1',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'flex-start',
  padding: theme.spacing(0.5),
  border: '1px solid',
  borderColor: theme.palette.divider,
  cursor: 'pointer',
  position: 'relative',
  minHeight: theme.sizing === 'compact' ? 60 : theme.sizing === 'dense' ? 80 : 100,
  
  ...(isToday && {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    fontWeight: 'bold',
  }),
  
  ...(hasDeadlines && {
    backgroundColor: theme.palette.action.hover,
  }),
  
  ...(!isCurrentMonth && {
    color: theme.palette.text.disabled,
    backgroundColor: theme.palette.action.disabledBackground,
  }),
  
  '&:hover': {
    backgroundColor: theme.palette.action.hover,
  },
  
  ...(theme.sizing === 'compact' && {
    fontSize: '0.75rem',
    padding: theme.spacing(0.25),
  }),
}));

const DeadlineDot = styled(Box)<{ urgency: 'low' | 'medium' | 'high' | 'critical' }>(({ theme, urgency }) => ({
  width: 6,
  height: 6,
  borderRadius: '50%',
  backgroundColor: urgencyColors[urgency],
  margin: '1px',
  ...(theme.sizing === 'compact' && {
    width: 4,
    height: 4,
  }),
}));

export default function ComplianceCalendar({
  deadlines,
  onDeadlineClick,
  onDateClick,
  variant = 'widget',
  sx,
}: ComplianceCalendarProps) {
  const theme = useTheme();
  const [currentDate, setCurrentDate] = React.useState(new Date());
  const [selectedDate, setSelectedDate] = React.useState<Date | null>(null);

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    return { daysInMonth, startingDayOfWeek };
  };

  const getDeadlinesForDate = (date: Date) => {
    return deadlines.filter(deadline => {
      const deadlineDate = new Date(deadline.dueDate);
      return deadlineDate.getDate() === date.getDate() &&
             deadlineDate.getMonth() === date.getMonth() &&
             deadlineDate.getFullYear() === date.getFullYear();
    });
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(newDate.getMonth() - 1);
      } else {
        newDate.setMonth(newDate.getMonth() + 1);
      }
      return newDate;
    });
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    onDateClick?.(date);
  };

  const { daysInMonth, startingDayOfWeek } = getDaysInMonth(currentDate);
  const today = new Date();
  const isCurrentMonth = currentDate.getMonth() === today.getMonth() && 
                        currentDate.getFullYear() === today.getFullYear();

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const renderCalendarDays = () => {
    const days = [];
    const prevMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 0);
    const prevMonthDays = prevMonth.getDate();
    
    // Previous month days
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const day = prevMonthDays - i;
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, day);
      const dayDeadlines = getDeadlinesForDate(date);
      
      days.push(
        <CalendarDay
          key={`prev-${day}`}
          isToday={false}
          hasDeadlines={dayDeadlines.length > 0}
          isCurrentMonth={false}
          onClick={() => handleDateClick(date)}
        >
          <Typography variant="caption">{day}</Typography>
          <Stack direction="row" flexWrap="wrap" justifyContent="center">
            {dayDeadlines.slice(0, 3).map((deadline, index) => (
              <DeadlineDot key={index} urgency={deadline.urgency} />
            ))}
            {dayDeadlines.length > 3 && (
              <Typography variant="caption" sx={{ fontSize: '0.6rem' }}>
                +{dayDeadlines.length - 3}
              </Typography>
            )}
          </Stack>
        </CalendarDay>
      );
    }
    
    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
      const dayDeadlines = getDeadlinesForDate(date);
      const isToday = date.getDate() === today.getDate() &&
                     date.getMonth() === today.getMonth() &&
                     date.getFullYear() === today.getFullYear();
      
      days.push(
        <CalendarDay
          key={day}
          isToday={isToday}
          hasDeadlines={dayDeadlines.length > 0}
          isCurrentMonth={true}
          onClick={() => handleDateClick(date)}
        >
          <Typography variant="caption">{day}</Typography>
          <Stack direction="row" flexWrap="wrap" justifyContent="center">
            {dayDeadlines.slice(0, 3).map((deadline, index) => (
              <DeadlineDot key={index} urgency={deadline.urgency} />
            ))}
            {dayDeadlines.length > 3 && (
              <Typography variant="caption" sx={{ fontSize: '0.6rem' }}>
                +{dayDeadlines.length - 3}
              </Typography>
            )}
          </Stack>
        </CalendarDay>
      );
    }
    
    // Next month days
    const remainingDays = 42 - days.length; // 6 rows * 7 days
    for (let day = 1; day <= remainingDays; day++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, day);
      const dayDeadlines = getDeadlinesForDate(date);
      
      days.push(
        <CalendarDay
          key={`next-${day}`}
          isToday={false}
          hasDeadlines={dayDeadlines.length > 0}
          isCurrentMonth={false}
          onClick={() => handleDateClick(date)}
        >
          <Typography variant="caption">{day}</Typography>
          <Stack direction="row" flexWrap="wrap" justifyContent="center">
            {dayDeadlines.slice(0, 3).map((deadline, index) => (
              <DeadlineDot key={index} urgency={deadline.urgency} />
            ))}
            {dayDeadlines.length > 3 && (
              <Typography variant="caption" sx={{ fontSize: '0.6rem' }}>
                +{dayDeadlines.length - 3}
              </Typography>
            )}
          </Stack>
        </CalendarDay>
      );
    }
    
    return days;
  };

  const selectedDateDeadlines = selectedDate ? getDeadlinesForDate(selectedDate) : [];

  return (
    <Paper sx={{ p: 2, ...sx }}>
      {/* Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography
          variant="h6"
          sx={{
            fontSize: theme.sizing === 'dense' ? '1rem' : theme.sizing === 'compact' ? '0.875rem' : '1.125rem',
            fontWeight: 600,
          }}
        >
          {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
        </Typography>
        <Stack direction="row" spacing={1}>
          <IconButton size="small" onClick={() => navigateMonth('prev')}>
            <ChevronLeftIcon />
          </IconButton>
          <IconButton size="small" onClick={goToToday}>
            <TodayIcon />
          </IconButton>
          <IconButton size="small" onClick={() => navigateMonth('next')}>
            <ChevronRightIcon />
          </IconButton>
        </Stack>
      </Stack>

      {/* Week Days Header */}
      <Grid container sx={{ mb: 1 }}>
        {weekDays.map(day => (
          <Grid item xs key={day}>
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                textAlign: 'center',
                fontWeight: 600,
                fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
              }}
            >
              {day}
            </Typography>
          </Grid>
        ))}
      </Grid>

      {/* Calendar Grid */}
      <Grid container>
        {renderCalendarDays().map((day, index) => (
          <Grid item xs key={index}>
            {day}
          </Grid>
        ))}
      </Grid>

      {/* Legend */}
      <Stack direction="row" spacing={2} sx={{ mt: 2, flexWrap: 'wrap', gap: 1 }}>
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <DeadlineDot urgency="low" />
          <Typography variant="caption">Low</Typography>
        </Stack>
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <DeadlineDot urgency="medium" />
          <Typography variant="caption">Medium</Typography>
        </Stack>
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <DeadlineDot urgency="high" />
          <Typography variant="caption">High</Typography>
        </Stack>
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <DeadlineDot urgency="critical" />
          <Typography variant="caption">Critical</Typography>
        </Stack>
      </Stack>

      {/* Selected Date Deadlines */}
      {selectedDate && selectedDateDeadlines.length > 0 && (
        <Box sx={{ mt: 2, p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Deadlines for {selectedDate.toLocaleDateString()}
          </Typography>
          <Stack spacing={1}>
            {selectedDateDeadlines.map(deadline => (
              <Chip
                key={deadline.id}
                label={deadline.title}
                size="small"
                onClick={() => onDeadlineClick?.(deadline)}
                sx={{
                  backgroundColor: urgencyColors[deadline.urgency],
                  color: 'white',
                  '&:hover': {
                    backgroundColor: urgencyColors[deadline.urgency],
                    opacity: 0.8,
                  },
                }}
              />
            ))}
          </Stack>
        </Box>
      )}
    </Paper>
  );
} 