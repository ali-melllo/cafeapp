import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: Request) {
  const { subscription, userId } = await req.json();
  if (!supabaseAdmin) return NextResponse.json({ error: "Not configured" }, { status: 500 });
  const { error } = await supabaseAdmin.from("push_subscriptions").upsert({
    user_id: userId ?? null,
    endpoint: subscription.endpoint,
    p256dh: subscription.keys.p256dh,
    auth: subscription.keys.auth,
  }, { onConflict: "endpoint" });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
