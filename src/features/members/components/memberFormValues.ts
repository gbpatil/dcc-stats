import { validateEmail, validateRequired } from '@/features/auth/utils/validation';
import type { Member, MemberInput } from '../types';

/** Form state keeps everything as strings; converted on submit. */
export interface MemberFormValues {
  full_name: string;
  email: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  county: string;
  eircode: string;
  date_of_birth: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  role: string;
  status: string;
  membership_status: string;
  membership_year: string;
  membership_fee: string;
  joined_on: string;
  notes: string;
}

export function toFormValues(member?: Member | null): MemberFormValues {
  const today = new Date().toISOString().slice(0, 10);
  return {
    full_name: member?.full_name ?? '',
    email: member?.email ?? '',
    phone: member?.phone ?? '',
    address_line1: member?.address_line1 ?? '',
    address_line2: member?.address_line2 ?? '',
    city: member?.city ?? '',
    county: member?.county ?? '',
    eircode: member?.eircode ?? '',
    date_of_birth: member?.date_of_birth ?? '',
    emergency_contact_name: member?.emergency_contact_name ?? '',
    emergency_contact_phone: member?.emergency_contact_phone ?? '',
    role: member?.role ?? 'member',
    status: member?.status ?? 'active',
    membership_status: member?.membership_status ?? 'unpaid',
    membership_year: String(member?.membership_year ?? new Date().getFullYear()),
    membership_fee: member?.membership_fee == null ? '' : String(member.membership_fee),
    joined_on: member?.joined_on ?? today,
    notes: member?.notes ?? '',
  };
}

const blank = (v: string): string | null => (v.trim() === '' ? null : v.trim());

export function toMemberInput(v: MemberFormValues): MemberInput {
  return {
    full_name: v.full_name.trim(),
    email: v.email.trim(),
    phone: blank(v.phone),
    address_line1: blank(v.address_line1),
    address_line2: blank(v.address_line2),
    city: blank(v.city),
    county: blank(v.county),
    eircode: blank(v.eircode),
    date_of_birth: blank(v.date_of_birth),
    emergency_contact_name: blank(v.emergency_contact_name),
    emergency_contact_phone: blank(v.emergency_contact_phone),
    role: v.role,
    status: v.status as MemberInput['status'],
    membership_status: v.membership_status as MemberInput['membership_status'],
    membership_year: Number(v.membership_year),
    membership_fee: v.membership_fee.trim() === '' ? null : Number(v.membership_fee),
    joined_on: v.joined_on,
    notes: blank(v.notes),
  };
}

export function validate(v: MemberFormValues): Partial<Record<keyof MemberFormValues, string>> {
  const errors: Partial<Record<keyof MemberFormValues, string>> = {};
  const name = validateRequired(v.full_name, 'Name');
  if (name) errors.full_name = name;
  const email = validateEmail(v.email);
  if (email) errors.email = email;
  const year = Number(v.membership_year);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) errors.membership_year = 'Enter a valid year.';
  if (v.membership_fee.trim() !== '' && !(Number(v.membership_fee) >= 0)) {
    errors.membership_fee = 'Fee must be 0 or more.';
  }
  return errors;
}

