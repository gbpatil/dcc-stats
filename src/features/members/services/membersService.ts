import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabaseClient';
import type { Member, MemberEmailType, MemberInput, MemberRole } from '../types';

/** All calls rely on RLS: only approved admins can read/write members. */

export async function listMembers(): Promise<Member[]> {
  const { data, error } = await supabase
    .from('members')
    .select('*')
    .order('full_name', { ascending: true });
  if (error) throw new Error(error.message);
  return (data as Member[] | null) ?? [];
}

export async function getMember(id: string): Promise<Member | null> {
  const { data, error } = await supabase.from('members').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Member | null) ?? null;
}

export async function listRoles(): Promise<MemberRole[]> {
  const { data, error } = await supabase
    .from('member_roles')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) throw new Error(error.message);
  return (data as MemberRole[] | null) ?? [];
}

function friendlyDbError(message: string, code?: string): string {
  return code === '23505' ? 'A member with this email already exists.' : message;
}

export async function createMember(input: MemberInput): Promise<Member> {
  const { data, error } = await supabase.from('members').insert(input).select('*').single();
  if (error) throw new Error(friendlyDbError(error.message, error.code));
  return data as Member;
}

export async function updateMember(id: string, input: MemberInput): Promise<Member> {
  const { data, error } = await supabase
    .from('members')
    .update(input)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(friendlyDbError(error.message, error.code));
  return data as Member;
}

export async function deleteMember(id: string): Promise<void> {
  // RLS allows superadmins only; a blocked delete affects 0 rows without error.
  const { data, error } = await supabase.from('members').delete().eq('id', id).select('id');
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error('Only a superadmin can delete members.');
}

/** Asks the Edge Function to email the member. Throws with a readable message. */
export async function sendMemberEmail(memberId: string, type: MemberEmailType): Promise<void> {
  const { error } = await supabase.functions.invoke('send-member-email', {
    body: { member_id: memberId, type },
  });
  if (!error) return;
  if (error instanceof FunctionsHttpError) {
    try {
      const body = (await error.context.json()) as { error?: string };
      if (body.error) throw new Error(body.error);
    } catch (inner) {
      if (inner instanceof Error && inner.message !== error.message) throw inner;
    }
  }
  throw new Error('Could not send the email. Please try again.');
}
