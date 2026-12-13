import { useState } from 'react';
import { sendMemberEmail } from '../services/membersService';
import type { Member, MemberEmailType } from '../types';
import styles from '../members.module.css';

interface Props {
  member: Member;
  /** True when the form has unsaved edits (emails use the saved record). */
  dirty: boolean;
  onSent: () => void;
}

const SENT_FIELD: Record<MemberEmailType, keyof Member> = {
  welcome: 'welcome_email_sent_at',
  invoice: 'invoice_email_sent_at',
  reminder: 'reminder_email_sent_at',
};

function sentLabel(value: unknown): string {
  return typeof value === 'string' ? `Last sent ${new Date(value).toLocaleString()}` : 'Not sent yet';
}

/** Send welcome / invoice / reminder emails to the member. */
export function MemberEmailActions({ member, dirty, onSent }: Props) {
  const [busy, setBusy] = useState<MemberEmailType | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const paid = member.membership_status === 'paid';
  const actions: Array<{ type: MemberEmailType; label: string; disabledReason?: string }> = [
    { type: 'welcome', label: 'Send welcome email' },
    { type: 'invoice', label: 'Send invoice', disabledReason: paid ? undefined : 'Membership is unpaid' },
    { type: 'reminder', label: 'Send payment reminder', disabledReason: paid ? 'Membership is paid' : undefined },
  ];

  const send = async (type: MemberEmailType) => {
    setBusy(type);
    setMessage(null);
    try {
      await sendMemberEmail(member.id, type);
      setMessage({ ok: true, text: `Email sent to ${member.email}.` });
      onSent();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : 'Could not send the email.' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className={styles.sideCard} aria-label="Emails">
      <h2 className={styles.sideTitle}>Emails</h2>
      {dirty && <p className={styles.hint}>Save your changes first — emails use the saved details.</p>}
      {actions.map((a) => (
        <div key={a.type} className={styles.emailRow}>
          <button
            type="button"
            className={styles.secondary}
            disabled={busy !== null || dirty || Boolean(a.disabledReason)}
            title={a.disabledReason}
            onClick={() => void send(a.type)}
          >
            {busy === a.type ? 'Sending…' : a.label}
          </button>
          <span className={styles.hint}>{a.disabledReason ?? sentLabel(member[SENT_FIELD[a.type]])}</span>
        </div>
      ))}
      {message && (
        <div className={message.ok ? styles.alertOk : styles.alertError} role="status">
          {message.text}
        </div>
      )}
    </section>
  );
}
