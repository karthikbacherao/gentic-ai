/* eslint-disable */
'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Slider,
  Switch,
  FormControlLabel,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Alert,
  CircularProgress,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Paper,
  Tabs,
  Tab
} from '@mui/material'
import { Grid } from '@mui/material'
import {
  Search as SearchIcon,
  FilterList as FilterIcon,
  ExpandMore as ExpandMoreIcon,
  ContentCopy as CopyIcon,
  OpenInNew as OpenIcon,
  Settings as SettingsIcon,
  Analytics as AnalyticsIcon,
  Tune as TuneIcon
} from '@mui/icons-material'

interface SearchResult {
  id: string
  content: string
  metadata?: any
  score: number
  url: string
  websiteId: string
  urlId: string
  provider: string
  createdAt: string
  updatedAt: string
}

interface SearchConfig {
  query: string
  limit: number
  threshold: number
  tenantId: string
  websiteIds?: string[]
  urlIds?: string[]
  providers?: string[]
  dateRange?: {
    start: Date
    end: Date
  }
  rankingMethod?: 'similarity' | 'hybrid' | 'relevance'
  boostRecent?: boolean
  boostPopular?: boolean
  minChunkLength?: number
  maxChunkLength?: number
  includeMetadata?: boolean
  includeContent?: boolean
  groupByUrl?: boolean
  // Reranker options
  enableReranker?: boolean
  rerankerConfig?: any
  // BM25 options
  enableBM25?: boolean
  bm25Config?: any
  bm25Weight?: number
}

interface SearchResponse {
  results: SearchResult[]
  total: number
  query: string
  config: SearchConfig
  executionTime: number
  provider: string
}

interface IndexingConfig {
  chunkSize: number
  chunkOverlap: number
  separators: string[]
  minChunkLength: number
  maxChunkLength: number
  removeHtml: boolean
  removeMarkdown: boolean
  extractTitle: boolean
  extractDescription: boolean
  extractKeywords: boolean
  extractHeaders: boolean
  minWordCount: number
  maxWordCount: number
  removeEmptyChunks: boolean
  removeDuplicateChunks: boolean
  language: string
  detectLanguage: boolean
  preserveFormatting: boolean
  extractLinks: boolean
  extractImages: boolean
  extractTables: boolean
}

