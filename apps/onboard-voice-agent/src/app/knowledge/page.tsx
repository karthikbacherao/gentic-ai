"use client";
import React, { useState, useEffect } from 'react';
import { 
  Container, 
  Stack, 
  Typography, 
  Box, 
  Button, 
  TextField, 
  Card, 
  CardContent,
  Alert,
  Chip,
  Paper,
  List,
  ListItem,
  ListItemText,
  Grid
} from '@mui/material';
import { AppTheme } from '@repo/themes/common';
import { useAuth } from '@/contexts/AuthContext';

interface KnowledgeBaseStats {
  totalDocuments: number;
  documentsByProvider: Record<string, number>;
  documentsByWebsite: Record<string, number>;
  recentActivity: Array<{
    id: string;
    websiteId: string;
    urlId: string;
    provider: string;
    createdAt: string;
  }>;
}

export default function KnowledgePage() {
  const [stats, setStats] = useState<KnowledgeBaseStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newUrl, setNewUrl] = useState('');
  const [indexing, setIndexing] = useState(false);
  const [indexMessage, setIndexMessage] = useState<string | null>(null);
  const { getAuthHeaders, user, loading: authLoading } = useAuth();
  const [knowledgeSources, setKnowledgeSources] = useState<any[]>([]);

  useEffect(() => {
    if (authLoading) return;
    loadKnowledgeBaseStats();
    loadKnowledgeSources();
  }, [authLoading]);

  const loadKnowledgeBaseStats = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/knowledge/v2', {
        headers: {
          ...getAuthHeaders(),
        },
      });
      const data = await response.json();
      
      if (data.success) {
        setStats(data);
      } else {
        setError(data.error || 'Failed to load knowledge base stats');
      }
    } catch (err) {
      setError('Failed to load knowledge base stats');
      console.error('Error loading knowledge base stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleIndexUrl = async () => {
    if (!newUrl.trim()) return;
    
    try {
      setIndexing(true);
      setIndexMessage(null);
      
      const response = await fetch('/api/knowledge/v2/index', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ url: newUrl.trim() }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        setIndexMessage('URL indexing job queued successfully!');
        setNewUrl('');
        // Reload stats after a short delay
        setTimeout(loadKnowledgeBaseStats, 2000);
      } else {
        setIndexMessage(`Error: ${data.error}`);
      }
    } catch (err) {
      setIndexMessage('Failed to index URL');
      console.error('Error indexing URL:', err);
    } finally {
      setIndexing(false);
    }
  };

  const handleReindexUrl = async (urlId: string) => {
    try {
      const response = await fetch('/api/knowledge/v2/reindex', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ urlId }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        setIndexMessage('URL reindexing job queued successfully!');
        // Reload stats after a short delay
        setTimeout(loadKnowledgeBaseStats, 2000);
      } else {
        setIndexMessage(`Error: ${data.error}`);
      }
    } catch (err) {
      setIndexMessage('Failed to reindex URL');
      console.error('Error reindexing URL:', err);
    }
  };

  const loadKnowledgeSources = async () => {
    try {
      const headers = {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      } as Record<string, string>;

      const response = await fetch('/api/db/ops', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          operation: 'findMany',
          table: 'askb-knowledge-sources',
          where: user?.tenantId ? { tenantId: user.tenantId } : undefined,
          orderBy: { createdAt: 'desc' },
          take: 25,
        }),
      });

      const data = await response.json();
      if (data.success && Array.isArray(data.data)) {
        setKnowledgeSources(data.data);
      } else {
        console.warn('Failed to load knowledge sources', data);
      }
    } catch (err) {
      console.error('Error loading knowledge sources:', err);
    }
  };

  if (loading) {
    return (
      <AppTheme themeId="dashboard">
        <Container maxWidth="lg" sx={{ py: 4 }}>
          <Typography>Loading knowledge base...</Typography>
        </Container>
      </AppTheme>
    );
  }

  return (
    <AppTheme themeId="dashboard">
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack spacing={3}>
          <Typography variant="h4" fontWeight={600}>
            Knowledge Base Management
          </Typography>
          
          {error && (
            <Alert severity="error">{error}</Alert>
          )}
          
          {indexMessage && (
            <Alert severity={indexMessage.includes('Error') ? 'error' : 'success'}>
              {indexMessage}
            </Alert>
          )}

          {/* Add New URL */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Add New URL to Knowledge Base
              </Typography>
              <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
                <TextField
                  fullWidth
                  label="URL"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://example.com/page"
                  disabled={indexing}
                />
                <Button
                  variant="contained"
                  onClick={handleIndexUrl}
                  disabled={indexing || !newUrl.trim()}
                  sx={{ minWidth: 120 }}
                >
                  {indexing ? 'Indexing...' : 'Index URL'}
                </Button>
              </Stack>
            </CardContent>
          </Card>

          {/* Knowledge Base Stats */}
          {stats && (
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Overview
                    </Typography>
                    <Stack spacing={2}>
                      <Box>
                        <Typography variant="body2" color="text.secondary">
                          Total Documents
                        </Typography>
                        <Typography variant="h4">
                          {stats.totalDocuments}
                        </Typography>
                      </Box>
                      
                      <Box>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Documents by Provider
                        </Typography>
                        <Stack direction="row" spacing={1} flexWrap="wrap">
                          {Object.entries(stats.documentsByProvider).map(([provider, count]) => (
                            <Chip
                              key={provider}
                              label={`${provider}: ${count}`}
                              size="small"
                              variant="outlined"
                            />
                          ))}
                        </Stack>
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
              
              <Grid size={{ xs: 12, md: 6 }}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Recent Activity
                    </Typography>
                    <Stack spacing={1}>
                      {stats.recentActivity.slice(0, 5).map((activity) => (
                        <Paper key={activity.id} sx={{ p: 2 }}>
                          <Stack direction="row" justifyContent="space-between" alignItems="center">
                            <Box>
                              <Typography variant="body2" fontWeight={500}>
                                {activity.provider}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {new Date(activity.createdAt).toLocaleDateString()}
                              </Typography>
                            </Box>
                            <Button
                              size="small"
                              onClick={() => handleReindexUrl(activity.urlId)}
                            >
                              Reindex
                            </Button>
                          </Stack>
                        </Paper>
                      ))}
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          )}

          {/* Knowledge Sources List */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Your Knowledge Sources
              </Typography>
              {knowledgeSources.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No knowledge sources found for your tenant.
                </Typography>
              ) : (
                <List dense>
                  {knowledgeSources.map((ks: any) => (
                    <ListItem key={ks.id} disableGutters>
                      <ListItemText
                        primary={ks.name || ks.source?.url || 'Untitled Source'}
                        secondary={`Type: ${ks.type} • Status: ${ks.status}${ks.lastIndexed ? ` • Last Indexed: ${new Date(ks.lastIndexed).toLocaleString()}` : ''}`}
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>

          {/* Instructions */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                How it Works
              </Typography>
              <Stack spacing={2}>
                <Typography variant="body2">
                  • Add URLs to automatically scrape and index their content
                </Typography>
                <Typography variant="body2">
                  • Content is chunked and embedded for semantic search
                </Typography>
                <Typography variant="body2">
                  • The knowledge base is used to enhance AI responses in chat
                </Typography>
                <Typography variant="body2">
                  • Token limits are automatically managed (32k for Gemini Live, 128k for native audio)
                </Typography>
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </AppTheme>
  );
}
