'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import SearchIcon from '@mui/icons-material/Search';
import Paper from '@mui/material/Paper';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import Typography from '@mui/material/Typography';
import Skeleton from '@mui/material/Skeleton';
import Box from '@mui/material/Box';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ChatIcon from '@mui/icons-material/Chat';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import CollectionsBookmarkIcon from '@mui/icons-material/CollectionsBookmark';
import StorageIcon from '@mui/icons-material/Storage';
import LanguageIcon from '@mui/icons-material/Language';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import LinkIcon from '@mui/icons-material/Link';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import RuleIcon from '@mui/icons-material/Rule';
import SupervisorAccountIcon from '@mui/icons-material/SupervisorAccount';
import ApiIcon from '@mui/icons-material/Api';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import ScheduleIcon from '@mui/icons-material/Schedule';
import PreviewIcon from '@mui/icons-material/Preview';
import HubIcon from '@mui/icons-material/Hub';
import PeopleIcon from '@mui/icons-material/People';
import PsychologyIcon from '@mui/icons-material/Psychology';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import BarChartIcon from '@mui/icons-material/BarChart';
import DescriptionIcon from '@mui/icons-material/Description';
import SecurityIcon from '@mui/icons-material/Security';
import LockIcon from '@mui/icons-material/Lock';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import PaymentIcon from '@mui/icons-material/Payment';
import SettingsIcon from '@mui/icons-material/Settings';
import PaletteIcon from '@mui/icons-material/Palette';
import NotificationsIcon from '@mui/icons-material/Notifications';
import SupportIcon from '@mui/icons-material/Support';
import HelpCenterIcon from '@mui/icons-material/HelpCenter';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import SchoolIcon from '@mui/icons-material/School';
import {
  genticGlobalSearchCopy,
  type GenticPageSearchIconKey,
} from '@/cms/gentic-dashboard';
import { useAuth } from '@/contexts/AuthContext';
import { buildInstantSearchResults } from '@/lib/gentic/search/instant-search';
import type {
  GenticInstantSearchResult,
  GenticResourceSearchResult,
} from '@/lib/gentic/search/types';

const pageSearchIcons: Record<GenticPageSearchIconKey, React.ReactNode> = {
  dashboard: <DashboardIcon fontSize="small" />,
  chat: <ChatIcon fontSize="small" />,
  add: <AddCircleOutlineIcon fontSize="small" />,
  templates: <CollectionsBookmarkIcon fontSize="small" />,
  storage: <StorageIcon fontSize="small" />,
  language: <LanguageIcon fontSize="small" />,
  upload: <UploadFileIcon fontSize="small" />,
  link: <LinkIcon fontSize="small" />,
  accountTree: <AccountTreeIcon fontSize="small" />,
  rule: <RuleIcon fontSize="small" />,
  supervisor: <SupervisorAccountIcon fontSize="small" />,
  api: <ApiIcon fontSize="small" />,
  pending: <PendingActionsIcon fontSize="small" />,
  schedule: <ScheduleIcon fontSize="small" />,
  preview: <PreviewIcon fontSize="small" />,
  hub: <HubIcon fontSize="small" />,
  people: <PeopleIcon fontSize="small" />,
  psychology: <PsychologyIcon fontSize="small" />,
  analytics: <AnalyticsIcon fontSize="small" />,
  barChart: <BarChartIcon fontSize="small" />,
  description: <DescriptionIcon fontSize="small" />,
  security: <SecurityIcon fontSize="small" />,
  lock: <LockIcon fontSize="small" />,
  visibility: <VisibilityIcon fontSize="small" />,
  receipt: <ReceiptLongIcon fontSize="small" />,
  payment: <PaymentIcon fontSize="small" />,
  settings: <SettingsIcon fontSize="small" />,
  palette: <PaletteIcon fontSize="small" />,
  notifications: <NotificationsIcon fontSize="small" />,
  support: <SupportIcon fontSize="small" />,
  help: <HelpCenterIcon fontSize="small" />,
  book: <MenuBookIcon fontSize="small" />,
  school: <SchoolIcon fontSize="small" />,
  collections: <CollectionsBookmarkIcon fontSize="small" />,
};

type SearchSection = {
  key: string;
  label: string;
  items: GenticInstantSearchResult[];
};

