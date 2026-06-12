'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Divider,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material'

type QueryResult = {
  sourceChunkId: string
  sourceDocumentId: string
  fileName: string
  chunkIndex: number
  score: number
  content: string
  nodeId: string | null
}

type OverviewPayload = {
  stats: Record<string, number>
  topTopics: Array<{ tag: string; count: number }>
  regions: Array<{ id: string; title: string; summary: string | null; tags: string[] }>
}

export default function KnowledgeGraphDashboardPage() {
  const [tab, setTab] = useState(0)
  const [tenantId, setTenantId] = useState('')
  const [tenants, setTenants] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loadingTenants, setLoadingTenants] = useState(true)

  const [websiteUrl, setWebsiteUrl] = useState('')
  const [websiteUserId, setWebsiteUserId] = useState('dev-user')
  const [crawlMode, setCrawlMode] = useState<'BASIC' | 'SITEMAP' | 'FULL_SITE'>('BASIC')
  const [maxPages, setMaxPages] = useState(20)
  const [ingestionBusy, setIngestionBusy] = useState(false)
  const [ingestionMsg, setIngestionMsg] = useState<string | null>(null)

  const [fileUserId, setFileUserId] = useState('dev-user')
  const [queryUserId, setQueryUserId] = useState('dev-user')
  const [collectionKey, setCollectionKey] = useState('uploads')
  const [collectionName, setCollectionName] = useState('File Uploads')
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])

  const [queryText, setQueryText] = useState('')
  const [queryBusy, setQueryBusy] = useState(false)
  const [queryResults, setQueryResults] = useState<QueryResult[]>([])

  const [overviewBusy, setOverviewBusy] = useState(false)
  const [overview, setOverview] = useState<OverviewPayload | null>(null)

  const [configBusy, setConfigBusy] = useState(false)
  const [reconstructMsg, setReconstructMsg] = useState<string | null>(null)

  const [chunkTokens, setChunkTokens] = useState(512)
  const [overlapTokens, setOverlapTokens] = useState(64)
  const [chunkConfigSource, setChunkConfigSource] = useState<'defaults' | 'env' | 'settings'>('defaults')
  const [chunkConfigBusy, setChunkConfigBusy] = useState(false)
  const [chunkConfigMsg, setChunkConfigMsg] = useState<string | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        setLoadingTenants(true)
        const res = await fetch('/api/knowledge-graph/tenants')
        const json = await res.json()
        if (!json.success) {
          throw new Error(json.error || 'Failed to load tenants')
        }
        const ids = json.tenants as string[]
        setTenants(ids)
        if (ids.length > 0) {
          setTenantId(ids[0] ?? '')
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load tenants')
      } finally {
        setLoadingTenants(false)
      }
    })()
  }, [])

  const canUseTenant = useMemo(() => tenantId.trim().length > 0, [tenantId])

  async function handleAddWebsite(): Promise<void> {
    if (!canUseTenant || !websiteUrl.trim()) return
    try {
      setIngestionBusy(true)
      setError(null)
      setIngestionMsg(null)

      const sourceBindingRecordId = new URL(websiteUrl).hostname
      const bindingRes = await fetch('/api/source-bindings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          userId: websiteUserId || 'admin',
          sourceType: 'WEBSITE_URL',
          recordId: sourceBindingRecordId,
          sourceId: sourceBindingRecordId,
          canonicalUrl: websiteUrl,
          collectionKey: 'website',
          collectionName: 'Website Sources',
          crawlMode,
          maxPages,
        }),
      })
      const bindingJson = await bindingRes.json()
      if (!bindingJson.success) {
        throw new Error(bindingJson.error || 'Failed to add source binding')
      }

      const crawlRes = await fetch('/api/ingest/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          userId: websiteUserId || 'admin',
          siteRootUrl: websiteUrl,
          crawlMode,
          maxPages,
          sourceBindingId: bindingJson.binding.id,
          startWm: true,
        }),
      })
      const crawlJson = await crawlRes.json()
      if (!crawlJson.success) {
        throw new Error(crawlJson.error || 'Failed to start crawl')
      }

      const advance = crawlJson.advance as
        | {
            stage?: string
            discoveredCount?: number
            pagesQueued?: number
          }
        | null
        | undefined

      if (advance?.stage === 'ingesting_pages' || advance?.stage === 'fan_out_complete') {
        setIngestionMsg(
          `Website added. Discovered ${advance.discoveredCount ?? 0} page(s), ` +
            `queued ${advance.pagesQueued ?? 0} ingest job(s) (crawl: ${crawlJson.job.id}).`,
        )
      } else if (advance?.discoveredCount != null && advance.discoveredCount > 0) {
        setIngestionMsg(
          `Website added. Discovered ${advance.discoveredCount} page(s); ` +
            `fan-out stage: ${advance.stage ?? 'pending'} (crawl: ${crawlJson.job.id}).`,
        )
      } else {
        setIngestionMsg(
          `Website crawl started (job: ${crawlJson.job.id}). ` +
            (advance?.stage
              ? `Pipeline stage: ${advance.stage}.`
              : 'Discovery and page fan-out will run on knowledge-source.'),
        )
      }
      setWebsiteUrl('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to add website')
    } finally {
      setIngestionBusy(false)
    }
  }

  async function handleUploadFiles(): Promise<void> {
    if (!canUseTenant || selectedFiles.length === 0) return
    try {
      setIngestionBusy(true)
      setError(null)
      setIngestionMsg(null)
      let uploaded = 0
      let workflowsStarted = 0
      const workflowWarnings: string[] = []
      const workflowNotes: string[] = []

      const workflowStartFailureReason = (wfJson: Record<string, unknown>): string => {
        switch (wfJson.reason) {
          case 'wm_not_configured':
            return 'set WORKFLOW_MANAGER_BASE_URL (or KNOWLEDGE_INGEST_WM_BASE_URL) on knowledge-source'
          case 'wm_start_timeout':
            return 'workflow manager start timed out — check WM is running on :3020'
          case 'wm_start_failed':
            return typeof wfJson.error === 'string'
              ? wfJson.error
              : 'workflow manager did not return an instance id'
          default:
            return typeof wfJson.error === 'string' ? wfJson.error : 'workflow start failed'
        }
      }

      for (const file of selectedFiles) {
        const form = new FormData()
        form.append('file', file)
        form.append('tenantId', tenantId)
        form.append('userId', fileUserId || 'dev-user')
        form.append('collectionKey', collectionKey || 'uploads')
        form.append('collectionName', collectionName || 'File Uploads')
        const res = await fetch('/api/ingest/uploads', { method: 'POST', body: form })
        const json = await res.json()
        if (!json.success) {
          throw new Error(`${file.name}: ${json.error || 'upload failed'}`)
        }
        uploaded += 1

        const ingestJobId = json.ingestJob?.id as string | undefined
        if (!ingestJobId) {
          workflowWarnings.push(`${file.name}: upload ok but no ingest job id returned`)
          continue
        }

        const wfRes = await fetch(
          `/api/ingest/jobs/${encodeURIComponent(ingestJobId)}/workflow?tenantId=${encodeURIComponent(tenantId)}`,
          { method: 'POST' },
        )
        const wfJson = await wfRes.json()
        if (wfJson.success && wfJson.started) {
          workflowsStarted += 1
          if (wfJson.recovered) {
            workflowNotes.push(
              `${file.name}: workflow linked after WM response delay (instance ${wfJson.wmInstanceId ?? 'ok'})`,
            )
          } else if (wfJson.hollowRecovery) {
            workflowNotes.push(
              `${file.name}: restarted workflow because prior WM completion had no corpus rows`,
            )
          } else if (wfJson.deduped) {
            workflowNotes.push(`${file.name}: reused existing workflow instance for this job`)
          }
        } else {
          workflowWarnings.push(
            `${file.name}: stored in Supabase but ingest workflow did not start (${workflowStartFailureReason(wfJson)})`,
          )
        }
      }

      if (workflowWarnings.length > 0) {
        setError(workflowWarnings.join(' | '))
      }

      const noteSuffix =
        workflowNotes.length > 0 ? ` ${workflowNotes.join(' | ')}` : ''

      setIngestionMsg(
        `Uploaded ${uploaded} file(s). Started ingest workflow for ${workflowsStarted}. ` +
          (workflowsStarted < uploaded
            ? 'Run agent-runtime (or POST /api/ingest/jobs/:id/workflow) to create chunks/embeddings.'
            : 'Chunks/embeddings are created as WM steps complete.') +
          noteSuffix,
      )
      setSelectedFiles([])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to upload files')
    } finally {
      setIngestionBusy(false)
    }
  }

  async function handleGraphQuery(): Promise<void> {
    if (!canUseTenant || !queryText.trim()) return
    try {
      setQueryBusy(true)
      setError(null)
      const res = await fetch('/api/knowledge-graph/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          userId: queryUserId || 'dev-user',
          query: queryText,
          topK: 8,
        }),
      })
      const json = await res.json()
      if (!json.success) {
        throw new Error(json.error || 'Query failed')
      }
      setQueryResults(json.results as QueryResult[])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Query failed')
    } finally {
      setQueryBusy(false)
    }
  }

  async function loadOverview(): Promise<void> {
    if (!canUseTenant) return
    try {
      setOverviewBusy(true)
      setError(null)
      const res = await fetch(`/api/knowledge-graph/overview?tenantId=${encodeURIComponent(tenantId)}`)
      const json = await res.json()
      if (!json.success) {
        throw new Error(json.error || 'Failed to load overview')
      }
      setOverview({
        stats: json.stats,
        topTopics: json.topTopics,
        regions: json.regions,
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load overview')
    } finally {
      setOverviewBusy(false)
    }
  }

  async function loadChunkConfig(): Promise<void> {
    if (!canUseTenant) return
    try {
      setChunkConfigBusy(true)
      setError(null)
      setChunkConfigMsg(null)
      const res = await fetch(
        `/api/knowledge-graph/chunk-config?tenantId=${encodeURIComponent(tenantId)}`,
      )
      const json = await res.json()
      if (!json.success) {
        throw new Error(json.error || 'Failed to load chunk config')
      }
      setChunkTokens(json.config.chunkTokens)
      setOverlapTokens(json.config.overlapTokens)
      setChunkConfigSource(json.config.source)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load chunk config')
    } finally {
      setChunkConfigBusy(false)
    }
  }

  async function handleSaveChunkConfig(): Promise<void> {
    if (!canUseTenant) return
    try {
      setChunkConfigBusy(true)
      setError(null)
      setChunkConfigMsg(null)
      const res = await fetch('/api/knowledge-graph/chunk-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          chunkTokens,
          overlapTokens,
        }),
      })
      const json = await res.json()
      if (!json.success) {
        throw new Error(json.error || 'Failed to save chunk config')
      }
      setChunkTokens(json.config.chunkTokens)
      setOverlapTokens(json.config.overlapTokens)
      setChunkConfigSource(json.config.source)
      setChunkConfigMsg('Chunk configuration saved. Applies to new ingest load steps.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save chunk config')
    } finally {
      setChunkConfigBusy(false)
    }
  }

  async function handleReconstruct(): Promise<void> {
    if (!canUseTenant) return
    try {
      setConfigBusy(true)
      setError(null)
      setReconstructMsg(null)
      const res = await fetch('/api/ingest/graph/reconstruct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          userId: websiteUserId || 'admin',
          force: true,
        }),
      })
      const json = await res.json()
      if (!json.success) {
        throw new Error(json.error || 'Reconstruct failed')
      }
      setReconstructMsg(
        `Reconstruct done. documentsProcessed=${json.documentsProcessed}, pipelineRuns=${json.pipelineRuns}.`,
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Reconstruct failed')
    } finally {
      setConfigBusy(false)
    }
  }

  useEffect(() => {
    if (tab === 2 && canUseTenant) {
      void loadOverview()
    }
  }, [tab, canUseTenant, tenantId])

  useEffect(() => {
    if (tab === 3 && canUseTenant) {
      void loadChunkConfig()
    }
  }, [tab, canUseTenant, tenantId])

  return (
    <Container maxWidth="xl" sx={{ py: 4, bgcolor: '#f3f4f6', borderRadius: 2 }}>
      <Typography variant="h4" gutterBottom>
        Knowledge Graph Admin Dashboard
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Tenant-aware administration for ingestion, graph query, region views, and configuration.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Paper elevation={0} sx={{ mb: 3, bgcolor: '#eef1f4', border: '1px solid #dde3ea', borderRadius: 2 }}>
      <Card sx={{ bgcolor: 'transparent', boxShadow: 'none' }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid size={{ xs: 12, md: 4 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Tenant</InputLabel>
                <Select
                  value={tenantId}
                  label="Tenant"
                  onChange={(e) => setTenantId(e.target.value)}
                  disabled={loadingTenants}
                >
                  {tenants.map((id) => (
                    <MenuItem key={id} value={id}>
                      {id}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, md: 8 }}>
              {loadingTenants ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CircularProgress size={18} />
                  <Typography variant="body2">Loading tenants...</Typography>
                </Box>
              ) : (
                <Chip label={`${tenants.length} known tenant(s)`} color="primary" variant="outlined" />
              )}
            </Grid>
          </Grid>
        </CardContent>
      </Card>
      </Paper>

      <Tabs value={tab} onChange={(_, value) => setTab(value)} sx={{ mb: 3 }}>
        <Tab label="Ingestion" />
        <Tab label="Knowledge Graph" />
        <Tab label="Tenant Knowledge" />
        <Tab label="Configuration" />
      </Tabs>

      {tab === 0 && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Paper elevation={0} sx={{ bgcolor: '#eef1f4', border: '1px solid #dde3ea', borderRadius: 2 }}>
            <Card sx={{ bgcolor: 'transparent', boxShadow: 'none' }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Add Website Source
                </Typography>
                <TextField
                  label="Website URL"
                  fullWidth
                  size="small"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  sx={{ mb: 2 }}
                />
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Admin User ID"
                      fullWidth
                      size="small"
                      value={websiteUserId}
                      onChange={(e) => setWebsiteUserId(e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Crawl Mode</InputLabel>
                      <Select
                        label="Crawl Mode"
                        value={crawlMode}
                        onChange={(e) => setCrawlMode(e.target.value as 'BASIC' | 'SITEMAP' | 'FULL_SITE')}
                      >
                        <MenuItem value="BASIC">BASIC</MenuItem>
                        <MenuItem value="SITEMAP">SITEMAP</MenuItem>
                        <MenuItem value="FULL_SITE">FULL_SITE</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 3 }}>
                    <TextField
                      label="Max Pages"
                      fullWidth
                      size="small"
                      type="number"
                      value={maxPages}
                      onChange={(e) => setMaxPages(Number(e.target.value || 20))}
                    />
                  </Grid>
                </Grid>
                <Button
                  variant="contained"
                  sx={{ mt: 2 }}
                  onClick={() => void handleAddWebsite()}
                  disabled={!canUseTenant || ingestionBusy || !websiteUrl.trim()}
                >
                  {ingestionBusy ? 'Submitting...' : 'Add Website + Start Crawl'}
                </Button>
              </CardContent>
            </Card>
            </Paper>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <Paper elevation={0} sx={{ bgcolor: '#eef1f4', border: '1px solid #dde3ea', borderRadius: 2 }}>
            <Card sx={{ bgcolor: 'transparent', boxShadow: 'none' }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Add Multiple Files
                </Typography>
                <TextField
                  label="Admin User ID"
                  fullWidth
                  size="small"
                  value={fileUserId}
                  onChange={(e) => setFileUserId(e.target.value)}
                  sx={{ mb: 2 }}
                />
                <Grid container spacing={2} sx={{ mb: 2 }}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Collection Key"
                      fullWidth
                      size="small"
                      value={collectionKey}
                      onChange={(e) => setCollectionKey(e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Collection Name"
                      fullWidth
                      size="small"
                      value={collectionName}
                      onChange={(e) => setCollectionName(e.target.value)}
                    />
                  </Grid>
                </Grid>
                <Button variant="outlined" component="label">
                  Select Files
                  <input
                    hidden
                    type="file"
                    multiple
                    onChange={(e) => setSelectedFiles(Array.from(e.target.files ?? []))}
                  />
                </Button>
                <Typography variant="body2" sx={{ mt: 1 }}>
                  {selectedFiles.length} file(s) selected
                </Typography>
                <Button
                  variant="contained"
                  sx={{ mt: 2 }}
                  onClick={() => void handleUploadFiles()}
                  disabled={!canUseTenant || ingestionBusy || selectedFiles.length === 0}
                >
                  {ingestionBusy ? 'Uploading...' : 'Upload Files'}
                </Button>
              </CardContent>
            </Card>
            </Paper>
          </Grid>

          {ingestionMsg && (
            <Grid size={{ xs: 12 }}>
              <Alert severity="success">{ingestionMsg}</Alert>
            </Grid>
          )}
        </Grid>
      )}

      {tab === 1 && (
        <Paper elevation={0} sx={{ bgcolor: '#eef1f4', border: '1px solid #dde3ea', borderRadius: 2 }}>
        <Card sx={{ bgcolor: 'transparent', boxShadow: 'none' }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Knowledge Graph Query
            </Typography>
            <TextField
              size="small"
              label="Query User ID"
              value={queryUserId}
              onChange={(e) => setQueryUserId(e.target.value)}
              sx={{ mb: 2, maxWidth: 360 }}
            />
            <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
              <TextField
                fullWidth
                size="small"
                label="Query"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
              />
              <Button
                variant="contained"
                onClick={() => void handleGraphQuery()}
                disabled={!canUseTenant || queryBusy || !queryText.trim()}
              >
                {queryBusy ? 'Querying...' : 'Run Query'}
              </Button>
            </Box>
            <Divider sx={{ mb: 2 }} />
            {queryResults.map((result) => (
              <Card
                key={`${result.sourceChunkId}:${result.chunkIndex}`}
                variant="outlined"
                sx={{ mb: 1.5, bgcolor: '#fafbfc', borderColor: '#dfe4ea' }}
              >
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="subtitle2">{result.fileName}</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        chunk={result.chunkIndex} score={result.score.toFixed(3)}
                      </Typography>
                      <Typography variant="body2">{result.content.slice(0, 240)}...</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      {result.nodeId ? (
                        <Button
                          component={Link}
                          href={`/node/${result.nodeId}?tenantId=${encodeURIComponent(tenantId)}`}
                          variant="outlined"
                        >
                          Open Node
                        </Button>
                      ) : (
                        <Chip label="No graph node mapping" />
                      )}
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            ))}
            {queryResults.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                No query results yet.
              </Typography>
            )}
          </CardContent>
        </Card>
        </Paper>
      )}

      {tab === 2 && (
        <Paper elevation={0} sx={{ bgcolor: '#eef1f4', border: '1px solid #dde3ea', borderRadius: 2 }}>
        <Card sx={{ bgcolor: 'transparent', boxShadow: 'none' }}>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">Tenant Knowledge View</Typography>
              <Button variant="outlined" onClick={() => void loadOverview()} disabled={!canUseTenant || overviewBusy}>
                {overviewBusy ? 'Refreshing...' : 'Refresh'}
              </Button>
            </Box>
            {!overview ? (
              <Typography variant="body2" color="text.secondary">
                Load a tenant overview to inspect graph state.
              </Typography>
            ) : (
              <>
                <Grid container spacing={2} sx={{ mb: 2 }}>
                  {Object.entries(overview.stats).map(([key, value]) => (
                    <Grid key={key} size={{ xs: 6, md: 3 }}>
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="subtitle2">{key}</Typography>
                          <Typography variant="h6">{value}</Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>

                <Typography variant="subtitle1" sx={{ mb: 1 }}>
                  Regions
                </Typography>
                <Grid container spacing={1} sx={{ mb: 2 }}>
                  {overview.regions.length === 0 && (
                    <Grid size={{ xs: 12 }}>
                      <Alert severity="info">No regions found yet for this tenant. Run ingestion and graph processing first.</Alert>
                    </Grid>
                  )}
                  {overview.regions.slice(0, 8).map((region) => (
                    <Grid key={region.id} size={{ xs: 12, md: 6 }}>
                      <Card variant="outlined" sx={{ bgcolor: '#fafbfc', borderColor: '#dfe4ea' }}>
                        <CardContent>
                          <Typography variant="subtitle2">{region.title}</Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                            {region.summary ?? 'No summary'}
                          </Typography>
                          <Button
                            size="small"
                            component={Link}
                            href={`/region/${region.id}?tenantId=${encodeURIComponent(tenantId)}`}
                          >
                            Open Region
                          </Button>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>

                <Typography variant="subtitle1" sx={{ mb: 1 }}>
                  Top Topics
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {overview.topTopics.map((topic) => (
                    <Chip key={topic.tag} label={`${topic.tag} (${topic.count})`} />
                  ))}
                </Box>
              </>
            )}
          </CardContent>
        </Card>
        </Paper>
      )}

      {tab === 3 && (
        <Paper elevation={0} sx={{ bgcolor: '#eef1f4', border: '1px solid #dde3ea', borderRadius: 2 }}>
        <Card sx={{ bgcolor: 'transparent', boxShadow: 'none' }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Tenant Configuration
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Configure ingestion chunking and run operational graph tasks for the selected tenant.
            </Typography>

            <Typography variant="subtitle1" gutterBottom sx={{ mt: 1 }}>
              Chunking
            </Typography>
            <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Typography variant="body2" color="text.secondary">
                Fixed-token windows used during ingest load. Effective source:
              </Typography>
              <Chip size="small" label={chunkConfigSource} />
            </Box>
            <Grid container spacing={2} sx={{ mb: 2, maxWidth: 640 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Chunk size (tokens)"
                  type="number"
                  value={chunkTokens}
                  onChange={(e) => setChunkTokens(Number(e.target.value))}
                  inputProps={{ min: 64, max: 8192, step: 64 }}
                  helperText={`~${chunkTokens * 4} characters per chunk`}
                  disabled={chunkConfigBusy}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Overlap (tokens)"
                  type="number"
                  value={overlapTokens}
                  onChange={(e) => setOverlapTokens(Number(e.target.value))}
                  inputProps={{ min: 0, max: Math.max(0, chunkTokens - 1), step: 8 }}
                  helperText={`~${overlapTokens * 4} character overlap`}
                  disabled={chunkConfigBusy}
                />
              </Grid>
            </Grid>
            <Button
              variant="outlined"
              onClick={() => void handleSaveChunkConfig()}
              disabled={!canUseTenant || chunkConfigBusy || overlapTokens >= chunkTokens}
              sx={{ mb: 3 }}
            >
              {chunkConfigBusy ? 'Saving...' : 'Save Chunk Configuration'}
            </Button>
            {chunkConfigMsg && <Alert severity="success" sx={{ mb: 3 }}>{chunkConfigMsg}</Alert>}

            <Divider sx={{ my: 2 }} />

            <Typography variant="subtitle1" gutterBottom>
              Graph Operations
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Rebuild tenant graph structures from indexed source documents.
            </Typography>
            <Button
              variant="contained"
              onClick={() => void handleReconstruct()}
              disabled={!canUseTenant || configBusy}
            >
              {configBusy ? 'Running...' : 'Reconstruct Tenant Graph'}
            </Button>
            {reconstructMsg && <Alert severity="success" sx={{ mt: 2 }}>{reconstructMsg}</Alert>}
          </CardContent>
        </Card>
        </Paper>
      )}
    </Container>
  )
}
