-- ============================================================================
-- DCC-Stats — Members register (club members, distinct from login profiles).
-- Idempotent. Requires 20260101000000_admin_auth.sql (profiles, is_superadmin, set_updated_at).
-- ============================================================================

-- is_admin(): approved admin/superadmin. SECURITY DEFINER so RLS can call it.
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and status = 'approved'
      and role in ('admin', 'superadmin')
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Roles are rows, so adding one later is a plain INSERT.
create table if not exists public.member_roles (
  key        text primary key,
  label      text not null,
  sort_order int  not null default 0
);

insert into public.member_roles (key, label, sort_order)
values ('member', 'Member', 0)
on conflict (key) do nothing;

create table if not exists public.members (
  id                       uuid primary key default gen_random_uuid(),
  full_name                text not null,
  email                    text not null,
  phone                    text,
  address_line1            text,
  address_line2            text,
  city                     text,
  county                   text,
  eircode                  text,
  date_of_birth            date,
  emergency_contact_name   text,
  emergency_contact_phone  text,
  role                     text not null default 'member' references public.member_roles (key),
  status                   text not null default 'active'
                             check (status in ('active', 'inactive')),
  membership_status        text not null default 'unpaid'
                             check (membership_status in ('paid', 'unpaid')),
  membership_year          int  not null default extract(year from now())::int,
  membership_fee           numeric(8, 2) check (membership_fee is null or membership_fee >= 0),
  paid_on                  date,
  joined_on                date not null default current_date,
  notes                    text,
  welcome_email_sent_at    timestamptz,
  invoice_email_sent_at    timestamptz,
  reminder_email_sent_at   timestamptz,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  created_by               uuid references auth.users (id) on delete set null
);

create unique index if not exists members_email_key on public.members (lower(email));
create index if not exists members_status_idx on public.members (status, membership_status);

drop trigger if exists trg_members_updated_at on public.members;
create trigger trg_members_updated_at
  before update on public.members
  for each row execute function public.set_updated_at();

-- Keep paid_on consistent with membership_status (server-enforced).
create or replace function public.members_sync_paid_on()
returns trigger
language plpgsql
as $$
begin
  if new.membership_status = 'paid' then
    new.paid_on = coalesce(new.paid_on, current_date);
  else
    new.paid_on = null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_members_paid_on on public.members;
create trigger trg_members_paid_on
  before insert or update on public.members
  for each row execute function public.members_sync_paid_on();

-- RLS: admins manage members; only superadmins delete.
alter table public.members enable row level security;
alter table public.member_roles enable row level security;

drop policy if exists members_select_admin on public.members;
create policy members_select_admin on public.members
  for select to authenticated using (public.is_admin());

drop policy if exists members_insert_admin on public.members;
create policy members_insert_admin on public.members
  for insert to authenticated with check (public.is_admin());

drop policy if exists members_update_admin on public.members;
create policy members_update_admin on public.members
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists members_delete_superadmin on public.members;
create policy members_delete_superadmin on public.members
  for delete to authenticated using (public.is_superadmin());

drop policy if exists member_roles_select_admin on public.member_roles;
create policy member_roles_select_admin on public.member_roles
  for select to authenticated using (public.is_admin());
