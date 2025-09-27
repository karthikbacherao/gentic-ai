export type AskableSettings = {
  model: string;
  voiceEnabled: boolean;
  showVideos: boolean;
  showFollowups: boolean;
  theme: string;
  customCss: string;
};

const KEYS = ['model','voiceEnabled','showVideos','showFollowups','theme','customCss'] as const;

export async function loadAskableSettings(authHeaders: Record<string, string> = {}): Promise<AskableSettings> {
  const res = await fetch('/api/db/ops?table=askb-settings&operation=list&where=' + encodeURIComponent(JSON.stringify({ key: { in: KEYS as unknown as string[] } })) + '&take=100', { 
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders
    }
  });
  const json = await res.json();
  const out: AskableSettings = {
    model: 'gpt-4o-mini',
    voiceEnabled: true,
    showVideos: true,
    showFollowups: true,
    theme: 'dashboard',
    customCss: '',
  };
  if (json?.success && Array.isArray(json.data)) {
    for (const row of json.data) {
      try {
        const val = JSON.parse(row.value);
        if (row.key in out) (out as any)[row.key] = val;
      } catch {}
    }
  }
  return out;
}

export async function saveAskableSettings(settings: Partial<AskableSettings>, authHeaders: Record<string, string> = {}) {
  const entries = Object.entries(settings) as [keyof AskableSettings, any][];
  await Promise.all(entries.map(([key, val]) =>
    fetch('/api/db/ops', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        ...authHeaders
      },
      body: JSON.stringify({
        operation: 'upsert',
        table: 'askb-settings',
        where: { key },
        data: { key, value: JSON.stringify(val) },
        updateData: { value: JSON.stringify(val) },
      }),
    })
  ));
}


