'use client';

import * as React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  inviteTeamMember,
  listTeamMembers,
  removeTeamMember,
  updateTeamMember,
} from '@/lib/gentic/settings/admin-client';
import type { GenticTeamMember, GenticTeamRole } from '@/lib/gentic/settings/types';

export function useTeamOps() {
  const { getAuthHeaders, loading: authLoading, user } = useAuth();
  const [members, setMembers] = React.useState<GenticTeamMember[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = React.useState('');
  const [inviteRole, setInviteRole] = React.useState<GenticTeamRole>('viewer');
  const [inviting, setInviting] = React.useState(false);

  const currentMember = members.find((m) => m.isCurrentUser);
  const canManageTeam = currentMember?.role === 'admin';

  const refresh = React.useCallback(async () => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setLoading(false);
      setError('Sign in to manage workspace users.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const rows = await listTeamMembers(headers);
      setMembers(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  React.useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      setError('Sign in to manage workspace users.');
      return;
    }
    void refresh();
  }, [authLoading, user, refresh]);

  const invite = React.useCallback(async (): Promise<boolean> => {
    const headers = getAuthHeaders();
    if (!headers.Authorization || !inviteEmail.trim()) return false;
    setInviting(true);
    setError(null);
    try {
      await inviteTeamMember(headers, { email: inviteEmail.trim(), role: inviteRole });
      setInviteEmail('');
      await refresh();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return false;
    } finally {
      setInviting(false);
    }
  }, [getAuthHeaders, inviteEmail, inviteRole, refresh]);

  const changeRole = React.useCallback(
    async (memberId: string, role: GenticTeamRole) => {
      const headers = getAuthHeaders();
      if (!headers.Authorization) return;
      setError(null);
      try {
        await updateTeamMember(headers, memberId, { role });
        await refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    },
    [getAuthHeaders, refresh],
  );

  const deactivate = React.useCallback(
    async (memberId: string) => {
      const headers = getAuthHeaders();
      if (!headers.Authorization) return;
      setError(null);
      try {
        await removeTeamMember(headers, memberId);
        await refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    },
    [getAuthHeaders, refresh],
  );

  return {
    authLoading,
    loading,
    error,
    members,
    inviteEmail,
    setInviteEmail,
    inviteRole,
    setInviteRole,
    inviting,
    canManageTeam,
    invite,
    changeRole,
    deactivate,
    refresh,
  };
}
