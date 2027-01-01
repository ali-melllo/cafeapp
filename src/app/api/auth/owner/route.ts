import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { sign } from "@/lib/signing";

// Single static admin account, as requested: hardcoded email/password checked
// against env vars, no Supabase auth user required. Issues a signed cookie
// that middleware.ts verifies to gate /owner/**.
export async function POST(req: Request) {
  const { email, password } = await req.json();
  const ok = email === process.env.OWNER_EMAIL && password === process.env.OWNER_PASSWORD;
  if (!ok) return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });

  const secret = process.env.PUSH_SECRET || "owner-secret-change-me";
  const token = await sign(`owner:${email}:${Date.now()}`, secret);
  const store = await cookies();
  store.set("brew_owner", token, { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 60 * 60 * 12 });
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const store = await cookies();
  store.delete("brew_owner");
  return NextResponse.json({ ok: true });
}
