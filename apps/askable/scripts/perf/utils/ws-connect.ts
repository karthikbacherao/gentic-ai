import { getWsConnectTimeoutMs } from '../config/perf-env';

export async function measureWsConnectMs(url: string): Promise<number> {
  const { default: WebSocket } = await import('ws');
  const timeoutMs = getWsConnectTimeoutMs();
  return new Promise((resolve, reject) => {
    const t0 = Date.now();
    const ws = new WebSocket(url);
    const timer = setTimeout(() => {
      ws.terminate();
      reject(new Error(`WS connect timeout after ${timeoutMs}ms`));
    }, timeoutMs);
    ws.on('open', () => {
      clearTimeout(timer);
      const ms = Date.now() - t0;
      ws.close();
      resolve(ms);
    });
    ws.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}
