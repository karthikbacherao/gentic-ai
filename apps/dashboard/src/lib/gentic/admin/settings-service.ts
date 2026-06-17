import prisma from '@repo/database';
import {
  DEFAULT_GENTIC_OPERATOR_SETTINGS,
  GENTIC_SETTINGS_SCOPE_USER_ID,
} from '@/lib/gentic/settings/defaults';
import {
  GENTIC_OPERATOR_SETTINGS_KEYS,
  type GenticOperatorSettings,
  type GenticOperatorSettingsKey,
} from '@/lib/gentic/settings/types';

export async function loadGenticOperatorSettings(
  tenantId: string,
): Promise<GenticOperatorSettings> {
  const rows = await prisma.askbSettings.findMany({
    where: {
      tenantId,
      userId: GENTIC_SETTINGS_SCOPE_USER_ID,
      key: { in: [...GENTIC_OPERATOR_SETTINGS_KEYS] },
    },
  });

  const out: GenticOperatorSettings = { ...DEFAULT_GENTIC_OPERATOR_SETTINGS };
  for (const row of rows) {
    const key = row.key as GenticOperatorSettingsKey;
    if (!(key in out)) continue;
    try {
      const parsed = JSON.parse(row.value) as unknown;
      (out as Record<string, unknown>)[key] = parsed;
    } catch {
      // ignore malformed values
    }
  }
  return out;
}

export async function saveGenticOperatorSettings(
  tenantId: string,
  patch: Partial<GenticOperatorSettings>,
): Promise<GenticOperatorSettings> {
  const entries = Object.entries(patch).filter(([key]) =>
    GENTIC_OPERATOR_SETTINGS_KEYS.includes(key as GenticOperatorSettingsKey),
  ) as [GenticOperatorSettingsKey, GenticOperatorSettings[GenticOperatorSettingsKey]][];

  await Promise.all(
    entries.map(([key, value]) =>
      prisma.askbSettings.upsert({
        where: {
          tenantId_userId_key: {
            tenantId,
            userId: GENTIC_SETTINGS_SCOPE_USER_ID,
            key,
          },
        },
        update: { value: JSON.stringify(value) },
        create: {
          tenantId,
          userId: GENTIC_SETTINGS_SCOPE_USER_ID,
          key,
          value: JSON.stringify(value),
        },
      }),
    ),
  );

  return loadGenticOperatorSettings(tenantId);
}
