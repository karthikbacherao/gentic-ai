// @ts-nocheck
"use client";

import * as React from 'react';
import {
  Box,
  Typography,
  AppBar,
  Toolbar,
  Tabs,
  Tab,
  Paper,
  Stack,
  MenuItem,
  Select,
  TextField,
  Button,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Divider,
} from '@mui/material';

interface CustomerServiceDemoDashboardProps {
  config: any;
  initialTabId?: string;
}

function formatCurrency(value: number, currency: string) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency || 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function CustomerServiceDemoDashboard({ config, initialTabId }: CustomerServiceDemoDashboardProps) {
  const tabs = config.navigation?.tabs || [];
  const getInitialTab = React.useCallback(
    () => (tabs.some((t: any) => t.id === initialTabId) ? initialTabId : tabs[0]?.id || 'overview'),
    [tabs, initialTabId],
  );

  const [activeTab, setActiveTab] = React.useState<string>(getInitialTab);
  const [selectedUserId, setSelectedUserId] = React.useState<string>(
    config.users?.[0]?.id || 'karthik'
  );
  const [question, setQuestion] = React.useState('');
  const [agentAnswer, setAgentAnswer] = React.useState<string | null>(null);

  React.useEffect(() => {
    const next = getInitialTab();
    setActiveTab(next);
  }, [getInitialTab]);

  const selectedUser = React.useMemo(
    () => config.users?.find((u: any) => u.id === selectedUserId) || config.users?.[0],
    [config.users, selectedUserId]
  );

  const handleNavigateTabIntent = (tabId: string) => {
    if (tabs.some((t: any) => t.id === tabId)) {
      setActiveTab(tabId);
    }
  };

  const handleAskQuestion = () => {
    const q = question.toLowerCase();
    let nextTab = 'overview';
    let answer = '';

    if (q.includes('portfolio') || q.includes('allocation') || q.includes('holdings')) {
      nextTab = 'portfolio';
      answer = `${selectedUser.name}'s portfolio is currently valued at ${formatCurrency(
        selectedUser.portfolioSummary.totalValue,
        selectedUser.portfolioSummary.currency
      )} with a ${selectedUser.riskProfile.toLowerCase()} risk profile. The largest allocation is to ${
        selectedUser.portfolioSummary.allocationByAssetClass[0].label
      }.`;
    } else if (q.includes('performance') || q.includes('return') || q.includes('returns')) {
      nextTab = 'performance';
      answer = `Over the last 12 months, ${selectedUser.name}'s portfolio has returned approximately ${
        selectedUser.portfolioSummary.oneYearChangePct
      }%, compared to a benchmark of around ${
        selectedUser.performanceSeries.benchmarkValues[
          selectedUser.performanceSeries.benchmarkValues.length - 1
        ] - 100
      }%. Recently, the one-month change is about ${
        selectedUser.portfolioSummary.oneMonthChangePct
      }%.`;
    } else if (q.includes('risk') || q.includes('volatile') || q.includes('volatility')) {
      nextTab = 'risk';
      answer = `${selectedUser.name}'s portfolio volatility is around ${
        selectedUser.riskMetrics.volatilityPct
      }%, with a max drawdown of approximately ${
        selectedUser.riskMetrics.maxDrawdownPct
      }%. I would classify this as a ${selectedUser.riskProfile.toLowerCase()} risk profile.`;
    } else if (q.includes('transaction') || q.includes('order') || q.includes('recent')) {
      nextTab = 'transactions';
      const latest = selectedUser.transactions[0];
      answer = `The latest transaction for ${selectedUser.name} was a ${latest.type.toLowerCase()} in ${
        latest.instrument
      } on ${latest.date} for about ${formatCurrency(
        latest.amount,
        selectedUser.portfolioSummary.currency
      )}, which is marked as ${latest.status.toLowerCase()}.`;
    } else if (q.includes('ticket') || q.includes('support') || q.includes('case')) {
      nextTab = 'tickets';
      const latestOpen =
        selectedUser.tickets.find((t: any) => t.status === 'Open' || t.status === 'In Progress') ||
        selectedUser.tickets[0];
      answer = `The most recent active ticket for ${selectedUser.name} is ${
        latestOpen.id
      } about "${latestOpen.subject}", which is currently marked as ${
        latestOpen.status
      }. It was last updated on ${latestOpen.lastUpdated}.`;
    } else {
      nextTab = 'overview';
      answer =
        "I've pulled up your overview so you can see a snapshot of your portfolio, performance, and recent activity while we talk through your question.";
    }

    handleNavigateTabIntent(nextTab);
    setAgentAnswer(answer);
  };

  const renderOverview = () => {
    const summary = selectedUser.portfolioSummary;
    return (
      <Stack spacing={2}>
        <Typography variant="h6">Customer snapshot</Typography>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <Paper sx={{ p: 2, flex: 1 }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Portfolio value
            </Typography>
            <Typography variant="h5">{formatCurrency(summary.totalValue, summary.currency)}</Typography>
            <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
              <Chip
                label={`1M: ${summary.oneMonthChangePct}%`}
                color={summary.oneMonthChangePct >= 0 ? 'success' : 'error'}
                size="small"
              />
              <Chip
                label={`1Y: ${summary.oneYearChangePct}%`}
                color={summary.oneYearChangePct >= 0 ? 'success' : 'error'}
                size="small"
              />
            </Stack>
          </Paper>
          <Paper sx={{ p: 2, flex: 1 }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Allocation by asset class
            </Typography>
            <Stack spacing={0.5}>
              {summary.allocationByAssetClass.map((row: any) => (
                <Stack
                  key={row.label}
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                >
                  <Typography variant="body2">{row.label}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {row.value}%
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Paper>
        </Stack>
      </Stack>
    );
  };

  const renderTransactions = () => (
    <Paper sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom>
        Recent transactions
      </Typography>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Date</TableCell>
            <TableCell>Type</TableCell>
            <TableCell>Instrument</TableCell>
            <TableCell align="right">Amount</TableCell>
            <TableCell>Status</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {selectedUser.transactions.map((tx: any) => (
            <TableRow key={`${tx.date}-${tx.instrument}`}>
              <TableCell>{tx.date}</TableCell>
              <TableCell>{tx.type}</TableCell>
              <TableCell>{tx.instrument}</TableCell>
              <TableCell align="right">
                {formatCurrency(tx.amount, selectedUser.portfolioSummary.currency)}
              </TableCell>
              <TableCell>{tx.status}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  );

  const renderTickets = () => (
    <Paper sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom>
        Support tickets
      </Typography>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>ID</TableCell>
            <TableCell>Subject</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Last updated</TableCell>
            <TableCell>Priority</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {selectedUser.tickets.map((t: any) => (
            <TableRow key={t.id}>
              <TableCell>{t.id}</TableCell>
              <TableCell>{t.subject}</TableCell>
              <TableCell>{t.status}</TableCell>
              <TableCell>{t.lastUpdated}</TableCell>
              <TableCell>{t.priority}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  );

  const renderRisk = () => (
    <Paper sx={{ p: 2, maxWidth: 480 }}>
      <Typography variant="h6" gutterBottom>
        Risk metrics
      </Typography>
      <Stack spacing={1}>
        <Stack direction="row" justifyContent="space-between">
          <Typography variant="body2">Risk profile</Typography>
          <Chip label={selectedUser.riskProfile} size="small" />
        </Stack>
        <Stack direction="row" justifyContent="space-between">
          <Typography variant="body2">Volatility</Typography>
          <Typography variant="body2" color="text.secondary">
            {selectedUser.riskMetrics.volatilityPct}%
          </Typography>
        </Stack>
        <Stack direction="row" justifyContent="space-between">
          <Typography variant="body2">Max drawdown</Typography>
          <Typography variant="body2" color="text.secondary">
            {selectedUser.riskMetrics.maxDrawdownPct}%
          </Typography>
        </Stack>
        <Stack direction="row" justifyContent="space-between">
          <Typography variant="body2">Value at Risk (1-day)</Typography>
          <Typography variant="body2" color="text.secondary">
            {selectedUser.riskMetrics.valueAtRiskPct}%
          </Typography>
        </Stack>
      </Stack>
    </Paper>
  );

  const renderPerformance = () => (
    <Paper sx={{ p: 2 }}>
      <Typography variant="h6" gutterBottom>
        Performance vs benchmark
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        In this demo, we use a simple indexed series to show how the portfolio has moved relative
        to a notional benchmark. In a real deployment this would be driven by the customer context
        API.
      </Typography>
      <Stack spacing={0.5}>
        {selectedUser.performanceSeries.labels.map((label: string, idx: number) => (
          <Stack key={label} direction="row" justifyContent="space-between">
            <Typography variant="body2">{label}</Typography>
            <Typography variant="body2" color="text.secondary">
              Portfolio: {selectedUser.performanceSeries.values[idx]} · Benchmark:{' '}
              {selectedUser.performanceSeries.benchmarkValues[idx]}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </Paper>
  );

  const renderPortfolio = () => renderOverview();

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'portfolio':
        return renderPortfolio();
      case 'performance':
        return renderPerformance();
      case 'risk':
        return renderRisk();
      case 'transactions':
        return renderTransactions();
      case 'tickets':
        return renderTickets();
      case 'overview':
      default:
        return renderOverview();
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar position="static" color="default" elevation={0}>
        <Toolbar
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Box>
            <Typography variant="h6">{config.customerName}</Typography>
            <Typography variant="body2" color="text.secondary">
              {config.header?.subtitle}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Demo customer
            </Typography>
            <Select
              size="small"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
            >
              {config.users?.map((u: any) => (
                <MenuItem key={u.id} value={u.id}>
                  {u.name}
                </MenuItem>
              ))}
            </Select>
          </Box>
        </Toolbar>
        <Tabs
          value={activeTab}
          onChange={(_, v) => setActiveTab(v)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ px: 2, borderTop: 1, borderColor: 'divider' }}
        >
          {tabs.map((tab: any) => (
            <Tab key={tab.id} label={tab.label} value={tab.id} />
          ))}
        </Tabs>
      </AppBar>

      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          p: 3,
          bgcolor: 'background.default',
        }}
      >
        <Paper sx={{ p: 2, mb: 2 }}>
          <Typography variant="subtitle1" gutterBottom>
            {config.copy?.questionPanel?.title}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {config.copy?.questionPanel?.helperText}
          </Typography>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems="flex-start">
            <TextField
              fullWidth
              size="small"
              label="Ask a question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={
                config.copy?.questionPanel?.examples?.[0] ||
                'e.g. What is my current portfolio allocation?'
              }
            />
            <Button
              variant="contained"
              onClick={handleAskQuestion}
              disabled={!question.trim()}
              sx={{ alignSelf: { xs: 'stretch', md: 'center' }, minWidth: 160 }}
            >
              Ask agent (simulated)
            </Button>
          </Stack>
          {config.copy?.questionPanel?.examples?.length ? (
            <Box sx={{ mt: 1 }}>
              <Typography variant="caption" color="text.secondary">
                Examples:{' '}
                {config.copy.questionPanel.examples.map((ex: string, idx: number) => (
                  <React.Fragment key={ex}>
                    {idx > 0 && ' · '}
                    {ex}
                  </React.Fragment>
                ))}
              </Typography>
            </Box>
          ) : null}
          {agentAnswer && (
            <>
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle2" gutterBottom>
                Agent answer (simulated)
              </Typography>
              <Typography variant="body2">{agentAnswer}</Typography>
            </>
          )}
        </Paper>

        {renderActiveTab()}
      </Box>
    </Box>
  );
}

