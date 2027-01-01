import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySigned } from "@/lib/signing";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { runSbQuery, type SbArgs } from "@/store/baseQuery";

// The owner panel logs in with a static cookie (see /api/auth/owner), not a
// real Supabase auth session — so RLS's is_admin() (which checks auth.uid())
// can never pass for it. All admin-only reads/writes (full order list, catalog
// CRUD, discount codes, review moderation, broadcasts) go through this proxy
// instead, which checks the owner cookie itself and then uses the service
// role key to bypass RLS entirely.
export async function POST(req: Request) {
  const store = await cookies();
  const ok = await verifySigned(store.get("brew_owner")?.value, process.env.PUSH_SECRET || "owner-secret-change-me");
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!supabaseAdmin) return NextResponse.json({ error: "Supabase service role is not configured" }, { status: 500 });

  const args = (await req.json()) as SbArgs;
  const result = await runSbQuery(supabaseAdmin, args);
  if (result.error) return NextResponse.json({ error: result.error.message }, { status: 400 });
  return NextResponse.json({ data: result.data });
}
