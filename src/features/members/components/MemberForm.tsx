import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { validate } from './memberFormValues';
import type { MemberFormValues } from './memberFormValues';
import type { MemberRole } from '../types';
import styles from '../members.module.css';

interface MemberFormProps {
  values: MemberFormValues;
  onChange: (values: MemberFormValues) => void;
  roles: MemberRole[];
  submitLabel: string;
  saving: boolean;
  onSubmit: (values: MemberFormValues) => void;
  /** Extra controls rendered above the submit button (e.g. welcome checkbox). */
  extra?: ReactNode;
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      {children}
      {error && (
        <span className={styles.fieldError} role="alert">
          {error}
        </span>
      )}
    </label>
  );
}

/** Controlled member form, shared by the add and details pages. */
export function MemberForm({
  values,
  onChange,
  roles,
  submitLabel,
  saving,
  onSubmit,
  extra,
}: MemberFormProps) {
  const [errors, setErrors] = useState<ReturnType<typeof validate>>({});

  const set = (key: keyof MemberFormValues) => (e: { target: { value: string } }) =>
    onChange({ ...values, [key]: e.target.value });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length === 0) onSubmit(values);
  };

  const text = (key: keyof MemberFormValues, type = 'text') => (
    <input className={styles.input} type={type} value={values[key]} onChange={set(key)} />
  );

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <fieldset className={styles.fieldset}>
        <legend>Contact</legend>
        <Field label="Full name *" error={errors.full_name}>
          {text('full_name')}
        </Field>
        <Field label="Email *" error={errors.email}>
          {text('email', 'email')}
        </Field>
        <Field label="Contact number">{text('phone', 'tel')}</Field>
        <Field label="Date of birth">{text('date_of_birth', 'date')}</Field>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend>Address</legend>
        <Field label="Address line 1">{text('address_line1')}</Field>
        <Field label="Address line 2">{text('address_line2')}</Field>
        <Field label="City / town">{text('city')}</Field>
        <Field label="County">{text('county')}</Field>
        <Field label="Eircode">{text('eircode')}</Field>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend>Emergency contact</legend>
        <Field label="Name">{text('emergency_contact_name')}</Field>
        <Field label="Number">{text('emergency_contact_phone', 'tel')}</Field>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend>Membership</legend>
        <Field label="Role">
          <select className={styles.input} value={values.role} onChange={set('role')}>
            {roles.length === 0 && <option value={values.role}>{values.role}</option>}
            {roles.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Status">
          <select className={styles.input} value={values.status} onChange={set('status')}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </Field>
        <Field label="Membership">
          <select
            className={styles.input}
            value={values.membership_status}
            onChange={set('membership_status')}
          >
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
          </select>
        </Field>
        <Field label="Membership year" error={errors.membership_year}>
          {text('membership_year', 'number')}
        </Field>
        <Field label="Fee (€)" error={errors.membership_fee}>
          <input
            className={styles.input}
            type="number"
            min="0"
            step="0.01"
            value={values.membership_fee}
            onChange={set('membership_fee')}
          />
        </Field>
        <Field label="Joined on">{text('joined_on', 'date')}</Field>
        <Field label="Notes">
          <textarea className={styles.input} rows={3} value={values.notes} onChange={set('notes')} />
        </Field>
      </fieldset>

      {extra}

      <button type="submit" className={styles.primary} disabled={saving}>
        {saving ? 'Saving…' : submitLabel}
      </button>
    </form>
  );
}
