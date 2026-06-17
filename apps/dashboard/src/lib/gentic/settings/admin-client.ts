import type { GenticOperatorSettings, GenticTeamMember } from '@/lib/gentic/settings/types';

const settingsBase = '/api/gentic/admin/settings';
const teamBase = '/api/gentic/admin/team';

async function genticAdminFetch<T>(
  url: string,
  headers: Record<string, string>,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
      ...init?.headers,
    },
  });
  const json = (await response.json()) as {
    success?: boolean;
    error?: string;
    settings?: GenticOperatorSettings;
    members?: GenticTeamMember[];
    member?: GenticTeamMember;
  };
  if (!response.ok) {
    throw new Error(json.error ?? `Request failed (${response.status})`);
  }
  return json as T;
}

export async function fetchOperatorSettings(
  headers: Record<string, string>,
): Promise<GenticOperatorSettings> {
  const json = await genticAdminFetch<{ settings: GenticOperatorSettings }>(settingsBase, headers);
  return json.settings;
}

export async function saveOperatorSettings(
  headers: Record<string, string>,
  patch: Partial<GenticOperatorSettings>,
): Promise<GenticOperatorSettings> {
  const json = await genticAdminFetch<{ settings: GenticOperatorSettings }>(settingsBase, headers, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  return json.settings;
}

export async function listTeamMembers(
  headers: Record<string, string>,
): Promise<GenticTeamMember[]> {
  const json = await genticAdminFetch<{ members: GenticTeamMember[] }>(teamBase, headers);
  return json.members ?? [];
}

export async function inviteTeamMember(
  headers: Record<string, string>,
  body: { email: string; role: string },
): Promise<GenticTeamMember> {
  const json = await genticAdminFetch<{ member: GenticTeamMember }>(teamBase, headers, {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return json.member;
}

export async function updateTeamMember(
  headers: Record<string, string>,
  memberId: string,
  body: { role?: string; isActive?: boolean },
): Promise<GenticTeamMember> {
  const json = await genticAdminFetch<{ member: GenticTeamMember }>(
    `${teamBase}/${memberId}`,
    headers,
    {
      method: 'PATCH',
      body: JSON.stringify(body),
    },
  );
  return json.member;
}

export async function removeTeamMember(
  headers: Record<string, string>,
  memberId: string,
): Promise<GenticTeamMember> {
  const json = await genticAdminFetch<{ member: GenticTeamMember }>(
    `${teamBase}/${memberId}`,
    headers,
    { method: 'DELETE' },
  );
  return json.member;
}
