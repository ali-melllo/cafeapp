import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

// Supabase's built-in phone-OTP providers (Twilio etc.) don't cover Iranian
// numbers (+98) due to carrier/sanctions restrictions. Until a custom SMS
// provider is wired in, this issues a STATIC code (OTP_STATIC_CODE, default
// "12345") so the rest of the auth/session flow is real and testable end to
// end — only the "send an SMS" step is stubbed.
//
// Flow: POST { action: "send", phone } -> always succeeds, no SMS sent.
//       POST { action: "verify", phone, code } -> checks the static code,
//       finds-or-creates a real Supabase auth user for that phone (via the
//       service role, no SMS required), mints a fresh one-time password for
//       them, signs in with it using the anon client, and returns real
//       access/refresh tokens the browser can hand to supabase.auth.setSession().

const STATIC_CODE = process.env.OTP_STATIC_CODE || "12345";

export async function POST(req: Request) {
  const { action, phone, code } = await req.json();
  if (!phone) return NextResponse.json({ error: "Phone is required" }, { status: 400 });

  if (action === "send") {
    // In production, replace this branch with a real SMS provider call.
    return NextResponse.json({ ok: true, staticCodeHint: STATIC_CODE });
  }

  if (action === "verify") {
    if (code !== STATIC_CODE) return NextResponse.json({ error: "کد وارد شده صحیح نیست" }, { status: 401 });
    if (!supabaseAdmin) return NextResponse.json({ error: "Supabase service role is not configured" }, { status: 500 });

    const oneTimePassword = crypto.randomUUID();

    // We deliberately do NOT use Supabase's "phone" auth type: it fails with
    // "Phone logins are disabled" unless the Phone provider is enabled in the
    // dashboard. Instead each phone number maps to a synthetic, never-emailed
    // address on the (always-enabled) email provider; the real phone number is
    // kept in user_metadata and copied to profiles by the DB trigger.
    const digits = phone.replace(/\D/g, "");
    const email = `${digits}@phone.brew.local`;

    let userId: string | undefined;
    const { data: list } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const existing = list?.users?.find((u) => u.email === email);
    if (existing) {
      userId = existing.id;
      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { password: oneTimePassword });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    } else {
      const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
        email, email_confirm: true, password: oneTimePassword,
        user_metadata: { phone: `+${digits}` },
      });
      if (error || !created?.user) return NextResponse.json({ error: error?.message ?? "Could not create user" }, { status: 400 });
      userId = created.user.id;
    }

    // Make sure the profile row exists (cart/orders/addresses all reference it) even for
    // users created before the auto-profile trigger was installed.
    await supabaseAdmin.from("profiles").upsert({ id: userId, phone: `+${digits}` }, { onConflict: "id" });

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) return NextResponse.json({ error: "Supabase is not configured" }, { status: 500 });
    const anon = createClient(url, anonKey);

    const { data: signIn, error: signInError } = await anon.auth.signInWithPassword({ email, password: oneTimePassword });
    if (signInError || !signIn.session) return NextResponse.json({ error: signInError?.message ?? "Sign-in failed" }, { status: 400 });

    return NextResponse.json({
      ok: true,
      access_token: signIn.session.access_token,
      refresh_token: signIn.session.refresh_token,
    });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
