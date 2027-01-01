import { NextResponse } from "next/server";
import webpush from "web-push";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT || "mailto:admin@example.com",
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "",
  process.env.VAPID_PRIVATE_KEY || ""
);

export async function POST(req: Request) {
  const secret = req.headers.get("x-push-secret");
  if (secret !== process.env.PUSH_SECRET) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { title, body, url } = await req.json();
  if (!supabaseAdmin) return NextResponse.json({ error: "Not configured" }, { status: 500 });

  const { data: subs } = await supabaseAdmin.from("push_subscriptions").select("*");
  await Promise.all((subs ?? []).map((s: any) =>
    webpush.sendNotification(
      { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
      JSON.stringify({ title, body, url })
    ).catch(() => {})
  ));
  await supabaseAdmin.from("notifications").insert({ title, body, url, user_id: null });
  return NextResponse.json({ ok: true, sent: subs?.length ?? 0 });
}
