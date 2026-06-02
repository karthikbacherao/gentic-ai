'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import { Alert, Box, Card, CardContent, Chip, CircularProgress, Container, Divider, Grid, List, ListItem, ListItemText, Paper, Typography } from '@mui/material'

type DetailResponse = {
  summary: {
    title: string
    summaryText: string | null
    nodeType: string
    nodeId: string
    regionId: string | null
    tagCount: number
    relatedCount: number
    sourceType: string | null
    sourceRefId: string | null
    piiClass: string | null
  }
  node: Record<string, unknown>
  groupedRelated: Record<string, Array<{ id: string; nodeType: string; title: string; tags: string[]; summarySnippet: string }>>
  rightColumn: {
    sameRegionNodes: Array<{ id: string; nodeType: string; title: string; tags: string[]; summarySnippet: string }>
    nearbyRegions: Array<{ id: string; title: string; tags: string[]; summarySnippet: string }>
  }
}

export default function NodeDetailPage() {
  const params = useParams<{ id: string }>()
  const searchParams = useSearchParams()
  const tenantId = useMemo(() => searchParams.get('tenantId') ?? '', [searchParams])
  const nodeId = params.id
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<DetailResponse | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        setLoading(true)
        const res = await fetch(
          `/api/knowledge-graph/node/${encodeURIComponent(nodeId)}?tenantId=${encodeURIComponent(tenantId)}`,
        )
        const json = await res.json()
        if (!json.success) {
          throw new Error(json.error || 'Failed to load node')
        }
        setData(json as DetailResponse)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load node')
      } finally {
        setLoading(false)
      }
    })()
  }, [tenantId, nodeId])

  return (
    <Container maxWidth="xl" sx={{ py: 3, bgcolor: '#f3f4f6', borderRadius: 2 }}>
      <Typography variant="h4" gutterBottom>
        Node View
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Developer-focused graph node inspection with summary, derived relationships, and raw payloads.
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
            <Paper elevation={0} sx={{ mb: 2, bgcolor: '#eef1f4', border: '1px solid #dde3ea', borderRadius: 2 }}>
            <Card sx={{ bgcolor: 'transparent', boxShadow: 'none' }}>
              <CardContent>
                <Typography variant="h6">{data.summary.nodeId}</Typography>
                <Box sx={{ mt: 1, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Chip label={`type=${data.summary.nodeType}`} />
                  <Chip label={`related=${data.summary.relatedCount}`} />
                  <Chip label={`tags=${data.summary.tagCount}`} />
                  {data.summary.sourceType && <Chip label={`source=${data.summary.sourceType}`} />}
                  {data.summary.piiClass && <Chip label={`pii=${data.summary.piiClass}`} />}
                  {data.summary.regionId && (
                    <Chip
                      label={`region=${data.summary.regionId.slice(0, 8)}`}
                      component={Link}
                      clickable
                      href={`/region/${data.summary.regionId}?tenantId=${encodeURIComponent(tenantId)}`}
                    />
                  )}
                </Box>
              </CardContent>
            </Card>
            </Paper>

            <Paper elevation={0} sx={{ mb: 2, bgcolor: '#eef1f4', border: '1px solid #dde3ea', borderRadius: 2 }}>
              <Card sx={{ bgcolor: 'transparent', boxShadow: 'none' }}>
                <CardContent>
                  <Typography variant="subtitle1">Node Summary</Typography>
                  <Divider sx={{ my: 1 }} />
                  <Typography variant="body2" color="text.secondary">
                    {data.summary.summaryText ?? 'No LLM summary available yet.'}
                  </Typography>
                  {data.summary.sourceRefId && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                      sourceRefId: {data.summary.sourceRefId}
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Paper>

            {Object.entries(data.groupedRelated).map(([group, rows]) => (
              <Paper key={group} elevation={0} sx={{ mb: 2, bgcolor: '#eef1f4', border: '1px solid #dde3ea', borderRadius: 2 }}>
              <Card sx={{ bgcolor: 'transparent', boxShadow: 'none' }}>
                <CardContent>
                  <Typography variant="subtitle1" sx={{ textTransform: 'capitalize' }}>
                    {group}
                  </Typography>
                  <Grid container spacing={1}>
                    {rows.length === 0 && (
                      <Grid size={{ xs: 12 }}>
                        <Typography variant="body2" color="text.secondary">
                          No derived nodes.
                        </Typography>
                      </Grid>
                    )}
                    {rows.map((row) => (
                      <Grid key={row.id} size={{ xs: 12, md: 6 }}>
                        <Card variant="outlined" sx={{ bgcolor: '#fafbfc', borderColor: '#dfe4ea' }}>
                          <CardContent sx={{ py: 1.5 }}>
                            <Typography
                              component={Link}
                              href={`/node/${row.id}?tenantId=${encodeURIComponent(tenantId)}`}
                              variant="subtitle2"
                            >
                              {row.id}
                            </Typography>
                            <Typography variant="caption" sx={{ display: 'block', mb: 0.5 }}>
                              {row.nodeType}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {row.summarySnippet}
                            </Typography>
                          </CardContent>
                        </Card>
                      </Grid>
                    ))}
                  </Grid>
                </CardContent>
              </Card>
              </Paper>
            ))}
          </Grid>

          <Grid size={{ xs: 12, md: 4 }}>
            <Paper elevation={0} sx={{ mb: 2, bgcolor: '#eef1f4', border: '1px solid #dde3ea', borderRadius: 2 }}>
            <Card sx={{ bgcolor: 'transparent', boxShadow: 'none' }}>
              <CardContent>
                <Typography variant="subtitle1">Related Nodes In Same Region</Typography>
                <Divider sx={{ my: 1 }} />
                <List dense>
                  {data.rightColumn.sameRegionNodes.length === 0 && (
                    <ListItem><ListItemText primary="No same-region related nodes." /></ListItem>
                  )}
                  {data.rightColumn.sameRegionNodes.map((node) => (
                    <ListItem
                      key={node.id}
                      component={Link}
                      href={`/node/${node.id}?tenantId=${encodeURIComponent(tenantId)}`}
                    >
                      <ListItemText primary={node.id} secondary={node.summarySnippet} />
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
            </Paper>

            <Paper elevation={0} sx={{ bgcolor: '#eef1f4', border: '1px solid #dde3ea', borderRadius: 2 }}>
            <Card sx={{ bgcolor: 'transparent', boxShadow: 'none' }}>
              <CardContent>
                <Typography variant="subtitle1">Nearby Regions</Typography>
                <Divider sx={{ my: 1 }} />
                <List dense>
                  {data.rightColumn.nearbyRegions.length === 0 && (
                    <ListItem><ListItemText primary="No nearby regions." /></ListItem>
                  )}
                  {data.rightColumn.nearbyRegions.map((region) => (
                    <ListItem
                      key={region.id}
                      component={Link}
                      href={`/region/${region.id}?tenantId=${encodeURIComponent(tenantId)}`}
                    >
                      <ListItemText primary={region.id} secondary={region.summarySnippet} />
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
            </Paper>
          </Grid>
        </Grid>
      )}
    </Container>
  )
}
