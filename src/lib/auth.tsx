"use client";
import { t as tr } from "@/lib/i18n";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Session } from "@supabase/supabase-js";

type AuthCtx = {
  session: Session | null;
  loading: boolean;
  isAdmin: boolean;
  sendOtp: (phone: string) => Promise<{ error?: string }>;
  verifyOtp: (phone: string, token: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session?.user) { setIsAdmin(false); return; }
    supabase.from("profiles").select("is_admin").eq("id", session.user.id).maybeSingle()
      .then(({ data }) => setIsAdmin(!!data?.is_admin));
  }, [session?.user?.id]);

  const value = useMemo<AuthCtx>(() => ({
    session, loading, isAdmin,
    sendOtp: async (phone: string) => {
      const res = await fetch("/api/auth/otp", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send", phone }),
      });
      const data = await res.json();
      return res.ok ? {} : { error: data.error ?? tr("ارسال کد با خطا مواجه شد") };
    },
    verifyOtp: async (phone: string, token: string) => {
      if (!supabase) return { error: "Supabase not configured" };
      const res = await fetch("/api/auth/otp", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", phone, code: token }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data.error ?? tr("کد وارد شده صحیح نیست") };
      const { error } = await supabase.auth.setSession({ access_token: data.access_token, refresh_token: data.refresh_token });
      return error ? { error: error.message } : {};
    },
    signOut: async () => { await supabase?.auth.signOut(); },
  }), [session, loading, isAdmin]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
