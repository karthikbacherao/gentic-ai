declare module '@cursor/sdk' {
  export const Agent: {
    create: (opts: Record<string, unknown>) => Promise<{
      agentId: string;
      send: (prompt: string) => Promise<{
        id: string;
        wait: () => Promise<{ status: string; result?: string }>;
      }>;
      [Symbol.asyncDispose]?: () => Promise<void>;
    }>;
  };
}
