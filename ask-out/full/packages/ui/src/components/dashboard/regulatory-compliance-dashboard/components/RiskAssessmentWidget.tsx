// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import { styled } from '@mui/material/styles';
import WarningIcon from '@mui/icons-material/Warning';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';

export interface RiskFactor {
  id: string;
  name: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  score: number; // 0-100
  impact: 'low' | 'medium' | 'high';
  description: string;
  mitigation?: string;
}

export interface RiskAssessmentWidgetProps {
  overallRiskScore: number; // 0-100
  riskFactors: RiskFactor[];
  projectedPenalty?: number;
  lastUpdated: Date;
  trend?: 'up' | 'down' | 'stable';
  onRiskFactorClick?: (factor: RiskFactor) => void;
  variant?: 'compact' | 'detailed';
  sx?: any;
}

const riskLevelConfig = {
  low: {
    color: '#4caf50',
    label: 'Low Risk',
    backgroundColor: '#e8f5e8',
  },
  medium: {
    color: '#ff9800',
    label: 'Medium Risk',
    backgroundColor: '#fff3e0',
  },
  high: {
    color: '#f44336',
    label: 'High Risk',
    backgroundColor: '#ffebee',
  },
  critical: {
    color: '#d32f2f',
    label: 'Critical Risk',
    backgroundColor: '#ffcdd2',
  },
};

const impactConfig = {
  low: {
    color: '#4caf50',
    label: 'Low Impact',
  },
  medium: {
    color: '#ff9800',
    label: 'Medium Impact',
  },
  high: {
    color: '#f44336',
    label: 'High Impact',
  },
};

const StyledCard = styled(Card)(({ theme }) => ({
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  ...(theme.sizing === 'compact' && {
    '& .MuiCardContent-root': {
      padding: theme.spacing(1.5),
    },
  }),
}));

const RiskProgressBar = styled(LinearProgress, {
  shouldForwardProp: (prop) => !['riskLevel'].includes(prop as string),
})<{ riskLevel: string }>(({ theme, riskLevel }) => {
  const config = riskLevelConfig[riskLevel as keyof typeof riskLevelConfig];
  
  return {
    height: theme.sizing === 'compact' ? 6 : 8,
    borderRadius: theme.shape.borderRadius,
    backgroundColor: theme.palette.grey[200],
    '& .MuiLinearProgress-bar': {
      backgroundColor: config.color,
      borderRadius: theme.shape.borderRadius,
    },
  };
});

export default function RiskAssessmentWidget({
  overallRiskScore,
  riskFactors,
  projectedPenalty,
  lastUpdated,
  trend = 'stable',
  onRiskFactorClick,
  variant = 'detailed',
  sx,
}: RiskAssessmentWidgetProps) {
  const theme = useTheme();

  const getRiskLevel = (score: number) => {
    if (score <= 25) return 'low';
    if (score <= 50) return 'medium';
    if (score <= 75) return 'high';
    return 'critical';
  };

  const overallRiskLevel = getRiskLevel(overallRiskScore);
  const riskConfig = riskLevelConfig[overallRiskLevel];

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const getTrendIcon = () => {
    switch (trend) {
      case 'up':
        return <TrendingUpIcon sx={{ color: '#f44336' }} />;
      case 'down':
        return <TrendingDownIcon sx={{ color: '#4caf50' }} />;
      default:
        return null;
    }
  };

  const getTrendText = () => {
    switch (trend) {
      case 'up':
        return 'Risk Increasing';
      case 'down':
        return 'Risk Decreasing';
      default:
        return 'Risk Stable';
    }
  };

  const criticalFactors = riskFactors.filter(factor => factor.riskLevel === 'critical' || factor.riskLevel === 'high');
  const mediumFactors = riskFactors.filter(factor => factor.riskLevel === 'medium');

  return (
    <StyledCard sx={sx}>
      <CardContent>
        {/* Header */}
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <WarningIcon sx={{ color: riskConfig.color }} />
            <Typography
              variant="h6"
              sx={{
                fontSize: theme.sizing === 'dense' ? '1rem' : theme.sizing === 'compact' ? '0.875rem' : '1.125rem',
                fontWeight: 600,
              }}
            >
              Risk Assessment
            </Typography>
          </Stack>
          <Chip
            label={riskConfig.label}
            size="small"
            sx={{
              backgroundColor: riskConfig.color,
              color: 'white',
              fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
            }}
          />
        </Stack>

        {/* Overall Risk Score */}
        <Box sx={{ mb: 3 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
            <Typography
              variant="h4"
              sx={{
                fontSize: theme.sizing === 'dense' ? '1.5rem' : theme.sizing === 'compact' ? '1.25rem' : '2rem',
                fontWeight: 700,
                color: riskConfig.color,
              }}
            >
              {overallRiskScore}
            </Typography>
            <Stack direction="row" alignItems="center" spacing={0.5}>
              {getTrendIcon()}
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                }}
              >
                {getTrendText()}
              </Typography>
            </Stack>
          </Stack>
          
          <RiskProgressBar
            riskLevel={overallRiskLevel}
            variant="determinate"
            value={overallRiskScore}
          />
          
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{
              fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
              mt: 0.5,
              display: 'block',
            }}
          >
            Risk Score (0-100)
          </Typography>
        </Box>

        {/* Projected Penalty */}
        {projectedPenalty && (
          <Box sx={{ mb: 3, p: 2, backgroundColor: '#fff3e0', borderRadius: 1 }}>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
              <AttachMoneyIcon sx={{ color: '#ff9800' }} />
              <Typography
                variant="subtitle2"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.875rem' : '1rem',
                  fontWeight: 600,
                }}
              >
                Projected Penalty
              </Typography>
            </Stack>
            <Typography
              variant="h5"
              sx={{
                fontSize: theme.sizing === 'dense' ? '1.25rem' : theme.sizing === 'compact' ? '1.125rem' : '1.5rem',
                fontWeight: 700,
                color: '#ff9800',
              }}
            >
              {formatCurrency(projectedPenalty)}
            </Typography>
          </Box>
        )}

        {/* Risk Factors Summary */}
        {variant === 'detailed' && (
          <Box>
            <Typography
              variant="subtitle2"
              sx={{
                fontSize: theme.sizing === 'compact' ? '0.875rem' : '1rem',
                fontWeight: 600,
                mb: 1,
              }}
            >
              Risk Factors
            </Typography>
            
            <Stack spacing={1}>
              {criticalFactors.length > 0 && (
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Chip
                    label={`${criticalFactors.length} Critical`}
                    size="small"
                    sx={{
                      backgroundColor: '#f44336',
                      color: 'white',
                      fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                    }}
                  />
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{
                      fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                    }}
                  >
                    High priority items requiring immediate attention
                  </Typography>
                </Stack>
              )}
              
              {mediumFactors.length > 0 && (
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Chip
                    label={`${mediumFactors.length} Medium`}
                    size="small"
                    sx={{
                      backgroundColor: '#ff9800',
                      color: 'white',
                      fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                    }}
                  />
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{
                      fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
                    }}
                  >
                    Monitor and address within 30 days
                  </Typography>
                </Stack>
              )}
            </Stack>
          </Box>
        )}

        {/* Last Updated */}
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{
            fontSize: theme.sizing === 'compact' ? '0.625rem' : '0.75rem',
            mt: 2,
            display: 'block',
          }}
        >
          Last updated: {formatDate(lastUpdated)}
        </Typography>
      </CardContent>
    </StyledCard>
  );
} 