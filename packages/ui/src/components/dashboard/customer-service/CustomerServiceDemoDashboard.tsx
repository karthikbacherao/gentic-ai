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
import { useRouter } from 'next/navigation';

interface CustomerServiceDemoDashboardProps {
  config: any;
  activeTabId?: string;
  /** Base path for this demo instance, e.g. `/wealth-management/happyinvestor-in` */
  basePath?: string;
}

function formatCurrency(value: number, currency: string) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency || 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

const DEFAULT_WEALTH_DEMO_BASE = '/wealth-management/happyinvestor-in';
const SURFACE_BG = '#f6f9ff';
const PAGE_BG = '#eef4ff';

/** Maps voice/tool tab ids to portfolio page ?tab= value (consolidated sections). */
function normalizePortfolioTabParam(tabId: string): string {
  const t = (tabId || '').toLowerCase();
  if (t === 'support') return 'tickets';
  if (t === 'transaction') return 'transactions';
  if (t === 'ticket') return 'tickets';
  if (['portfolio', 'performance', 'risk', 'transactions', 'tickets'].includes(t)) return t;
  return 'portfolio';
}

export function CustomerServiceDemoDashboard({
  config,
  activeTabId,
  basePath = DEFAULT_WEALTH_DEMO_BASE,
}: CustomerServiceDemoDashboardProps) {
  const tabs = config.navigation?.tabs || [];
  const resolvedSectionId = React.useMemo(() => {
    const raw = (activeTabId || 'overview').toLowerCase();
    if (raw === 'overview') return 'overview';
    return normalizePortfolioTabParam(raw);
  }, [activeTabId]);

  /** Top nav: onboarding vs portfolio; legacy section ids map to portfolio + scroll. */
  const navTabValue = resolvedSectionId === 'overview' ? 'overview' : 'portfolio';

  const [selectedUserId, setSelectedUserId] = React.useState<string>(
    config.users?.[0]?.id || 'karthik'
  );
  const [question, setQuestion] = React.useState('');
  const [agentAnswer, setAgentAnswer] = React.useState<string | null>(null);
  const router = useRouter();
  const onboarding = config.onboardingAgentOverview || {};
  const portfolioOverview = config.portfolioOverview || {};
  const sectionCardSx = {
    p: 2.5,
    backgroundColor: '#ffffff',
    border: '1px solid rgba(25, 118, 210, 0.16)',
    boxShadow: '0 8px 24px rgba(25, 118, 210, 0.08)',
    borderRadius: 2,
  };

  const pushPortfolioWithTab = (tabId: string) => {
    const param = normalizePortfolioTabParam(tabId);
    router.push(`${basePath}/portfolio?tab=${encodeURIComponent(param)}`);
  };

  const selectedUser = React.useMemo(
    () => config.users?.find((u: any) => u.id === selectedUserId) || config.users?.[0],
    [config.users, selectedUserId]
  );

  const handleNavigateTabIntent = (tabId: string) => {
    const t = (tabId || '').toLowerCase();
    if (t === 'overview') {
      router.push(`${basePath}/onboarding`);
      return;
    }
    pushPortfolioWithTab(t);
  };

  React.useEffect(() => {
    if (navTabValue !== 'portfolio') return;
    const section = normalizePortfolioTabParam(resolvedSectionId);
    const el = document.getElementById(`wealth-demo-section-${section}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [navTabValue, resolvedSectionId, basePath]);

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
        "I've pulled up the HNI onboarding agent so you can share onboarding details out loud, and have the onboarding form fill in automatically.";
    }

    handleNavigateTabIntent(nextTab);
    setAgentAnswer(answer);
  };

  const renderDemoBrief = ({
    title,
    subtitle,
    demoPurpose,
    actionsToTake,
    interactionGuide,
    problemStatement,
    proposedSolution,
  }: {
    title: string;
    subtitle: string;
    demoPurpose: string;
    actionsToTake: string[];
    interactionGuide: string;
    problemStatement: string;
    proposedSolution: string;
  }) => (
    <Paper sx={sectionCardSx}>
      <Stack spacing={1.25}>
        <Typography variant="h6">{title}</Typography>
        <Typography variant="body2" color="text.secondary">
          {subtitle}
        </Typography>
        <Divider />
        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
          Demo purpose
        </Typography>
        <Typography variant="body2">{demoPurpose}</Typography>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mt: 0.5 }}>
          Actions to take
        </Typography>
        <Stack component="ul" spacing={0.5} sx={{ m: 0, pl: 2.5 }}>
          {actionsToTake.map((action: string) => (
            <Typography key={action} component="li" variant="body2" color="text.secondary">
              {action}
            </Typography>
          ))}
        </Stack>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mt: 0.5 }}>
          How to interact with the agent
        </Typography>
        <Typography variant="body2">{interactionGuide}</Typography>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mt: 0.5 }}>
          Problem
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {problemStatement}
        </Typography>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mt: 0.5 }}>
          Solution proposed
        </Typography>
        <Typography variant="body2">{proposedSolution}</Typography>
      </Stack>
    </Paper>
  );

  const renderOverview = () => {
    const questions: string[] = Array.isArray(onboarding.questions) && onboarding.questions.length
      ? onboarding.questions
      : [
          'What is the primary wealth goal for this HNI in the next 6–12 months?',
          'What is the approximate range of investable assets for this HNI individual?',
          'Which asset classes are most relevant to this HNI (equity, debt, alternatives, cash)?',
          'How would you describe the HNI’s risk tolerance (conservative, balanced, aggressive)?',
          'What is the expected investment horizon (1–3 yrs, 3–5 yrs, 5+ yrs)?',
        ];

    return (
      <Stack spacing={2}>
        {renderDemoBrief({
          title: onboarding.title || 'HNI onboarding agent',
          subtitle:
            onboarding.subtitle ||
            'Complete onboarding for a High Net Worth (HNI) individual using a voice-led form that fills structured details in real time.',
          demoPurpose:
            onboarding.demoPurpose ||
            'Show how advisors can capture structured onboarding context in one guided conversation.',
          actionsToTake:
            onboarding.actionsToTake || [
              'Start the onboarding assistant.',
              'Provide realistic client answers.',
              'Review the structured output in the form.',
            ],
          interactionGuide:
            onboarding.interactionGuide ||
            'Speak naturally, provide complete answers, and ask follow-up clarifying questions.',
          problemStatement:
            onboarding.problemStatement ||
            'Traditional onboarding is fragmented and slow, with context split across multiple tools.',
          proposedSolution:
            onboarding.proposedSolution ||
            'Voice-led onboarding that captures client intent and converts it into structured advisor-ready context.',
        })}

        <Paper
          sx={{
            p: 2.5,
            backgroundColor: SURFACE_BG,
            border: '1px solid rgba(25, 118, 210, 0.18)',
            boxShadow: '0 10px 30px rgba(25, 118, 210, 0.06)',
            borderRadius: 2,
          }}
        >
          {/* Embedded widget is hosted on the onboarding tab page.
              This panel only renders the embed container + onboarding form. */}

          <Stack spacing={2}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {onboarding.widgetTitle || 'Voice-led onboarding'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {onboarding.widgetHelperText ||
                'Click to start the onboarding agent and speak your answers; the form below updates automatically.'}
            </Typography>

            <Box
              id="onboarding-agent-embed-container"
              sx={{
                width: '100%',
                mt: 0.5,
                p: 0,
                borderRadius: 2,
                backgroundColor: '#ffffff',
                border: '1px solid rgba(0,0,0,0.08)',
              }}
            >
            </Box>

            <Typography variant="body2" color="text.secondary">
              {onboarding.formHelperText ||
                'Answer these onboarding questions so your team and tools have clean, actionable context from the very first conversation.'}
            </Typography>

            <Box
              id="onboarding-agent-form"
              component="form"
              onSubmit={(event) => {
                event.preventDefault();
                // Keep onboarding demo in-page when widget triggers submit_form.
                console.info('[customer-service-demo] onboarding form submit intercepted');
              }}
              sx={{ mt: 0.5, display: 'grid', gap: 2 }}
            >
              {questions.map((label: string, index: number) => (
                <Stack key={`q_${index + 1}`} spacing={1}>
                  <TextField
                    name={`q_${index + 1}`}
                    label={label}
                    variant="outlined"
                    size="small"
                    multiline
                    minRows={2}
                    fullWidth
                    InputLabelProps={{
                      shrink: true,
                      sx: { color: 'rgba(0,0,0,0.72)' },
                    }}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        color: 'rgba(0,0,0,0.87)',
                        backgroundColor: '#fff',
                        '& fieldset': {
                          borderColor: 'rgba(0,0,0,0.15)',
                        },
                        '&:hover fieldset': {
                          borderColor: 'rgba(0,0,0,0.28)',
                        },
                        '&.Mui-focused fieldset': {
                          borderColor: '#1976d2',
                        },
                      },
                      '& .MuiInputBase-input': {
                        fontSize: '0.9rem',
                      },
                    }}
                  />
                </Stack>
              ))}

              <Button
                type="submit"
                variant="outlined"
                sx={{
                  mt: 1,
                  justifySelf: 'flex-start',
                  borderRadius: 999,
                  px: 3,
                  py: 1,
                  textTransform: 'none',
                  fontWeight: 600,
                  borderColor: 'rgba(0,0,0,0.25)',
                  color: 'rgba(0,0,0,0.8)',
                  backgroundColor: '#fff',
                  '&:hover': {
                    borderColor: '#1976d2',
                    backgroundColor: 'rgba(25, 118, 210, 0.06)',
                  },
                }}
              >
                {onboarding.submitLabel || 'Submit onboarding form'}
              </Button>
            </Box>
          </Stack>
        </Paper>
      </Stack>
    );
  };

  const renderPortfolio = () => {
    const summary = selectedUser.portfolioSummary;
    return (
      <Stack spacing={2}>
        {renderDemoBrief({
          title: portfolioOverview.title || 'Portfolio intelligence demo',
          subtitle:
            portfolioOverview.subtitle ||
            'Explore allocation, performance, risk, transactions, and support context for advisory conversations.',
          demoPurpose:
            portfolioOverview.demoPurpose ||
            'Show how one workspace helps advisors respond with confidence during live client reviews.',
          actionsToTake:
            portfolioOverview.actionsToTake || [
              'Switch demo customers.',
              'Walk through each portfolio section.',
              'Use the agent to ask contextual questions.',
            ],
          interactionGuide:
            portfolioOverview.interactionGuide ||
            'Ask targeted portfolio questions and cross-check the corresponding section in the dashboard.',
          problemStatement:
            portfolioOverview.problemStatement ||
            'Advisors lose time when portfolio, risk, and service data are scattered across systems.',
          proposedSolution:
            portfolioOverview.proposedSolution ||
            'Consolidated portfolio intelligence with agent-assisted navigation to key client insights.',
        })}

        <Typography variant="h6">Customer snapshot</Typography>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <Paper sx={{ ...sectionCardSx, p: 2, flex: 1 }}>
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
          <Paper sx={{ ...sectionCardSx, p: 2, flex: 1 }}>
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
    <Paper sx={{ ...sectionCardSx, p: 2 }}>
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
    <Paper sx={{ ...sectionCardSx, p: 2 }}>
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
    <Paper sx={{ ...sectionCardSx, p: 2, maxWidth: 480 }}>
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
    <Paper sx={{ ...sectionCardSx, p: 2 }}>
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

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', bgcolor: PAGE_BG }}>
      <AppBar position="static" color="default" elevation={0} sx={{ bgcolor: '#f8fbff' }}>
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
          value={navTabValue}
          onChange={(_, v) => handleNavigateTabIntent(v)}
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
          bgcolor: PAGE_BG,
        }}
      >
{/*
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

*/}
        <Box sx={{ flex: 1 }}>
          {navTabValue === 'overview' ? renderOverview() : null}
          {navTabValue === 'portfolio' ? (
            <Stack spacing={4}>
              <Box id="wealth-demo-section-portfolio">{renderPortfolio()}</Box>
              <Box id="wealth-demo-section-performance">{renderPerformance()}</Box>
              <Box id="wealth-demo-section-risk">{renderRisk()}</Box>
              <Box id="wealth-demo-section-transactions">{renderTransactions()}</Box>
              <Box id="wealth-demo-section-tickets">{renderTickets()}</Box>
            </Stack>
          ) : null}
        </Box>
      </Box>

    </Box>
  );
}

