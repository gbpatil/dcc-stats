import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Spinner } from '@/components';
import { useAuth } from '@/features/auth';
import { MemberEmailActions } from '../components/MemberEmailActions';
import { MemberForm } from '../components/MemberForm';
import { toFormValues, toMemberInput } from '../components/memberFormValues';
import type { MemberFormValues } from '../components/memberFormValues';
import { useMember } from '../hooks/useMember';
import { deleteMember, getMember, updateMember } from '../services/membersService';
import type { Member } from '../types';
import styles from '../members.module.css';

function MemberDetail({ id }: { id: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { isSuperAdmin } = useAuth();
  const { member, roles, loading, error, setMember } = useMember(id);
  const [draft, setDraft] = useState<MemberFormValues | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(() => {
    const notice = (location.state as { notice?: string } | null)?.notice;
    return notice ? { ok: !notice.includes('failed'), text: notice } : null;
  });

  if (loading) {
    return (
      <div className={styles.center}>
        <Spinner size="lg" label="Loading member…" />
      </div>
    );
  }
  if (error || !member) {
    return (
      <div className={styles.alertError} role="alert">
        {error ?? 'Member not found.'}
      </div>
    );
  }

  const saved = toFormValues(member);
  const values = draft ?? saved;
  const dirty = draft !== null && JSON.stringify(draft) !== JSON.stringify(saved);

  const persist = async (v: MemberFormValues, okText: string) => {
    setSaving(true);
    setMessage(null);
    try {
      const updated = await updateMember(member.id, toMemberInput(v));
      setMember(updated);
      setDraft(null);
      setMessage({ ok: true, text: okText });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Could not save.' });
    } finally {
      setSaving(false);
    }
  };

  const togglePaid = () =>
    void persist(
      { ...values, membership_status: member.membership_status === 'paid' ? 'unpaid' : 'paid' },
      'Membership updated.',
    );

  const refreshSent = async () => {
    const fresh: Member | null = await getMember(member.id).catch(() => null);
    if (fresh) setMember(fresh);
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete ${member.full_name}? This cannot be undone.`)) return;
    try {
      await deleteMember(member.id);
      navigate('/admin/members', { replace: true });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Could not delete.' });
    }
  };

  return (
    <section className={styles.page}>
      <Link to="/admin/members" className={styles.back}>
        ← Members
      </Link>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>{member.full_name}</h1>
          <p className={styles.subtitle}>
            Joined {member.joined_on} ·{' '}
            <span className={member.status === 'active' ? styles.badgeGood : styles.badgeMuted}>
              {member.status === 'active' ? 'Active' : 'Inactive'}
            </span>{' '}
            <span className={member.membership_status === 'paid' ? styles.badgeGood : styles.badgeWarn}>
              {member.membership_status === 'paid' ? `Paid ${member.paid_on ?? ''}` : 'Unpaid'}
            </span>
          </p>
        </div>
        <button type="button" className={styles.secondary} disabled={saving || dirty} onClick={togglePaid}>
          {member.membership_status === 'paid' ? 'Mark as unpaid' : 'Mark as paid'}
        </button>
      </div>

      {message && (
        <div className={message.ok ? styles.alertOk : styles.alertError} role="status">
          {message.text}
        </div>
      )}

      <div className={styles.detailGrid}>
        <MemberForm
          values={values}
          onChange={setDraft}
          roles={roles}
          saving={saving}
          submitLabel="Save changes"
          onSubmit={(v) => void persist(v, 'Changes saved.')}
        />
        <aside className={styles.side}>
          <MemberEmailActions member={member} dirty={dirty} onSent={() => void refreshSent()} />
          {isSuperAdmin && (
            <button type="button" className={styles.danger} onClick={() => void handleDelete()}>
              Delete member
            </button>
          )}
        </aside>
      </div>
    </section>
  );
}

export function MemberDetailPage() {
  const { id } = useParams();
  // Keyed so navigating between members resets all local state.
  return id ? <MemberDetail key={id} id={id} /> : null;
}
