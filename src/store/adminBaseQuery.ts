import { t as tr } from "@/lib/i18n";
import type { BaseQueryFn } from "@reduxjs/toolkit/query";
import type { SbArgs } from "./baseQuery";

// Browser-side baseQuery for the owner panel — posts to the server-side admin
// proxy (service role, bypasses RLS) instead of talking to Supabase directly,
// since the owner's cookie-based login has no Supabase auth session for RLS
// to key off of.
export const adminBaseQuery: BaseQueryFn<SbArgs, unknown, { message: string }> = async (args) => {
  try {
    const res = await fetch("/api/admin/db", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    const json = await res.json();
    if (!res.ok) return { error: { message: json.error ?? tr("درخواست ناموفق بود") } };
    return { data: json.data };
  } catch (e: any) {
    return { error: { message: e?.message ?? tr("درخواست ناموفق بود") } };
  }
};
