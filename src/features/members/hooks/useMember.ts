import { useEffect, useState } from 'react';
import { getMember, listRoles } from '../services/membersService';
import type { Member, MemberRole } from '../types';

interface MemberState {
  member: Member | null;
  roles: MemberRole[];
  loading: boolean;
  error: string | null;
  setMember: (member: Member) => void;
}

/** Loads one member plus the roles list. Callers should `key` by id. */
export function useMember(id: string | undefined): MemberState {
  const [member, setMember] = useState<Member | null>(null);
  const [roles, setRoles] = useState<MemberRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!id) return;
    Promise.all([getMember(id), listRoles()])
      .then(([m, r]) => {
        if (!active) return;
        setMember(m);
        setRoles(r);
        if (!m) setError('Member not found.');
      })
      .catch((e: unknown) => {
        if (active) setError(e instanceof Error ? e.message : 'Could not load member.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return { member, roles, loading, error, setMember };
}
