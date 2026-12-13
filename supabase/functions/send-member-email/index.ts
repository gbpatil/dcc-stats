// send-member-email — called from the admin UI with the signed-in admin's JWT.
// Body: { member_id: string, type: "welcome" | "invoice" | "reminder" }
// Authorization is enforced here (is_admin()) and by RLS on the member lookup.

import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, jsonResponse } from "../_shared/http.ts";
import { sendEmail } from "../_shared/brevo.ts";
import { invoiceEmail, reminderEmail, welcomeEmail } from "../_shared/member-emails.ts";
import type { MemberEmailType, MemberRecord } from "../_shared/types.ts";

const SENT_COLUMN: Record<MemberEmailType, string> = {
  welcome: "welcome_email_sent_at",
  invoice: "invoice_email_sent_at",
  reminder: "reminder_email_sent_at",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "method not allowed" }, 405);

  // verify_jwt is off at the gateway (it rejects this project's ES256 user
  // tokens), so authentication happens here: getUser() validates the token with
  // Supabase Auth, and is_admin() then checks the role.
  const authHeader = req.headers.get("Authorization");
  const token = authHeader?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return jsonResponse({ error: "unauthorized" }, 401);

  // Prefer the public key the browser sent (works whether or not the legacy
  // anon key is still enabled); fall back to the platform-provided one.
  const apiKey = req.headers.get("apikey") || Deno.env.get("SUPABASE_ANON_KEY") || "";
  const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", apiKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) return jsonResponse({ error: "unauthorized" }, 401);

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
  if (adminError || isAdmin !== true) return jsonResponse({ error: "forbidden" }, 403);

  let body: { member_id?: string; type?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "invalid JSON body" }, 400);
  }
  const type = body.type as MemberEmailType;
  if (!body.member_id || !(type in SENT_COLUMN)) {
    return jsonResponse({ error: "member_id and a valid type are required" }, 400);
  }

  const { data: member, error: memberError } = await supabase
    .from("members")
    .select("id, full_name, email, status, membership_status, membership_year, membership_fee, paid_on, joined_on")
    .eq("id", body.member_id)
    .maybeSingle<MemberRecord>();
  if (memberError) return jsonResponse({ error: "could not load member" }, 500);
  if (!member) return jsonResponse({ error: "member not found" }, 404);

  if (type === "invoice" && member.membership_status !== "paid") {
    return jsonResponse({ error: "An invoice can only be sent for a paid membership." }, 422);
  }
  if (type === "reminder" && member.membership_status !== "unpaid") {
    return jsonResponse({ error: "A reminder can only be sent for an unpaid membership." }, 422);
  }

  const pay = {
    url: Deno.env.get("PAYMENT_URL") || undefined,
    instructions: Deno.env.get("PAYMENT_INSTRUCTIONS") || undefined,
  };
  const email =
    type === "welcome"
      ? welcomeEmail(member, pay)
      : type === "invoice"
        ? invoiceEmail(member)
        : reminderEmail(member, pay);

  try {
    await sendEmail({
      to: { email: member.email, name: member.full_name },
      subject: email.subject,
      html: email.html,
      text: email.text,
    });
  } catch (error) {
    console.error("send-member-email: send failed", error);
    return jsonResponse({ error: "email send failed" }, 502);
  }

  const sentAt = new Date().toISOString();
  const { error: updateError } = await supabase
    .from("members")
    .update({ [SENT_COLUMN[type]]: sentAt })
    .eq("id", member.id);
  if (updateError) console.error("send-member-email: could not record send", updateError);

  return jsonResponse({ ok: true, sent_at: sentAt }, 200);
});
