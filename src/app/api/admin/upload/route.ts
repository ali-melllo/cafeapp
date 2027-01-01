import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySigned } from "@/lib/signing";
import { uploadToS3 } from "@/lib/s3";

export async function POST(req: Request) {
  // Gate uploads behind the owner cookie — same check middleware.ts uses for /owner/**.
  const store = await cookies();
  const ok = await verifySigned(store.get("brew_owner")?.value, process.env.PUSH_SECRET || "owner-secret-change-me");
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "No file" }, { status: 400 });

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = file.name.split(".").pop() || "jpg";
  const key = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  try {
    const url = await uploadToS3(key, buffer, file.type || "application/octet-stream");
    return NextResponse.json({ ok: true, url });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
