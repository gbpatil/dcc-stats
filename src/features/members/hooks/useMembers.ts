import { useCallback, useEffect, useState } from 'react';
import { listMembers, listRoles } from '../services/membersService';
import type { Member, MemberRole } from '../types';

interface MembersState {
  members: Member[];
  roles: MemberRole[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

/** Loads the member list and the available roles. */
export function useMembers(): MembersState {
  const [members, setMembers] = useState<Member[]>([]);
  const [roles, setRoles] = useState<MemberRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([listMembers(), listRoles()])
      .then(([m, r]) => {
        if (!active) return;
        setMembers(m);
        setRoles(r);
        setError(null);
      })
      .catch((e: unknown) => {
        if (active) setError(e instanceof Error ? e.message : 'Could not load members.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tick]);

  const refresh = useCallback(() => {
    setLoading(true);
    setTick((n) => n + 1);
  }, []);

  return { members, roles, loading, error, refresh };
}