export default function SearchInterface({ tenantId }: { tenantId: string }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SearchResult[]>([])
  const [searchConfig, setSearchConfig] = useState<SearchConfig>({
    query: '',
    limit: 10,
    threshold: 0.5,
    tenantId,
    rankingMethod: 'hybrid',
    boostRecent: true,
    boostPopular: false,
    includeMetadata: true,
    includeContent: true,
    groupByUrl: false,
    enableReranker: false,
    enableBM25: false,
    bm25Weight: 0.3
  })
  const [indexingConfig, setIndexingConfig] = useState<IndexingConfig | null>(null)
  const [rerankerConfig, setRerankerConfig] = useState<any>(null)
  const [bm25Config, setBm25Config] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expandedFilters, setExpandedFilters] = useState(false)
  const [expandedIndexing, setExpandedIndexing] = useState(false)
  const [expandedReranker, setExpandedReranker] = useState(false)
  const [expandedBM25, setExpandedBM25] = useState(false)
  const [activeTab, setActiveTab] = useState(0)
  const [searchStats, setSearchStats] = useState<any>(null)

  const loadIndexingConfig = useCallback(async () => {
    try {
      const response = await fetch(`/api/config/indexing?tenantId=${tenantId}`)
      const data = await response.json()
      if (data.success) {
        setIndexingConfig(data.config)
      }
    } catch (err) {
      console.error('Failed to load indexing config:', err)
    }
  }, [tenantId])

  const loadRerankerConfig = useCallback(async () => {
    try {
      const response = await fetch(`/api/config/reranker?tenantId=${tenantId}`)
      const data = await response.json()
      if (data.success) {
        setRerankerConfig(data.config)
      }
    } catch (err) {
      console.error('Failed to load reranker config:', err)
    }
  }, [tenantId])

  const loadBM25Config = useCallback(async () => {
    try {
      const response = await fetch(`/api/config/bm25?tenantId=${tenantId}`)
      const data = await response.json()
      if (data.success) {
        setBm25Config(data.config)
      }
    } catch (err) {
      console.error('Failed to load BM25 config:', err)
    }
  }, [tenantId])

  const loadSearchStats = useCallback(async () => {
    try {
      const response = await fetch(`/api/search?tenantId=${tenantId}&action=analytics`)
      const data = await response.json()
      if (data.success) {
        setSearchStats(data.analytics)
      }
    } catch (err) {
      console.error('Failed to load search stats:', err)
    }
  }, [tenantId])

  // Load initial configuration
  useEffect(() => {
    loadIndexingConfig()
    loadRerankerConfig()
    loadBM25Config()
    loadSearchStats()
  }, [tenantId, loadIndexingConfig, loadRerankerConfig, loadBM25Config, loadSearchStats])

  const performSearch = async () => {
    if (!searchQuery.trim()) return

    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...searchConfig,
          query: searchQuery
        })
      })

      const data = await response.json()

      if (data.success) {
        setSearchResults(data.results)
      } else {
        setError(data.error || 'Search failed')
      }
    } catch (err) {
      setError('Search failed')
    } finally {
      setLoading(false)
    }
  }

  const updateSearchConfig = (updates: Partial<SearchConfig>) => {
    setSearchConfig(prev => ({ ...prev, ...updates }))
  }

  const updateIndexingConfig = async (updates: Partial<IndexingConfig>) => {
    if (!indexingConfig) return

    try {
      const response = await fetch('/api/config/indexing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tenantId,
          config: { ...indexingConfig, ...updates }
        })
      })

      const data = await response.json()

      if (data.success) {
        setIndexingConfig(data.config)
      } else {
        setError(data.error || 'Failed to update indexing config')
      }
    } catch (err) {
      setError('Failed to update indexing config')
    }
  }

  const updateRerankerConfig = async (updates: any) => {
    if (!rerankerConfig) return

    try {
      const response = await fetch('/api/config/reranker', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tenantId,
          config: { ...rerankerConfig, ...updates }
        })
      })

      const data = await response.json()

      if (data.success) {
        setRerankerConfig(data.config)
      } else {
        setError(data.error || 'Failed to update reranker config')
      }
    } catch (err) {
      setError('Failed to update reranker config')
    }
  }

  const updateBM25Config = async (updates: any) => {
    if (!bm25Config) return

    try {
      const response = await fetch('/api/config/bm25', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tenantId,
          config: { ...bm25Config, ...updates }
        })
      })

      const data = await response.json()

      if (data.success) {
        setBm25Config(data.config)
      } else {
        setError(data.error || 'Failed to update BM25 config')
      }
    } catch (err) {
      setError('Failed to update BM25 config')
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const openUrl = (url: string) => {
    window.open(url, '_blank')
  }

  return (
    <Box sx={{ width: '100%' }}>
      <Typography variant="h4" gutterBottom>
        Knowledge Search
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Tabs value={activeTab} onChange={(_, newValue) => setActiveTab(newValue)} sx={{ mb: 2 }}>
        <Tab icon={<SearchIcon />} label="Search" />
        <Tab icon={<TuneIcon />} label="Search Config" />
        <Tab icon={<SettingsIcon />} label="Indexing Config" />
        <Tab icon={<AnalyticsIcon />} label="Analytics" />
      </Tabs>

      {/* Search Tab */}
      {activeTab === 0 && (
        <Box>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mb: 2 }}>
                <TextField
                  fullWidth
                  label="Search Query"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Enter your search query..."
                  onKeyPress={(e) => e.key === 'Enter' && performSearch()}
                />
                <Button
                  variant="contained"
                  onClick={performSearch}
                  disabled={loading || !searchQuery.trim()}
                  startIcon={loading ? <CircularProgress size={20} /> : <SearchIcon />}
                >
                  {loading ? 'Searching...' : 'Search'}
                </Button>
              </Box>

              <Accordion expanded={expandedFilters} onChange={() => setExpandedFilters(!expandedFilters)}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <FilterIcon sx={{ mr: 1 }} />
                  Advanced Filters
                </AccordionSummary>
                <AccordionDetails>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <FormControl fullWidth>
                        <InputLabel>Ranking Method</InputLabel>
                        <Select
                          value={searchConfig.rankingMethod}
                          onChange={(e) => updateSearchConfig({ rankingMethod: e.target.value as any })}
                        >
                          <MenuItem value="similarity">Similarity</MenuItem>
                          <MenuItem value="hybrid">Hybrid</MenuItem>
                          <MenuItem value="relevance">Relevance</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography gutterBottom>Similarity Threshold</Typography>
                      <Slider
                        value={searchConfig.threshold}
                        onChange={(_, value) => updateSearchConfig({ threshold: value as number })}
                        min={0}
                        max={1}
                        step={0.1}
                        marks={[
                          { value: 0, label: '0' },
                          { value: 0.5, label: '0.5' },
                          { value: 1, label: '1' }
                        ]}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography gutterBottom>Results Limit</Typography>
                      <Slider
                        value={searchConfig.limit}
                        onChange={(_, value) => updateSearchConfig({ limit: value as number })}
                        min={1}
                        max={50}
                        step={1}
                        marks={[
                          { value: 1, label: '1' },
                          { value: 10, label: '10' },
                          { value: 25, label: '25' },
                          { value: 50, label: '50' }
                        ]}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Box>
                        <FormControlLabel
                          control={
                            <Switch
                              checked={searchConfig.boostRecent}
                              onChange={(e) => updateSearchConfig({ boostRecent: e.target.checked })}
                            />
                          }
                          label="Boost Recent Content"
                        />
                        <FormControlLabel
                          control={
                            <Switch
                              checked={searchConfig.groupByUrl}
                              onChange={(e) => updateSearchConfig({ groupByUrl: e.target.checked })}
                            />
                          }
                          label="Group by URL"
                        />
                      </Box>
                    </Grid>
                  </Grid>
                  
                  {/* Reranker Configuration */}
                  <Accordion expanded={expandedReranker} onChange={() => setExpandedReranker(!expandedReranker)} sx={{ mt: 2 }}>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                      <Typography variant="h6">Reranker Configuration</Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                      <Grid container spacing={2}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <FormControlLabel
                            control={
                              <Switch
                                checked={searchConfig.enableReranker || false}
                                onChange={(e) => updateSearchConfig({ enableReranker: e.target.checked })}
                              />
                            }
                            label="Enable Reranker"
                          />
                        </Grid>
                        {searchConfig.enableReranker && rerankerConfig && (
                          <>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              <FormControl fullWidth>
                                <InputLabel>Reranker Method</InputLabel>
                                <Select
                                  value={rerankerConfig.method || 'hybrid-score'}
                                  onChange={(e) => updateRerankerConfig({ method: e.target.value })}
                                  label="Reranker Method"
                                >
                                  <MenuItem value="cross-encoder">Cross-Encoder</MenuItem>
                                  <MenuItem value="bm25-boost">BM25 Boost</MenuItem>
                                  <MenuItem value="hybrid-score">Hybrid Score</MenuItem>
                                  <MenuItem value="custom">Custom Weights</MenuItem>
                                </Select>
                              </FormControl>
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              <Typography gutterBottom>Top K for Reranking: {rerankerConfig.topK || 50}</Typography>
                              <Slider
                                value={rerankerConfig.topK || 50}
                                onChange={(_, value) => updateRerankerConfig({ topK: value as number })}
                                min={10}
                                max={200}
                                step={10}
                                marks={[
                                  { value: 10, label: '10' },
                                  { value: 50, label: '50' },
                                  { value: 100, label: '100' },
                                  { value: 200, label: '200' }
                                ]}
                              />
                            </Grid>
                          </>
                        )}
                      </Grid>
                    </AccordionDetails>
                  </Accordion>
                  
                  {/* BM25 Configuration */}
                  <Accordion expanded={expandedBM25} onChange={() => setExpandedBM25(!expandedBM25)} sx={{ mt: 2 }}>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                      <Typography variant="h6">BM25 Full-Text Search</Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                      <Grid container spacing={2}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <FormControlLabel
                            control={
                              <Switch
                                checked={searchConfig.enableBM25 || false}
                                onChange={(e) => updateSearchConfig({ enableBM25: e.target.checked })}
                              />
                            }
                            label="Enable BM25 Search"
                          />
                        </Grid>
                        {searchConfig.enableBM25 && bm25Config && (
                          <>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              <Typography gutterBottom>BM25 Weight: {searchConfig.bm25Weight || 0.3}</Typography>
                              <Slider
                                value={searchConfig.bm25Weight || 0.3}
                                onChange={(_, value) => updateSearchConfig({ bm25Weight: value as number })}
                                min={0}
                                max={1}
                                step={0.1}
                                marks={[
                                  { value: 0, label: '0' },
                                  { value: 0.3, label: '0.3' },
                                  { value: 0.5, label: '0.5' },
                                  { value: 1, label: '1' }
                                ]}
                              />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              <Typography gutterBottom>K1 Parameter: {bm25Config.k1 || 1.2}</Typography>
                              <Slider
                                value={bm25Config.k1 || 1.2}
                                onChange={(_, value) => updateBM25Config({ k1: value as number })}
                                min={0.5}
                                max={3}
                                step={0.1}
                              />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                              <Typography gutterBottom>B Parameter: {bm25Config.b || 0.75}</Typography>
                              <Slider
                                value={bm25Config.b || 0.75}
                                onChange={(_, value) => updateBM25Config({ b: value as number })}
                                min={0}
                                max={1}
                                step={0.05}
                              />
                            </Grid>
                          </>
                        )}
                      </Grid>
                    </AccordionDetails>
                  </Accordion>
                </AccordionDetails>
              </Accordion>
            </CardContent>
          </Card>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Search Results ({searchResults.length})
                </Typography>
                <List>
                  {searchResults.map((result, index) => (
                    <ListItem key={result.id} divider>
                      <Box sx={{ flex: 1, pr: 8 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1 }}>
                          <Box component="div" sx={{ fontWeight: 500, fontSize: '1rem', lineHeight: 1.5 }}>
                            {result.metadata?.title || `Result ${index + 1}`}
                          </Box>
                          <Chip
                            label={`Score: ${result.score.toFixed(3)}`}
                            size="small"
                            color="primary"
                          />
                          <Chip
                            label={result.provider}
                            size="small"
                            color="secondary"
                          />
                        </Box>
                        <Box component="div" sx={{ fontSize: '0.875rem', color: 'text.secondary', mb: 1, lineHeight: 1.4 }}>
                          {result.content}
                        </Box>
                        <Box component="div" sx={{ fontSize: '0.75rem', color: 'text.secondary', lineHeight: 1.3 }}>
                          {result.url} • {new Date(result.createdAt).toLocaleDateString()}
                        </Box>
                      </Box>
                      <ListItemSecondaryAction>
                        <IconButton
                          onClick={() => copyToClipboard(result.content)}
                          size="small"
                        >
                          <CopyIcon />
                        </IconButton>
                        <IconButton
                          onClick={() => openUrl(result.url)}
                          size="small"
                        >
                          <OpenIcon />
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          )}
        </Box>
      )}

      {/* Search Configuration Tab */}
      {activeTab === 1 && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Search Configuration
            </Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography gutterBottom>Similarity Threshold</Typography>
                <Slider
                  value={searchConfig.threshold}
                  onChange={(_, value) => updateSearchConfig({ threshold: value as number })}
                  min={0}
                  max={1}
                  step={0.1}
                  marks={[
                    { value: 0, label: '0' },
                    { value: 0.5, label: '0.5' },
                    { value: 1, label: '1' }
                  ]}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography gutterBottom>Results Limit</Typography>
                <Slider
                  value={searchConfig.limit}
                  onChange={(_, value) => updateSearchConfig({ limit: value as number })}
                  min={1}
                  max={50}
                  step={1}
                  marks={[
                    { value: 1, label: '1' },
                    { value: 10, label: '10' },
                    { value: 25, label: '25' },
                    { value: 50, label: '50' }
                  ]}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>Ranking Method</InputLabel>
                  <Select
                    value={searchConfig.rankingMethod}
                    onChange={(e) => updateSearchConfig({ rankingMethod: e.target.value as any })}
                  >
                    <MenuItem value="similarity">Similarity Only</MenuItem>
                    <MenuItem value="hybrid">Hybrid (Similarity + Content)</MenuItem>
                    <MenuItem value="relevance">Relevance (Keywords + Similarity)</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Box>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={searchConfig.boostRecent}
                        onChange={(e) => updateSearchConfig({ boostRecent: e.target.checked })}
                      />
                    }
                    label="Boost Recent Content"
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={searchConfig.boostPopular}
                        onChange={(e) => updateSearchConfig({ boostPopular: e.target.checked })}
                      />
                    }
                    label="Boost Popular Content"
                  />
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Indexing Configuration Tab */}
      {activeTab === 2 && indexingConfig && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Indexing Configuration
            </Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography gutterBottom>Chunk Size: {indexingConfig.chunkSize}</Typography>
                <Slider
                  value={indexingConfig.chunkSize}
                  onChange={(_, value) => updateIndexingConfig({ chunkSize: value as number })}
                  min={100}
                  max={7500}
                  step={50}
                  marks={[
                    { value: 100, label: '100' },
                    { value: 500, label: '500' },
                    { value: 1000, label: '1000' },
                    { value: 1500, label: '1500' },
                    { value: 2000, label: '2000' },
                    { value: 5000, label: '5000' },
                    { value: 7500, label: '7500' },
                  ]}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography gutterBottom>Chunk Overlap: {indexingConfig.chunkOverlap}</Typography>
                <Slider
                  value={indexingConfig.chunkOverlap}
                  onChange={(_, value) => updateIndexingConfig({ chunkOverlap: value as number })}
                  min={0}
                  max={1000}
                  step={25}
                  marks={[
                    { value: 0, label: '0' },
                    { value: 100, label: '100' },
                    { value: 200, label: '200' },
                    { value: 300, label: '300' },
                    { value: 500, label: '500' },
                    { value: 750, label: '750' },
                    { value: 1000, label: '1000' }
                  ]}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography gutterBottom>Min Chunk Length: {indexingConfig.minChunkLength}</Typography>
                <Slider
                  value={indexingConfig.minChunkLength}
                  onChange={(_, value) => updateIndexingConfig({ minChunkLength: value as number })}
                  min={10}
                  max={500}
                  step={10}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Typography gutterBottom>Max Chunk Length: {indexingConfig.maxChunkLength}</Typography>
                <Slider
                  value={indexingConfig.maxChunkLength}
                  onChange={(_, value) => updateIndexingConfig({ maxChunkLength: value as number })}
                  min={500}
                  max={7500}
                  step={100}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <Divider sx={{ my: 2 }} />
                <Typography variant="subtitle1" gutterBottom>
                  Content Processing Options
                </Typography>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={indexingConfig.removeHtml}
                          onChange={(e) => updateIndexingConfig({ removeHtml: e.target.checked })}
                        />
                      }
                      label="Remove HTML"
                    />
                    <FormControlLabel
                      control={
                        <Switch
                          checked={indexingConfig.removeMarkdown}
                          onChange={(e) => updateIndexingConfig({ removeMarkdown: e.target.checked })}
                        />
                      }
                      label="Remove Markdown"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={indexingConfig.extractTitle}
                          onChange={(e) => updateIndexingConfig({ extractTitle: e.target.checked })}
                        />
                      }
                      label="Extract Title"
                    />
                    <FormControlLabel
                      control={
                        <Switch
                          checked={indexingConfig.extractKeywords}
                          onChange={(e) => updateIndexingConfig({ extractKeywords: e.target.checked })}
                        />
                      }
                      label="Extract Keywords"
                    />
                  </Grid>
                </Grid>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Analytics Tab */}
      {activeTab === 3 && searchStats && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Search Analytics
            </Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h4" color="primary">
                    {searchStats.totalDocuments}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Documents
                  </Typography>
                </Paper>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h4" color="secondary">
                    {Object.keys(searchStats.documentsByProvider).length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    AI Providers
                  </Typography>
                </Paper>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h4" color="info.main">
                    {Object.keys(searchStats.documentsByWebsite).length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Websites
                  </Typography>
                </Paper>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}
    </Box>
  )
}
