import type { BaseQueryFn } from "@reduxjs/toolkit/query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase, NOT_CONFIGURED } from "@/lib/supabase";

/**
 * A tiny RTK Query arg shape that routes through the Supabase JS client
 * instead of fetch(), so every endpoint still goes through postgREST (+ RLS,
 * for the anon/browser client).
 */
export type SbArgs =
  | { type: "select"; table: string; match?: Record<string, any>; or?: string; order?: [string, boolean?]; single?: boolean; columns?: string; limit?: number; range?: [number, number]; withCount?: boolean }
  | { type: "insert"; table: string; values: any; single?: boolean }
  | { type: "update"; table: string; match: Record<string, any>; values: any; single?: boolean }
  | { type: "delete"; table: string; match: Record<string, any> }
  | { type: "upsert"; table: string; values: any; onConflict?: string; single?: boolean }
  | { type: "rpc"; fn: string; params?: Record<string, any> };

// Shared executor so both the browser (anon key, RLS-bound) and the server-side
// admin proxy (service role, bypasses RLS — see /api/admin/db) run identical
// query logic against whichever Supabase client they're handed.
export async function runSbQuery(client: SupabaseClient, args: SbArgs): Promise<{ data?: any; error?: { message: string } }> {
  try {
    if (args.type === "rpc") {
      const { data, error } = await client.rpc(args.fn, args.params ?? {});
      if (error) throw error;
      return { data };
    }
    let q: any = client.from(args.table);
    if (args.type === "select") {
      q = q.select(args.columns ?? "*", args.withCount ? { count: "exact" } : undefined);
      if (args.match) for (const [k, v] of Object.entries(args.match)) q = q.eq(k, v);
      if (args.or) q = q.or(args.or);
      if (args.order) q = q.order(args.order[0], { ascending: args.order[1] ?? true });
      if (args.range) q = q.range(args.range[0], args.range[1]);
      if (args.limit) q = q.limit(args.limit);
      const { data, error, count } = args.single ? await q.maybeSingle() : await q;
      if (error) throw error;
      return { data: args.withCount ? { rows: data, count: count ?? 0 } : data };
    }
    if (args.type === "insert") {
      q = q.insert(args.values).select();
      const { data, error } = args.single ? await q.maybeSingle() : await q;
      if (error) throw error;
      return { data };
    }
    if (args.type === "upsert") {
      q = q.upsert(args.values, args.onConflict ? { onConflict: args.onConflict } : undefined).select();
      const { data, error } = args.single ? await q.maybeSingle() : await q;
      if (error) throw error;
      return { data };
    }
    if (args.type === "update") {
      q = q.update(args.values);
      for (const [k, v] of Object.entries(args.match)) q = q.eq(k, v);
      q = q.select();
      const { data, error } = args.single ? await q.maybeSingle() : await q;
      if (error) throw error;
      return { data };
    }
    if (args.type === "delete") {
      q = q.delete();
      for (const [k, v] of Object.entries(args.match)) q = q.eq(k, v);
      const { error } = await q;
      if (error) throw error;
      return { data: true };
    }
    return { error: { message: "Unknown query type" } };
  } catch (e: any) {
    return { error: { message: e?.message ?? "Request failed" } };
  }
}

// Browser-side baseQuery — anon key, subject to RLS. Used by every
// customer-facing api slice (catalog, basket, orders-for-self, profile, likes).
export const supabaseBaseQuery: BaseQueryFn<SbArgs, unknown, { message: string }> = async (args) => {
  if (!supabase) return { error: { message: NOT_CONFIGURED } };
  return runSbQuery(supabase, args);
};
