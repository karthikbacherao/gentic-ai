'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import SearchIcon from '@mui/icons-material/Search';
import Paper from '@mui/material/Paper';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Chip from '@mui/material/Chip';
import Box from '@mui/material/Box';
import { useAuth } from '@/contexts/AuthContext';

type SearchResult = {
  id: string;
  kind: 'agent' | 'collection' | 'workflow';
  title: string;
  subtitle: string;
  href: string;
};

export default function OperatorGlobalSearch() {
  const router = useRouter();
  const { getAuthHeaders } = useAuth();
  const [query, setQuery] = React.useState('');
  const [results, setResults] = React.useState<SearchResult[]>([]);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/gentic/admin/search?q=${encodeURIComponent(q)}`, {
          headers: getAuthHeaders(),
        });
        const json = await res.json();
        if (res.ok) {
          setResults(json.results ?? []);
          setOpen(true);
        }
      } catch {
        setResults([]);
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [query, getAuthHeaders]);

  return (
    <Box sx={{ position: 'relative', minWidth: { xs: 140, sm: 260 }, flex: 1, maxWidth: 420 }}>
      <TextField
        size="small"
        fullWidth
        placeholder="Search agents, collections, workflows…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => results.length > 0 && setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" />
            </InputAdornment>
          ),
        }}
      />
      {open && results.length > 0 ? (
        <Paper
          elevation={4}
          sx={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            zIndex: (theme) => theme.zIndex.modal,
            mt: 0.5,
            maxHeight: 320,
            overflow: 'auto',
          }}
        >
          <List dense disablePadding>
            {results.map((row) => (
              <ListItemButton
                key={`${row.kind}:${row.id}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setOpen(false);
                  setQuery('');
                  router.push(row.href);
                }}
              >
                <ListItemText primary={row.title} secondary={row.subtitle} />
                <Chip label={row.kind} size="small" />
              </ListItemButton>
            ))}
          </List>
        </Paper>
      ) : null}
    </Box>
  );
}