function buildSections(results: GenticInstantSearchResult[]): SearchSection[] {
  const sections: SearchSection[] = [];

  const pages = results.filter((row) => row.kind === 'page');
  const agents = results.filter((row) => row.kind === 'agent');
  const collections = results.filter((row) => row.kind === 'collection');
  const workflows = results.filter((row) => row.kind === 'workflow');

  if (pages.length > 0) {
    sections.push({ key: 'pages', label: genticGlobalSearchCopy.sections.pages, items: pages });
  }
  if (agents.length > 0) {
    sections.push({ key: 'agents', label: genticGlobalSearchCopy.sections.agents, items: agents });
  }
  if (collections.length > 0) {
    sections.push({
      key: 'collections',
      label: genticGlobalSearchCopy.sections.collections,
      items: collections,
    });
  }
  if (workflows.length > 0) {
    sections.push({
      key: 'workflows',
      label: genticGlobalSearchCopy.sections.workflows,
      items: workflows,
    });
  }

  return sections;
}

export default function OperatorGlobalSearch() {
  const router = useRouter();
  const { getAuthHeaders } = useAuth();
  const [query, setQuery] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [resourceResults, setResourceResults] = React.useState<GenticResourceSearchResult[]>([]);
  const [resourceLoading, setResourceLoading] = React.useState(false);

  React.useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResourceResults([]);
      setResourceLoading(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      setResourceLoading(true);
      try {
        const res = await fetch(`/api/gentic/admin/search?q=${encodeURIComponent(q)}&limit=12`, {
          headers: getAuthHeaders(),
        });
        const json = (await res.json()) as { results?: GenticResourceSearchResult[] };
        if (res.ok) {
          setResourceResults(json.results ?? []);
        } else {
          setResourceResults([]);
        }
      } catch {
        setResourceResults([]);
      } finally {
        setResourceLoading(false);
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [query, getAuthHeaders]);

  const flatResults = React.useMemo(
    () => buildInstantSearchResults(query, resourceResults),
    [query, resourceResults],
  );

  const sections = React.useMemo(() => buildSections(flatResults), [flatResults]);

  React.useEffect(() => {
    setActiveIndex(0);
  }, [query, flatResults.length]);

  const showPanel = open && query.trim().length > 0;

  const handleSelect = (row: GenticInstantSearchResult) => {
    setOpen(false);
    setQuery('');
    router.push(row.href);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (!showPanel || flatResults.length === 0) {
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatResults.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatResults.length) % flatResults.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const row = flatResults[activeIndex];
      if (row) {
        handleSelect(row);
      }
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  let runningIndex = -1;

  return (
    <Box sx={{ position: 'relative', minWidth: { xs: 140, sm: 260 }, flex: 1, maxWidth: 420 }}>
      <TextField
        size="small"
        fullWidth
        placeholder={genticGlobalSearchCopy.placeholder}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        onKeyDown={handleKeyDown}
        inputProps={{
          'aria-label': genticGlobalSearchCopy.placeholder,
          'aria-expanded': showPanel,
          role: 'combobox',
          autoComplete: 'off',
        }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" />
            </InputAdornment>
          ),
        }}
      />
      {showPanel ? (
        <Paper
          elevation={4}
          sx={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            zIndex: (theme) => theme.zIndex.modal,
            mt: 0.5,
            maxHeight: 420,
            overflow: 'auto',
          }}
        >
          {resourceLoading && flatResults.length === 0 ? (
            <Box sx={{ px: 2, py: 1.5 }}>
              <Skeleton variant="rounded" height={40} sx={{ mb: 1 }} />
              <Skeleton variant="rounded" height={40} />
            </Box>
          ) : flatResults.length > 0 ? (
            <List dense disablePadding role="listbox">
              {sections.map((section) => (
                <React.Fragment key={section.key}>
                  <ListSubheader sx={{ bgcolor: 'background.paper', lineHeight: '32px' }}>
                    {section.label}
                  </ListSubheader>
                  {section.items.map((row) => {
                    runningIndex += 1;
                    const index = runningIndex;
                    return (
                      <ListItemButton
                        key={row.id}
                        selected={index === activeIndex}
                        onMouseDown={(e) => e.preventDefault()}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => handleSelect(row)}
                        role="option"
                        aria-selected={index === activeIndex}
                      >
                        <ListItemIcon sx={{ minWidth: 36, color: 'primary.main' }}>
                          {pageSearchIcons[row.icon]}
                        </ListItemIcon>
                        <ListItemText
                          primary={row.name}
                          secondary={row.shortDescription}
                          primaryTypographyProps={{ fontWeight: 600, noWrap: true }}
                          secondaryTypographyProps={{ noWrap: true }}
                        />
                      </ListItemButton>
                    );
                  })}
                </React.Fragment>
              ))}
            </List>
          ) : (
            <Box sx={{ px: 2, py: 1.5 }}>
              <Typography variant="body2" color="text.secondary">
                {genticGlobalSearchCopy.emptyState}
              </Typography>
            </Box>
          )}
        </Paper>
      ) : null}
    </Box>
  );
}
