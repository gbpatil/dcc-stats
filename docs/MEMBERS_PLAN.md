# Members management — plan

Scope: a club-member register inside the gated admin panel, with member emails (welcome / invoice / payment reminder) and a review of free payment options.

## 1. Data model (`supabase/migrations/20261213000000_members.sql`)
- **Club members are not app users.** A new `public.members` table is separate from `profiles` (which is only for people who log in to the admin panel).
- `member_roles` lookup table (`key`, `label`, `sort_order`), seeded with `member`. `members.role` is a foreign key to it, so **adding a role later is one `insert`**, with no code or constraint change. The UI reads roles from this table.
- `members`: name, email (unique, case-insensitive), phone, address (line1/2, city, county, eircode), date of birth, emergency contact, `role`, `status` (`active`/`inactive`), `membership_status` (`paid`/`unpaid`), `membership_year`, `membership_fee`, `paid_on`, `joined_on`, notes, `welcome/invoice/reminder_email_sent_at`, audit columns.
- `public.is_admin()` (SECURITY DEFINER): approved profile with role `admin` or `superadmin`.
- RLS: admins select / insert / update; only superadmins delete. Anonymous users get nothing. A trigger keeps `paid_on` in step with `membership_status`.

## 2. Pages (`src/features/members/`, routes under `ProtectedRoute`)
| Route | Purpose |
|---|---|
| `/admin/members` | List with name, email, role badge, status, membership; search + filters + counts |
| `/admin/members/new` | Add member, with a "send welcome email" checkbox (on by default) |
| `/admin/members/:id` | Details: edit all fields, status and paid/unpaid are saved to the DB; email actions; delete (superadmin) |

## 3. Emails (`supabase/functions/send-member-email`)
- One Edge Function, called from the browser **with the admin's JWT**. Gateway `verify_jwt` is off (it rejects this project's ES256 user tokens); the function validates the token with `auth.getUser()`, then checks `is_admin()`, loads the member through RLS, and sends via the existing Brevo helper.
- Types: `welcome`, `invoice` (only when `paid`), `reminder` (only when `unpaid`). The server enforces these rules, not just the UI.
- Records `*_email_sent_at` so the UI shows when each was last sent. The invoice is an HTML email with an invoice number (`DCC-<year>-<id>`), line item, amount and paid date.
- Optional secrets: `PAYMENT_URL` (button in welcome/reminder emails) and `PAYMENT_INSTRUCTIONS` (e.g. bank transfer details).

## 4. Payment gateway: findings
**No card gateway is literally free**: every one takes a per-transaction cut. What *is* free is having no monthly fee or setup cost.

| Option | Cost | Fit |
|---|---|---|
| **Bank transfer / standing order** (IBAN + reference in the email) | €0 | Most clubs in Ireland do this; works today via `PAYMENT_INSTRUCTIONS` |
| **Revolut.me / SumUp / similar payment link** | Often free or low for the receiver (check current terms) | Paste into `PAYMENT_URL`; no code needed |
| **Stripe Payment Links** | No monthly fee, per-transaction fee (about 1.4–1.5% + €0.25 for EEA cards historically; verify at stripe.com/ie/pricing) | Best card option |

**Recommendation:** don't build a gateway integration yet. This PR ships gateway-agnostic payment info in the emails plus manual "mark as paid". If cards are wanted later, add a Stripe Payment Link per member plus one Edge Function webhook (`checkout.session.completed` → set `membership_status = 'paid'`, send the invoice). The schema needs no change for that.

## 5. Out of scope / follow-ups
Bulk reminders, scheduled yearly renewals, CSV import, PDF invoices, Stripe webhook.

## 6. Deployment
Automated by `.github/workflows/supabase-deploy.yml` on merge to `main` (migrations + functions); see ADMIN_SETUP §12 for the three required GitHub secrets. Optionally set `PAYMENT_URL` / `PAYMENT_INSTRUCTIONS`.
