import { NextRequest, NextResponse } from "next/server";
import { verifySigned } from "@/lib/signing";

export async function middleware(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith("/owner") && req.nextUrl.pathname !== "/owner/login") {
    const cookie = req.cookies.get("brew_owner")?.value;
    const secret = process.env.PUSH_SECRET || "owner-secret-change-me";
    const ok = await verifySigned(cookie, secret);
    if (!ok) {
      const url = req.nextUrl.clone();
      url.pathname = "/owner/login";
      return NextResponse.redirect(url);
    }
  }
  return NextResponse.next();
}

export const config = { matcher: ["/owner/:path*"] };
