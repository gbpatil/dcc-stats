export type MemberStatus = 'active' | 'inactive';
export type MembershipStatus = 'paid' | 'unpaid';
export type MemberEmailType = 'welcome' | 'invoice' | 'reminder';

/** A row of public.member_roles. New roles are added there, not in code. */
export interface MemberRole {
  key: string;
  label: string;
  sort_order: number;
}

/** A row of public.members (a club member — not necessarily an app user). */
export interface Member {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  county: string | null;
  eircode: string | null;
  date_of_birth: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  role: string;
  status: MemberStatus;
  membership_status: MembershipStatus;
  membership_year: number;
  membership_fee: number | null;
  paid_on: string | null;
  joined_on: string;
  notes: string | null;
  welcome_email_sent_at: string | null;
  invoice_email_sent_at: string | null;
  reminder_email_sent_at: string | null;
  created_at: string;
  updated_at: string;
}

/** The editable subset of a member (what the form reads and writes). */
export type MemberInput = Pick<
  Member,
  | 'full_name'
  | 'email'
  | 'phone'
  | 'address_line1'
  | 'address_line2'
  | 'city'
  | 'county'
  | 'eircode'
  | 'date_of_birth'
  | 'emergency_contact_name'
  | 'emergency_contact_phone'
  | 'role'
  | 'status'
  | 'membership_status'
  | 'membership_year'
  | 'membership_fee'
  | 'joined_on'
  | 'notes'
>;
