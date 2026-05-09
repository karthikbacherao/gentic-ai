export default function HomePage() {
  return (
    <main style={{ padding: 24 }}>
      <h1>AgentMem</h1>
      <p>
        Phase 1 memory service — <code>Bearer</code>: static <code>AGENT_MEM_API_TOKEN</code> or optional HS256 JWT when{' '}
        <code>AGENT_MEM_JWT_HS256_SECRET</code> is set.{' '}
        <a href="/dashboard/sweeps">Sweeps</a> · <a href="/dashboard/retrieval">Retrieval</a>
        {' · '}
        Authenticated routes: <code>/api/mem/add</code>,{' '}
        <code>/api/mem/query</code> (<code>mode</code>: keyed · graph · qna),{' '}
        <code>/api/mem/node/[id]</code>, <code>/api/mem/suppress</code>, <code>/api/mem/reinforce</code>,{' '}
        <code>/api/mem/user/[userId]</code> (DELETE),{' '}
        <code>/api/mem/sweep/recency-decay</code> (POST). Public <code>/api/health</code> (liveness);{' '}
        <code>/api/health/ready</code> (Redis ping).
      </p>
    </main>
  );
}
