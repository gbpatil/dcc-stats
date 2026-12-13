import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MemberForm } from '../components/MemberForm';
import { toFormValues, toMemberInput } from '../components/memberFormValues';
import type { MemberFormValues } from '../components/memberFormValues';
import { useMembers } from '../hooks/useMembers';
import { createMember, sendMemberEmail } from '../services/membersService';
import styles from '../members.module.css';

export function MemberCreatePage() {
  const navigate = useNavigate();
  const { roles } = useMembers();
  const [values, setValues] = useState<MemberFormValues>(() => toFormValues());
  const [sendWelcome, setSendWelcome] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (v: MemberFormValues) => {
    setSaving(true);
    setError(null);
    try {
      const member = await createMember(toMemberInput(v));
      let notice = 'Member added.';
      if (sendWelcome) {
        try {
          await sendMemberEmail(member.id, 'welcome');
          notice = `Member added and welcome email sent to ${member.email}.`;
        } catch (e) {
          notice = `Member added, but the welcome email failed: ${e instanceof Error ? e.message : 'unknown error'}. You can resend it from here.`;
        }
      }
      navigate(`/admin/members/${member.id}`, { replace: true, state: { notice } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add member.');
      setSaving(false);
    }
  };

  return (
    <section className={styles.page}>
      <Link to="/admin/members" className={styles.back}>
        ← Members
      </Link>
      <h1 className={styles.title}>Add member</h1>
      {error && (
        <div className={styles.alertError} role="alert">
          {error}
        </div>
      )}
      <MemberForm
        values={values}
        onChange={setValues}
        roles={roles}
        saving={saving}
        submitLabel="Add member"
        onSubmit={(v) => void handleSubmit(v)}
        extra={
          <label className={styles.check}>
            <input type="checkbox" checked={sendWelcome} onChange={(e) => setSendWelcome(e.target.checked)} />
            Send a welcome email to the member after saving
          </label>
        }
      />
    </section>
  );
}
