"use client";
import { t as tr, locale } from "@/lib/i18n";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { animate, motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowDownLeft, ArrowUpRight, Wifi } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { toman } from "@/lib/format";

export default function WalletPage() {
  const { session } = useAuth();
  const [tx, setTx] = useState<any[]>([]);
  const [due, setDue] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const uid = session?.user?.id;
  const [shown, setShown] = useState(0);
  const [flip, setFlip] = useState(false);
  const mx = useMotionValue(0), my = useMotionValue(0);
  const rx = useSpring(my), ry = useSpring(mx);
  const shine = useTransform(ry, [-20, 20], ["0%", "100%"]);
  const balance = tx.reduce((s, t) => s + Number(t.amount), 0);
  useEffect(() => animate(0, balance, { duration: 1.2, ease: "easeOut", onUpdate: (v) => setShown(Math.round(v)) }).stop, [balance]);

  const load = useCallback(async () => {
    if (!supabase || !uid) return;
    const a = await supabase.from("wallet_transactions").select("*").eq("user_id", uid).order("created_at", { ascending: false });
    const b = await supabase.from("orders").select("id,total").eq("user_id", uid).eq("status", "pending");
    setTx(a.data ?? []);
    setDue((b.data ?? []).filter((o) => !a.data?.some((t) => t.order_id === o.id)));
    setMsg(a.error?.message ?? "");
  }, [uid]);
  useEffect(() => { load(); }, [load]);

  async function pay(id: string) {
    const { error } = await supabase!.rpc("pay_with_wallet", { p_order: id });
    await load();
    if (error) setMsg(error.message);
  }

  if (!uid) return <div className="p-6 text-center"><Link href="/login">{tr("ورود به حساب")}</Link></div>;
  const sum = (sign: number) => tx.reduce((s, t) => s + (Math.sign(Number(t.amount)) === sign ? Math.abs(Number(t.amount)) : 0), 0);
  const face = "absolute inset-0 rounded-3xl p-5 text-white [backface-visibility:hidden] overflow-hidden";
  const skin = { background: "linear-gradient(135deg,#0f172a,#14532d 55%,#b45309)" };

  return (
    <div className="p-4 space-y-5">
      <div style={{ perspective: 1000 }} className="pt-3">
        <motion.div className="relative h-52 cursor-pointer" style={{ rotateX: rx, transformStyle: "preserve-3d" }} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); mx.set(((e.clientX - r.left) / r.width - 0.5) * 30); my.set((0.5 - (e.clientY - r.top) / r.height) * 30); }}
          onPointerLeave={() => { mx.set(0); my.set(0); }} onClick={() => setFlip(!flip)}>
          <motion.div className="h-full w-full" style={{ rotateY: ry, transformStyle: "preserve-3d" }}>
            <motion.div className="relative h-full w-full" style={{ transformStyle: "preserve-3d" }} animate={{ rotateY: flip ? 180 : 0 }} transition={{ type: "spring", stiffness: 90, damping: 14 }}>
              <div className={face + " shadow-2xl"} style={skin}>
                <motion.div className="absolute -inset-10 opacity-40 mix-blend-overlay" style={{ background: "linear-gradient(115deg,transparent 35%,#a5f3fc 45%,#f0abfc 55%,transparent 65%)", x: shine }} />
                <div className="flex justify-between"><span className="h-8 w-11 rounded-md bg-gradient-to-br from-amber-200 to-amber-500" /><Wifi className="rotate-90" /></div>
                <p className="mt-7 text-xs text-white/60">{tr("موجودی کیف پول")}</p>
                <p className="num text-4xl font-black">{toman(shown)}</p>
                <p className="mt-3 text-xs tracking-widest text-white/60" dir="ltr">BREW PAY •••• {uid.slice(-4).toUpperCase()}</p>
              </div>
              <div className={face} style={{ ...skin, transform: "rotateY(180deg)" }}>
                <div className="-mx-5 mt-2 h-10 bg-black/60" />
                <div className="mt-6 space-y-3 text-sm"><p>{tr("کل شارژ:")}{" "}<b>{toman(sum(1))}</b></p><p>{tr("کل خرید:")}{" "}<b>{toman(sum(-1))}</b></p></div>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
        <p className="mt-2 text-center text-[11px] opacity-50">{tr("برای چرخاندن کارت ضربه بزنید")}</p>
      </div>
      {msg && <p className="text-sm text-red-500">{msg}</p>}
      {due.map((o) => (
        <motion.div key={o.id} layout className="card flex items-center justify-between border-2 border-dashed border-amber-400 p-3 text-sm">
          <span>{tr("سفارش #")}{o.id.slice(0, 6)}<b className="block">{toman(Number(o.total))}</b></span>
          <button onClick={() => pay(o.id)} className="rounded-full bg-amber-400 px-5 py-2 font-bold text-amber-950">{tr("پرداخت")}</button>
        </motion.div>
      ))}
      <h2 className="font-bold">{tr("تراکنش‌ها")}</h2>
      {!tx.length && <p className="card p-6 text-center text-sm opacity-60">{tr("👛 هنوز تراکنشی ندارید")}</p>}
      {tx.map((t, i) => {
        const up = Number(t.amount) > 0;
        return (
          <motion.div key={t.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 8) * 0.06 }} className="card flex items-center gap-3 p-3 text-sm">
            <span className={"grid h-10 w-10 place-items-center rounded-full " + (up ? "bg-emerald-500/15 text-emerald-600" : "bg-rose-500/15 text-rose-500")}>{up ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}</span>
            <span className="flex-1">{t.note}<span className="block text-[11px] opacity-50">{new Date(t.created_at).toLocaleDateString(locale)}</span></span>
            <b dir="ltr" className={up ? "text-emerald-600" : "text-rose-500"}>{up ? "+" : ""}{Number(t.amount).toLocaleString("en-US")}</b>
          </motion.div>
        );
      })}
    </div>
  );
}
