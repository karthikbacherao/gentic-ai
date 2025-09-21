/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client'

import { useState, useEffect } from 'react'
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Button,
  TextField,
  Grid,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Switch,
  FormControlLabel,
  Alert,
  CircularProgress,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Tabs,
  Tab
} from '@mui/material'
import {
  Add as AddIcon,
  Refresh as RefreshIcon,
  Search as SearchIcon,
  Link as LinkIcon,
  Settings as SettingsIcon
} from '@mui/icons-material'
import SearchInterface from '@/components/SearchInterface'

interface Website {
  id: string
  url: string
  tenantId: string
  createdAt: string
  discoveredUrls: DiscoveredUrl[]
}

interface DiscoveredUrl {
  id: string
  url: string
  status: 'DISCOVERED' | 'PROCESSING' | 'INDEXED' | 'ERROR'
  isEnabled: boolean
  lastIndexed: string | null
}

interface AIProviderConfig {
  provider: string
  model: string
  dimensions: number
  maxTokens: number
  supportsBatch: boolean
}

interface AIProviderStatus {
  config: AIProviderConfig
  validation: {
    valid: boolean
    errors: string[]
  }
  availableProviders: string[]
}

export default function Home() {
  const [websites, setWebsites] = useState<Website[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [newWebsiteUrl, setNewWebsiteUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [aiProviderStatus, setAiProviderStatus] = useState<AIProviderStatus | null>(null)
  const [switchingProvider, setSwitchingProvider] = useState(false)
  const [activeTab, setActiveTab] = useState(0)

  // Mock tenant ID for demo purposes
  const tenantId = 'demo-tenant'

  const fetchWebsites = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/websites?tenantId=${tenantId}`)
      const data = await response.json()

      if (data.success) {
        setWebsites(data.websites)
      } else {
        setError(data.error || 'Failed to fetch websites')
      }
    } catch (err) {
      setError('Failed to fetch websites')
    } finally {
      setLoading(false)
    }
  }

  const fetchAIProviderStatus = async () => {
    try {
      const response = await fetch('/api/config/ai-provider')
      const data = await response.json()

      if (data.success) {
        setAiProviderStatus(data)
      } else {
        console.error('Failed to fetch AI provider status:', data.error)
      }
    } catch (err) {
      console.error('Failed to fetch AI provider status:', err)
    }
  }

  const switchAIProvider = async (provider: string) => {
    try {
      setSwitchingProvider(true)
      const response = await fetch('/api/config/ai-provider', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ provider })
      })

      const data = await response.json()

      if (data.success) {
        await fetchAIProviderStatus() // Refresh status
      } else {
        setError(data.error || 'Failed to switch AI provider')
      }
    } catch (err) {
      setError('Failed to switch AI provider')
    } finally {
      setSwitchingProvider(false)
    }
  }

  const addWebsite = async () => {
    if (!newWebsiteUrl.trim()) return

    try {
      setSubmitting(true)
      const response = await fetch('/api/websites', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url: newWebsiteUrl,
          tenantId
        })
      })

      const data = await response.json()
      
      if (data.success) {
        setNewWebsiteUrl('')
        fetchWebsites() // Refresh the list
      } else {
        setError(data.error || 'Failed to add website')
      }
    } catch (err) {
      setError('Failed to add website')
    } finally {
      setSubmitting(false)
    }
  }

  const reindexWebsite = async (websiteId: string) => {
    try {
      const response = await fetch(`/api/websites/${websiteId}/reindex`, {
        method: 'POST'
      })

      const data = await response.json()
      
      if (data.success) {
        fetchWebsites() // Refresh the list
      } else {
        setError(data.error || 'Failed to reindex website')
      }
    } catch (err) {
      setError('Failed to reindex website')
    }
  }

  const toggleUrl = async (urlId: string, isEnabled: boolean) => {
    try {
      const response = await fetch(`/api/urls/${urlId}/toggle`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isEnabled })
      })

      const data = await response.json()
      
      if (data.success) {
        fetchWebsites() // Refresh the list
      } else {
        setError(data.error || 'Failed to toggle URL')
      }
    } catch (err) {
      setError('Failed to toggle URL')
    }
  }

  const reindexUrl = async (urlId: string) => {
    try {
      const response = await fetch(`/api/urls/${urlId}/reindex`, {
        method: 'POST'
      })

      const data = await response.json()
      
      if (data.success) {
        fetchWebsites() // Refresh the list
      } else {
        setError(data.error || 'Failed to reindex URL')
      }
    } catch (err) {
      setError('Failed to reindex URL')
    }
  }

  useEffect(() => {
    fetchWebsites()
    fetchAIProviderStatus()
  }, [])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'INDEXED': return 'success'
      case 'PROCESSING': return 'info'
      case 'ERROR': return 'error'
      default: return 'default'
    }
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h3" component="h1" gutterBottom>
        Knowledge Service Dashboard
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Tabs value={activeTab} onChange={(_, newValue) => setActiveTab(newValue)} sx={{ mb: 3 }}>
        <Tab label="Websites" />
        <Tab label="Search" />
        <Tab label="Configuration" />
      </Tabs>

      {/* Websites Tab */}
      {activeTab === 0 && (
        <Box>
          {/* AI Provider Configuration Section */}
          {aiProviderStatus && (
            <Card sx={{ mb: 4 }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h5" gutterBottom>
                    AI Provider Configuration
                  </Typography>
                  <SettingsIcon color="action" />
                </Box>
                
                <Grid container spacing={2} alignItems="center">
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControl fullWidth>
                      <InputLabel>Current Provider</InputLabel>
                      <Select
                        value={aiProviderStatus.config.provider}
                        onChange={(e) => switchAIProvider(e.target.value)}
                        disabled={switchingProvider}
                        label="Current Provider"
                      >
                        {aiProviderStatus.availableProviders.map((provider) => (
                          <MenuItem key={provider} value={provider}>
                            {provider.toUpperCase()}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                  
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      <Chip 
                        label={`Model: ${aiProviderStatus.config.model}`} 
                        size="small" 
                        color="primary" 
                        variant="outlined" 
                      />
                      <Chip 
                        label={`Dimensions: ${aiProviderStatus.config.dimensions}`} 
                        size="small" 
                        color="secondary" 
                        variant="outlined" 
                      />
                      <Chip 
                        label={`Max Tokens: ${aiProviderStatus.config.maxTokens}`} 
                        size="small" 
                        color="info" 
                        variant="outlined" 
                      />
                      {aiProviderStatus.config.supportsBatch && (
                        <Chip 
                          label="Batch Support" 
                          size="small" 
                          color="success" 
                          variant="outlined" 
                        />
                      )}
                    </Box>
                  </Grid>
                </Grid>

                {!aiProviderStatus.validation.valid && (
                  <Alert severity="warning" sx={{ mt: 2 }}>
                    <Typography variant="body2" fontWeight="bold">
                      Configuration Issues:
                    </Typography>
                    <ul style={{ margin: 0, paddingLeft: '20px' }}>
                      {aiProviderStatus.validation.errors.map((error, index) => (
                        <li key={index}>{error}</li>
                      ))}
                    </ul>
                  </Alert>
                )}
              </CardContent>
            </Card>
          )}

          {/* Add Website Section */}
          <Card sx={{ mb: 4 }}>
            <CardContent>
              <Typography variant="h5" gutterBottom>
                Add New Website
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <TextField
                  fullWidth
                  label="Website URL"
                  value={newWebsiteUrl}
                  onChange={(e) => setNewWebsiteUrl(e.target.value)}
                  placeholder="https://example.com"
                  disabled={submitting}
                />
                <Button
                  variant="contained"
                  onClick={addWebsite}
                  disabled={submitting || !newWebsiteUrl.trim()}
                  startIcon={submitting ? <CircularProgress size={20} /> : <AddIcon />}
                >
                  {submitting ? 'Adding...' : 'Add Website'}
                </Button>
              </Box>
            </CardContent>
          </Card>

      {/* Websites List */}
      <Card>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h5">
              Websites ({websites.length})
            </Typography>
            <Button
              variant="outlined"
              onClick={fetchWebsites}
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : <RefreshIcon />}
            >
              Refresh
            </Button>
          </Box>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : websites.length === 0 ? (
            <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
              No websites found. Add a website to get started.
            </Typography>
          ) : (
            <Grid container spacing={3}>
              {websites.map((website) => (
                <Grid size={{ xs: 12 }} key={website.id}>
                  <Card variant="outlined">
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <LinkIcon />
                          <Typography variant="h6">{website.url}</Typography>
                        </Box>
                        <Button
                          variant="outlined"
                          size="small"
                          onClick={() => reindexWebsite(website.id)}
                          startIcon={<RefreshIcon />}
                        >
                          Reindex
                        </Button>
                      </Box>
                      
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {website.discoveredUrls.length} URLs discovered
                      </Typography>

                      {website.discoveredUrls.length > 0 && (
                        <TableContainer component={Paper} variant="outlined">
                          <Table size="small">
                            <TableHead>
                              <TableRow>
                                <TableCell>URL</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>Enabled</TableCell>
                                <TableCell>Last Indexed</TableCell>
                                <TableCell>Actions</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {website.discoveredUrls.slice(0, 5).map((url) => (
                                <TableRow key={url.id}>
                                  <TableCell>
                                    <Typography variant="body2" noWrap sx={{ maxWidth: 300 }}>
                                      {url.url}
                                    </Typography>
                                  </TableCell>
                                  <TableCell>
                                    <Chip
                                      label={url.status}
                                      color={getStatusColor(url.status) as any}
                                      size="small"
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <FormControlLabel
                                      control={
                                        <Switch
                                          checked={url.isEnabled}
                                          onChange={(e) => toggleUrl(url.id, e.target.checked)}
                                          size="small"
                                        />
                                      }
                                      label=""
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <Typography variant="body2" color="text.secondary">
                                      {url.lastIndexed ? new Date(url.lastIndexed).toLocaleDateString() : 'Never'}
                                    </Typography>
                                  </TableCell>
                                  <TableCell>
                                    <IconButton
                                      size="small"
                                      onClick={() => reindexUrl(url.id)}
                                      disabled={!url.isEnabled}
                                    >
                                      <RefreshIcon />
                                    </IconButton>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </TableContainer>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
            </CardContent>
          </Card>
        </Box>
      )}

      {/* Search Tab */}
      {activeTab === 1 && (
        <SearchInterface tenantId={tenantId} />
      )}

      {/* Configuration Tab */}
      {activeTab === 2 && (
        <Box>
          {/* AI Provider Configuration Section */}
          {aiProviderStatus && (
            <Card sx={{ mb: 4 }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h5" gutterBottom>
                    AI Provider Configuration
                  </Typography>
                  <SettingsIcon color="action" />
                </Box>
                
                <Grid container spacing={2} alignItems="center">
                <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControl fullWidth>
                      <InputLabel>Current Provider</InputLabel>
                      <Select
                        value={aiProviderStatus.config.provider}
                        onChange={(e) => switchAIProvider(e.target.value)}
                        disabled={switchingProvider}
                        label="Current Provider"
                      >
                        {aiProviderStatus.availableProviders.map((provider) => (
                          <MenuItem key={provider} value={provider}>
                            {provider.toUpperCase()}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                  
                <Grid size={{ xs: 12, sm: 6 }}>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      <Chip 
                        label={`Model: ${aiProviderStatus.config.model}`} 
                        size="small" 
                        color="primary" 
                        variant="outlined" 
                      />
                      <Chip 
                        label={`Dimensions: ${aiProviderStatus.config.dimensions}`} 
                        size="small" 
                        color="secondary" 
                        variant="outlined" 
                      />
                      <Chip 
                        label={`Max Tokens: ${aiProviderStatus.config.maxTokens}`} 
                        size="small" 
                        color="info" 
                        variant="outlined" 
                      />
                      {aiProviderStatus.config.supportsBatch && (
                        <Chip 
                          label="Batch Support" 
                          size="small" 
                          color="success" 
                          variant="outlined" 
                        />
                      )}
                    </Box>
                  </Grid>
                </Grid>

                {!aiProviderStatus.validation.valid && (
                  <Alert severity="warning" sx={{ mt: 2 }}>
                    <Typography variant="body2" fontWeight="bold">
                      Configuration Issues:
                    </Typography>
                    <ul style={{ margin: 0, paddingLeft: '20px' }}>
                      {aiProviderStatus.validation.errors.map((error, index) => (
                        <li key={index}>{error}</li>
                      ))}
                    </ul>
                  </Alert>
                )}
              </CardContent>
            </Card>
          )}
        </Box>
      )}
        </Container>
      )
}
