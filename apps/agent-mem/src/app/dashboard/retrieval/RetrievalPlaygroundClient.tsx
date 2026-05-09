'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { DASHBOARD_SESSION_KEYS, readDashboardSession, writeDashboardSession } from '@/lib/dashboard-storage';

type QueryMode = 'keyed' | 'graph' | 'qna' | 'graph_semantic';

type SpaceCatalog = { enforceSpaceAllowlist: boolean; spaces: string[] };

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/gi;

function extractUuids(block: string): string[] {
  return [...new Set((block.match(UUID_RE) ?? []).map((s) => s.toLowerCase()))];
}

function parseEmbeddingJson(raw: string): number[] | null {
  const t = raw.trim();
  if (!t) return null;
  let v: unknown;
  try {
    v = JSON.parse(t);
  } catch {
    return null;
  }
  if (!Array.isArray(v) || v.length < 2) return null;
  const out: number[] = [];
  for (const x of v) {
    if (typeof x !== 'number' || !Number.isFinite(x)) return null;
    out.push(x);
  }
  return out;
}

export default function RetrievalPlaygroundClient() {
  const [token, setToken] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [userId, setUserId] = useState('');
  const [spaceName, setSpaceName] = useState('session:short-term');
  const [mode, setMode] = useState<QueryMode>('keyed');
  const [limit, setLimit] = useState('50');
  const [tagsCsv, setTagsCsv] = useState('');
  const [qnaQuery, setQnaQuery] = useState('');
  const [qnaEmbeddingJson, setQnaEmbeddingJson] = useState('');
  const [qnaSemanticWeight, setQnaSemanticWeight] = useState('');
  const [seedBlock, setSeedBlock] = useState('');
  const [depth, setDepth] = useState('2');
  const [maxFanout, setMaxFanout] = useState('20');
  const [rankWeightsJson, setRankWeightsJson] = useState('');

  const [lookupNodeId, setLookupNodeId] = useState('');

  useEffect(() => {
    setToken(readDashboardSession(DASHBOARD_SESSION_KEYS.token));
    setTenantId(readDashboardSession(DASHBOARD_SESSION_KEYS.tenantId));
    setUserId(readDashboardSession(DASHBOARD_SESSION_KEYS.userId));
    const savedSpace = readDashboardSession(DASHBOARD_SESSION_KEYS.spaceName);
    if (savedSpace.trim()) setSpaceName(savedSpace);
    const savedNode = readDashboardSession(DASHBOARD_SESSION_KEYS.nodeLookupId);
    if (savedNode.trim()) setLookupNodeId(savedNode);
  }, []);

  const [loadingQuery, setLoadingQuery] = useState(false);
  const [loadingNode, setLoadingNode] = useState(false);
  const [spaceCatalog, setSpaceCatalog] = useState<SpaceCatalog | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nodeError, setNodeError] = useState<string | null>(null);
  const [payloadText, setPayloadText] = useState('');
  const [nodePayloadText, setNodePayloadText] = useState('');

  const parsedQnaEmbedding = useMemo(
    () => parseEmbeddingJson(qnaEmbeddingJson),
    [qnaEmbeddingJson]
  );

  const canRun = useMemo(
    () =>
      Boolean(token.trim() && tenantId.trim() && userId.trim() && spaceName.trim()) &&
      !(
        (mode === 'qna' || mode === 'graph_semantic') &&
        !qnaQuery.trim() &&
        !parsedQnaEmbedding
      ) &&
      !(mode === 'graph' && extractUuids(seedBlock).length === 0),
    [mode, parsedQnaEmbedding, qnaQuery, seedBlock, spaceName, tenantId, token, userId]
  );

  const persistCore = useCallback(() => {
    writeDashboardSession(DASHBOARD_SESSION_KEYS.token, token.trim());
    writeDashboardSession(DASHBOARD_SESSION_KEYS.tenantId, tenantId.trim());
    writeDashboardSession(DASHBOARD_SESSION_KEYS.userId, userId.trim());
    writeDashboardSession(DASHBOARD_SESSION_KEYS.spaceName, spaceName.trim());
  }, [spaceName, tenantId, token, userId]);

  const fetchSpaceCatalog = useCallback(async () => {
    if (!token.trim() || !tenantId.trim()) return;
    setCatalogError(null);
    setLoadingCatalog(true);
    try {
      const res = await fetch('/api/mem/spaces', {
        headers: {
          Authorization: `Bearer ${token.trim()}`,
          'X-Tenant-Id': tenantId.trim(),
        },
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setCatalogError(
          typeof data === 'object' && data && 'error' in data ? JSON.stringify(data) : res.statusText
        );
        setSpaceCatalog(null);
        return;
      }
      if (
        data &&
        typeof data === 'object' &&
        data !== null &&
        'spaces' in data &&
        Array.isArray((data as SpaceCatalog).spaces) &&
        'enforceSpaceAllowlist' in data
      ) {
        setSpaceCatalog(data as SpaceCatalog);
      }
    } catch {
      setCatalogError('Network error');
    } finally {
      setLoadingCatalog(false);
    }
  }, [tenantId, token]);

  useEffect(() => {
    if (token.trim() && tenantId.trim()) {
      void fetchSpaceCatalog();
    }
  }, [fetchSpaceCatalog, tenantId, token]);

  const runQuery = useCallback(async () => {
    setError(null);
    setPayloadText('');
    setLoadingQuery(true);
    persistCore();

    let rankWeights: Record<string, number> | undefined;
    if (rankWeightsJson.trim()) {
      try {
        const raw: unknown = JSON.parse(rankWeightsJson);
        if (!raw || typeof raw !== 'object') throw new Error('rankWeights must be an object');
        rankWeights = {};
        for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
          if (typeof v === 'number' && Number.isFinite(v)) rankWeights[k] = v;
        }
      } catch {
        setError('Invalid rankWeights JSON');
        setLoadingQuery(false);
        return;
      }
    }

    const limitNum = Math.min(500, Math.max(1, parseInt(limit, 10) || 50));

    const body: Record<string, unknown> = {
      mode,
      userId: userId.trim(),
      spaceName: spaceName.trim(),
      limit: limitNum,
    };

    const tags = tagsCsv
      .split(/[\n,]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (tags.length > 0) body.tagsFilter = tags;
    if (rankWeights && Object.keys(rankWeights).length > 0) body.rankWeights = rankWeights;

    if (mode === 'qna' || mode === 'graph_semantic') {
      if (qnaQuery.trim()) body.query = qnaQuery.trim();
      if (qnaEmbeddingJson.trim()) {
        const emb = parseEmbeddingJson(qnaEmbeddingJson);
        if (!emb) {
          setError('Invalid queryEmbedding JSON (need finite number array length >= 2)');
          setLoadingQuery(false);
          return;
        }
        body.queryEmbedding = emb;
      }
      const w = qnaSemanticWeight.trim();
      if (w) {
        const n = Number(w);
        if (!Number.isFinite(n) || n < 0 || n > 1) {
          setError('semanticWeight must be between 0 and 1');
          setLoadingQuery(false);
          return;
        }
        body.semanticWeight = n;
      }
    }
    if (mode === 'graph') {
      body.seedNodeIds = extractUuids(seedBlock);
      body.depth = Math.min(6, Math.max(1, parseInt(depth, 10) || 2));
      body.maxFanoutPerHop = Math.min(50, Math.max(1, parseInt(maxFanout, 10) || 20));
    }
    if (mode === 'graph_semantic') {
      body.depth = Math.min(6, Math.max(1, parseInt(depth, 10) || 2));
      body.maxFanoutPerHop = Math.min(50, Math.max(1, parseInt(maxFanout, 10) || 20));
    }

    try {
      const res = await fetch('/api/mem/query', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token.trim()}`,
          'X-Tenant-Id': tenantId.trim(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      const data: unknown = await res.json().catch(() => null);
      setPayloadText(JSON.stringify(data, null, 2));
      if (!res.ok) setError(typeof data === 'object' && data && 'error' in data ? JSON.stringify(data) : res.statusText);
    } catch {
      setError('Network error');
    } finally {
      setLoadingQuery(false);
    }
  }, [
    persistCore,
    depth,
    maxFanout,
    mode,
    qnaEmbeddingJson,
    qnaSemanticWeight,
    qnaQuery,
    rankWeightsJson,
    seedBlock,
    spaceName,
    tagsCsv,
    limit,
    tenantId,
    token,
    userId,
  ]);

  const canFetchNode = useMemo(
    () => Boolean(token.trim() && tenantId.trim() && lookupNodeId.trim()),
    [lookupNodeId, tenantId, token]
  );

  const fetchNode = useCallback(async () => {
    setNodeError(null);
    setNodePayloadText('');
    setLoadingNode(true);
    writeDashboardSession(DASHBOARD_SESSION_KEYS.token, token.trim());
    writeDashboardSession(DASHBOARD_SESSION_KEYS.tenantId, tenantId.trim());
    writeDashboardSession(DASHBOARD_SESSION_KEYS.userId, userId.trim());
    writeDashboardSession(DASHBOARD_SESSION_KEYS.spaceName, spaceName.trim());
    writeDashboardSession(DASHBOARD_SESSION_KEYS.nodeLookupId, lookupNodeId.trim());

    const id = encodeURIComponent(lookupNodeId.trim());
    try {
      const res = await fetch(`/api/mem/node/${id}`, {
        headers: {
          Authorization: `Bearer ${token.trim()}`,
          'X-Tenant-Id': tenantId.trim(),
        },
      });
      const data: unknown = await res.json().catch(() => null);
      setNodePayloadText(JSON.stringify(data, null, 2));
      if (!res.ok) {
        setNodeError(
          typeof data === 'object' && data && 'error' in data ? JSON.stringify(data) : res.statusText
        );
      }
    } catch {
      setNodeError('Network error');
    } finally {
      setLoadingNode(false);
    }
  }, [lookupNodeId, spaceName, tenantId, token, userId]);

  return (
    <Box sx={{ py: 2, px: 2, maxWidth: 1100, mx: 'auto' }}>
      <Typography variant="h5" gutterBottom>
        Retrieval playground
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Calls <code>POST /api/mem/query</code>. Space names: <code>GET /api/mem/spaces</code> (same auth). Phase 1: keyed, lexical or
        embedding-blend <code>qna</code> (client may supply <code>queryEmbedding</code>; service can derive it; nodes may store{' '}
        <code>content.attributes.memEmbedding</code>), semantic seed + graph planner (<code>graph_semantic</code>), or plain graph expansion.
      </Typography>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Stack spacing={2}>
          <TextField
            label="Bearer token"
            type="password"
            fullWidth
            autoComplete="off"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField label="X-Tenant-Id" fullWidth value={tenantId} onChange={(e) => setTenantId(e.target.value)} />
            <TextField label="userId" fullWidth required value={userId} onChange={(e) => setUserId(e.target.value)} />
          </Stack>
          <Stack spacing={1}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'flex-start' }}>
              <TextField
                label="spaceName"
                fullWidth
                value={spaceName}
                onChange={(e) => setSpaceName(e.target.value)}
                helperText={
                  spaceCatalog
                    ? `${spaceCatalog.enforceSpaceAllowlist ? 'Allowlist enforced on server.' : 'CMS hints only (enforcement off).'}`
                    : 'Loading catalog when token + tenant are set…'
                }
              />
              <Button
                variant="outlined"
                disabled={loadingCatalog || !token.trim() || !tenantId.trim()}
                onClick={() => fetchSpaceCatalog()}
                sx={{ flexShrink: 0, mt: { xs: 0, sm: 0.5 } }}
              >
                {loadingCatalog ? '…' : 'Reload spaces'}
              </Button>
            </Stack>
            {spaceCatalog ? (
              <Typography variant="caption" color="text.secondary" sx={{ wordBreak: 'break-word' }}>
                {spaceCatalog.spaces.join(', ')}
              </Typography>
            ) : null}
            {catalogError ? (
              <Alert severity="info" onClose={() => setCatalogError(null)}>
                {catalogError}
              </Alert>
            ) : null}
            {spaceCatalog?.enforceSpaceAllowlist &&
            spaceCatalog.spaces.length > 0 &&
            !spaceCatalog.spaces.includes(spaceName.trim()) ? (
              <Alert severity="warning">
                This spaceName is not in the CMS allowlist — <code>POST /api/mem/query</code> returns 422.
              </Alert>
            ) : null}
          </Stack>

          <FormControl fullWidth>
            <InputLabel id="mode-label">mode</InputLabel>
            <Select labelId="mode-label" label="mode" value={mode} onChange={(e) => setMode(e.target.value as QueryMode)}>
              <MenuItem value="keyed">keyed — space slice + rank</MenuItem>
              <MenuItem value="qna">qna — lexical + optional embeddings</MenuItem>
              <MenuItem value="graph_semantic">
                graph_semantic — semantic seeds + graph expansion
              </MenuItem>
              <MenuItem value="graph">graph — MemLink BFS</MenuItem>
            </Select>
          </FormControl>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField label="limit" fullWidth type="number" inputProps={{ min: 1, max: 500 }} value={limit} onChange={(e) => setLimit(e.target.value)} />
            <TextField label="tags filter (comma / newline)" fullWidth placeholder="topic:billing" value={tagsCsv} onChange={(e) => setTagsCsv(e.target.value)} />
          </Stack>

          {mode === 'qna' || mode === 'graph_semantic' ? (
            <Stack spacing={2}>
              <TextField
                label="NL query (lexical overlap)"
                fullWidth
                multiline
                minRows={2}
                value={qnaQuery}
                onChange={(e) => setQnaQuery(e.target.value)}
                helperText="Optional if you provide queryEmbedding JSON (length ≥ 2)."
              />
              <TextField
                label="Optional queryEmbedding (JSON array of numbers)"
                fullWidth
                multiline
                minRows={2}
                placeholder="[ 0.1, 0.2, … ] matching content.attributes.memEmbedding dim"
                value={qnaEmbeddingJson}
                onChange={(e) => setQnaEmbeddingJson(e.target.value)}
              />
              <TextField
                label="Optional semanticWeight (0–1, cosine vs lexical)"
                fullWidth
                placeholder="omit for library default when hybrid activates"
                value={qnaSemanticWeight}
                onChange={(e) => setQnaSemanticWeight(e.target.value)}
              />
            </Stack>
          ) : null}

          {mode === 'graph' ? (
            <>
              <TextField
                label="Seed node UUIDs"
                placeholder="Paste UUIDs; comma or newline separated"
                required
                fullWidth
                multiline
                minRows={3}
                value={seedBlock}
                onChange={(e) => setSeedBlock(e.target.value)}
              />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField label="depth" type="number" inputProps={{ min: 1, max: 6 }} value={depth} onChange={(e) => setDepth(e.target.value)} />
                <TextField label="maxFanoutPerHop" type="number" inputProps={{ min: 1, max: 50 }} value={maxFanout} onChange={(e) => setMaxFanout(e.target.value)} />
              </Stack>
              <Typography variant="caption" color="text.secondary">
                Inspect edges: <code>GET /api/mem/node/&lt;id&gt;/links</code> (default outgoing),{' '}
                <code>?direction=incoming</code>. Create / delete: <code>POST</code> / <code>DELETE /api/mem/link</code>.
              </Typography>
            </>
          ) : null}

          {mode === 'graph_semantic' ? (
            <Stack spacing={1}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField label="depth" type="number" inputProps={{ min: 1, max: 6 }} value={depth} onChange={(e) => setDepth(e.target.value)} />
                <TextField label="maxFanoutPerHop" type="number" inputProps={{ min: 1, max: 50 }} value={maxFanout} onChange={(e) => setMaxFanout(e.target.value)} />
              </Stack>
              <Typography variant="caption" color="text.secondary">
                Planner: runs <code>qna</code> to pick semantic seeds, then expands via graph traversal.
              </Typography>
            </Stack>
          ) : null}

          <TextField
            label="Optional rankWeights (JSON object)"
            fullWidth
            multiline
            minRows={2}
            placeholder={'{ "reinforcement": 0.9 }'}
            value={rankWeightsJson}
            onChange={(e) => setRankWeightsJson(e.target.value)}
          />

          <Button variant="contained" disabled={loadingQuery || !canRun} onClick={() => runQuery()}>
            {loadingQuery ? 'Running…' : 'Run retrieval'}
          </Button>
          {error ? (
            <Alert severity="warning" onClose={() => setError(null)}>
              {error}
            </Alert>
          ) : null}
        </Stack>
      </Paper>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Stack spacing={2}>
          <Typography variant="subtitle1">Get node by id</Typography>
          <Typography variant="body2" color="text.secondary">
            <code>GET /api/mem/node/[id]</code> — tenant-scoped; id is the node UUID.
          </Typography>
          <TextField
            label="Node id (UUID)"
            fullWidth
            required
            value={lookupNodeId}
            onChange={(e) => setLookupNodeId(e.target.value)}
            placeholder="00000000-0000-4000-8000-000000000000"
          />
          <Button variant="outlined" disabled={loadingNode || !canFetchNode} onClick={() => fetchNode()}>
            {loadingNode ? 'Fetching…' : 'Fetch node'}
          </Button>
          {nodeError ? (
            <Alert severity="warning" onClose={() => setNodeError(null)}>
              {nodeError}
            </Alert>
          ) : null}
        </Stack>
      </Paper>

      <Divider sx={{ mb: 2 }} />
      <Typography variant="subtitle2" gutterBottom>
        Query response
      </Typography>
      <Paper variant="outlined" sx={{ p: 2, maxHeight: 360, overflow: 'auto', mb: 2 }}>
        <Box component="pre" sx={{ m: 0, fontSize: 12, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
          {payloadText || '—'}
        </Box>
      </Paper>
      <Typography variant="subtitle2" gutterBottom>
        Node response
      </Typography>
      <Paper variant="outlined" sx={{ p: 2, maxHeight: 360, overflow: 'auto' }}>
        <Box component="pre" sx={{ m: 0, fontSize: 12, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
          {nodePayloadText || '—'}
        </Box>
      </Paper>
    </Box>
  );
}
