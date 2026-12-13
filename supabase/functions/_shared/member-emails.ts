// Member-facing email templates (welcome / invoice / payment reminder).

import { button, escapeHtml, layout } from "./email-templates.ts";
import type { RenderedEmail } from "./email-templates.ts";
import type { MemberRecord } from "./types.ts";

const FOOTER = "You are receiving this because you are a member of Dundalk Cricket Club.";

export interface PaymentInfo {
  /** Optional link (Stripe Payment Link, Revolut.me, ...). */
  url?: string;
  /** Optional free text, e.g. bank transfer details. */
  instructions?: string;
}

function euro(value: number | null): string {
  return value == null ? "—" : `€${Number(value).toFixed(2)}`;
}

function firstName(member: MemberRecord): string {
  return member.full_name.trim().split(/\s+/)[0] || "there";
}

export function invoiceNumber(member: MemberRecord): string {
  return `DCC-${member.membership_year}-${member.id.slice(0, 8).toUpperCase()}`;
}

function paymentBlock(info: PaymentInfo): { html: string; text: string } {
  const html = [
    info.instructions
      ? `<p style="margin:0 0 16px;font-size:14px;white-space:pre-line;">${escapeHtml(info.instructions)}</p>`
      : "",
    info.url ? `<p style="margin:0 0 24px;">${button(info.url, "Pay membership")}</p>` : "",
  ].join("");
  const text = [info.instructions, info.url ? `Pay online: ${info.url}` : ""]
    .filter(Boolean)
    .join("\n");
  return { html, text };
}

export function welcomeEmail(member: MemberRecord, pay: PaymentInfo): RenderedEmail {
  const name = firstName(member);
  const unpaid = member.membership_status === "unpaid";
  const p = paymentBlock(pay);
  const html = layout(
    "Welcome to Dundalk Cricket Club 🏏",
    `<p style="margin:0 0 16px;font-size:14px;">Hi ${escapeHtml(name)}, we're delighted to have you as a member for ${member.membership_year}.</p>
     ${
       unpaid
         ? `<p style="margin:0 0 16px;font-size:14px;">Your membership fee of <strong>${euro(member.membership_fee)}</strong> is outstanding.</p>${p.html}`
         : `<p style="margin:0 0 16px;font-size:14px;">Your membership is paid up. Thank you!</p>`
     }
     <p style="margin:0;color:#8a8a8a;font-size:13px;">See you at the club!</p>`,
    { subtitle: "Members", footer: FOOTER },
  );
  const text = [
    `Hi ${name}, welcome to Dundalk Cricket Club! We're delighted to have you as a member for ${member.membership_year}.`,
    unpaid
      ? `Your membership fee of ${euro(member.membership_fee)} is outstanding.\n${p.text}`
      : "Your membership is paid up. Thank you!",
  ].join("\n\n");
  return { subject: "Welcome to Dundalk Cricket Club", html, text };
}

export function invoiceEmail(member: MemberRecord): RenderedEmail {
  const number = invoiceNumber(member);
  const paidOn = member.paid_on ?? new Date().toISOString().slice(0, 10);
  const rows: Array<[string, string]> = [
    ["Invoice", number],
    ["Member", member.full_name],
    ["Description", `Dundalk Cricket Club membership ${member.membership_year}`],
    ["Amount", euro(member.membership_fee)],
    ["Paid on", paidOn],
    ["Status", "PAID"],
  ];
  const table = rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 16px 6px 0;color:#8a8a8a;font-size:13px;">${escapeHtml(k)}</td><td style="padding:6px 0;font-size:14px;font-weight:bold;">${escapeHtml(v)}</td></tr>`,
    )
    .join("");
  const html = layout(
    "Membership invoice",
    `<p style="margin:0 0 16px;font-size:14px;">Hi ${escapeHtml(firstName(member))}, thank you for paying your membership. Here is your invoice for your records.</p>
     <table role="presentation" cellpadding="0" cellspacing="0">${table}</table>`,
    { subtitle: "Members", footer: FOOTER },
  );
  const text = [`Membership invoice`, ...rows.map(([k, v]) => `${k}: ${v}`)].join("\n");
  return { subject: `Invoice ${number} — DCC membership ${member.membership_year}`, html, text };
}

export function reminderEmail(member: MemberRecord, pay: PaymentInfo): RenderedEmail {
  const name = firstName(member);
  const p = paymentBlock(pay);
  const html = layout(
    "Membership payment reminder",
    `<p style="margin:0 0 16px;font-size:14px;">Hi ${escapeHtml(name)}, a friendly reminder that your ${member.membership_year} membership fee of <strong>${euro(member.membership_fee)}</strong> is still outstanding.</p>
     ${p.html}
     <p style="margin:0;color:#8a8a8a;font-size:13px;">If you've already paid, please ignore this email.</p>`,
    { subtitle: "Members", footer: FOOTER },
  );
  const text = `Hi ${name}, a friendly reminder that your ${member.membership_year} membership fee of ${euro(member.membership_fee)} is still outstanding.\n${p.text}\n\nIf you've already paid, please ignore this email.`;
  return { subject: `Reminder: DCC membership ${member.membership_year} payment`, html, text };
}
