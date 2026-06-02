'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Grid,
  List,
  ListItem,
  ListItemText,
  Typography,
} from '@mui/material'

type RegionResponse = {
  region: {
    id: string
    title: string
    summary: string | null
    regionalSummary: string | null
    tags: string[]
  }
  stats: {
    topNodeCount: number
    topicCount: number
  }
  topics: Array<{ tag: string; count: number }>
  topNodes: Array<{
    id: string
    nodeType: string
    title: string
    summary: string | null
    tags: string[]
    score: number
  }>
  topNodesList: Array<{
    id: string
    nodeType: string
    summarySnippet: string
  }>
  nearbyRegions: Array<{ id: string; title: string; tags: string[] }>
}

export default function RegionDetailPage() {
  const params = useParams<{ id: string }>()
  const searchParams = useSearchParams()
  const tenantId = useMemo(() => searchParams.get('tenantId') ?? '', [searchParams])
  const regionId = params.id
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<RegionResponse | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        setLoading(true)
        const res = await fetch(
          `/api/knowledge-graph/region/${encodeURIComponent(regionId)}?tenantId=${encodeURIComponent(tenantId)}`,
        )
        const json = await res.json()
        if (!json.success) {
          throw new Error(json.error || 'Failed to load region')
        }
        setData(json as RegionResponse)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load region')
      } finally {
        setLoading(false)
      }
    })()
  }, [tenantId, regionId])

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Typography variant="h4" gutterBottom>
        Region View
      </Typography>
      {error && <Alert severity="error">{error}</Alert>}
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      )}

      {!loading && data && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 8 }}>
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 1 }}>
                  Regional Summary
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={{ mb: 1 }}>
                  {data.region.regionalSummary ?? data.region.summary ?? 'No regional summary yet.'}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {data.region.tags.map((tag) => (
                    <Chip key={tag} label={tag} size="small" />
                  ))}
                </Box>
              </CardContent>
            </Card>

            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="subtitle1">Summary</Typography>
                <Divider sx={{ my: 1 }} />
                <Typography variant="body2">Top nodes: {data.stats.topNodeCount}</Typography>
                <Typography variant="body2">Topics: {data.stats.topicCount}</Typography>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Typography variant="subtitle1">Top Nodes In Region</Typography>
                <Divider sx={{ my: 1 }} />
                <List dense>
                  {data.topNodesList.map((node) => (
                    <ListItem
                      key={node.id}
                      component={Link}
                      href={`/node/${node.id}?tenantId=${encodeURIComponent(tenantId)}`}
                    >
                      <ListItemText
                        primary={`${node.id} (${node.nodeType})`}
                        secondary={node.summarySnippet}
                      />
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 4 }}>
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="subtitle1">Topics Hosted</Typography>
                <Divider sx={{ my: 1 }} />
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {data.topics.map((topic) => (
                    <Chip
                      key={topic.tag}
                      label={`${topic.tag} (${topic.count})`}
                      size="small"
                      clickable
                      component={Link}
                      href={`/knowledge-graph?tenantId=${encodeURIComponent(tenantId)}`}
                    />
                  ))}
                </Box>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Typography variant="subtitle1">Nearby Regions</Typography>
                <Divider sx={{ my: 1 }} />
                <List dense>
                  {data.nearbyRegions.map((region) => (
                    <ListItem
                      key={region.id}
                      component={Link}
                      href={`/region/${region.id}?tenantId=${encodeURIComponent(tenantId)}`}
                    >
                      <ListItemText primary={region.title} secondary={region.tags.slice(0, 3).join(', ')} />
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}
    </Container>
  )
}
