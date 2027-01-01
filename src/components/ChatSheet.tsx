"use client";
import { t as tr } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion } from "framer-motion";
import { Mic, Send, Sparkles, X } from "lucide-react";
import VoiceOverlay from "./VoiceOverlay";
import { useGetProductsQuery } from "@/store/api/catalogApi";
import { useAddToCartMutation } from "@/store/api/basketApi";
import { useAuth } from "@/lib/auth";
import { toman } from "@/lib/format";

type Msg = { role: "user" | "assistant"; content: string; show?: string[]; added?: string[] };

function Bars({ live }: { live: boolean }) {
  return (
    <span className="flex h-4 items-center gap-[3px]" dir="ltr" aria-hidden>
      {Array.from({ length: 14 }, (_, n) => <motion.i key={n} className="h-full w-[3px] rounded-full bg-emerald-400"
        animate={{ scaleY: live ? [0.2, 1, 0.3] : [0.15, 0.4, 0.15] }} transition={{ duration: live ? 0.6 : 1.8, delay: n * 0.07, repeat: Infinity }} />)}
    </span>
  );
}

export default function ChatSheet({ first, onClose }: { first: string; onClose: () => void }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [voice, setVoice] = useState(false);
  const { data: products = [] } = useGetProductsQuery();
  const [add] = useAddToCartMutation();
  const { session } = useAuth();
  const end = useRef<HTMLDivElement>(null);
  const sent = useRef(false);

  async function send(content: string) {
    if (!content.trim() || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content }];
    setMsgs(next); setText(""); setBusy(true);
    try {
      const res = await fetch("/api/ai/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: next }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      const added: string[] = [];
      let note = "";
      for (const a of d.add) {
        const p = products.find((x) => x.slug === a.slug);
        if (!p) continue;
        if (!session?.user) { note = tr("(برای افزودن به سبد ابتدا وارد شوید)"); break; }
        await add({ user_id: session.user.id, product_id: p.id, quantity: a.qty, selected_options: {}, unit_price: p.price, product: { name: p.name, image_url: p.image_url, slug: p.slug } }).unwrap();
        added.push(`${a.qty} × ${p.name}`);
      }
      setMsgs([...next, { role: "assistant", content: d.reply + note, show: d.show, added }]);
    } catch (e: any) {
      setMsgs([...next, { role: "assistant", content: e.message ?? tr("خطا") }]);
    }
    setBusy(false);
  }
  useEffect(() => { if (first && !sent.current && products.length) { sent.current = true; send(first); } }, [first, products.length]); // eslint-disable-line
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);

  return createPortal(
    <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} transition={{ type: "spring", damping: 28, stiffness: 260 }}
      className="fixed inset-0 z-[120] mx-auto flex max-w-md flex-col" style={{ background: "var(--bg)" }}>
      <header className="flex items-center gap-3 p-4">
        <div className="relative h-11 w-11">
          <motion.span className="absolute inset-0 rounded-full blur-[2px]" style={{ background: "conic-gradient(#34d399,#a3e635,#22d3ee,#34d399)" }} animate={{ rotate: 360, scale: busy ? [1, 1.25, 1] : 1 }} transition={{ rotate: { duration: 3, repeat: Infinity, ease: "linear" }, scale: { duration: 0.9, repeat: Infinity } }} />
          <Sparkles size={18} className="absolute inset-0 m-auto text-emerald-950" />
        </div>
        <div className="flex-1"><b className="block">{tr("دستیار سفارش")}</b><Bars live={busy} /></div>
        <button onClick={onClose} aria-label={tr("بستن")}><X /></button>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto px-4">
        {!msgs.length && (
          <div className="flex flex-col items-center gap-3 pt-10">
            <b className="text-lg">{tr("چی میل دارید؟")}</b>
            {[tr("یه نوشیدنی خنک پیشنهاد بده"), tr("پرطرفدارها کدومن؟"), tr("یه چیز شیرین می‌خوام")].map((c, n) => (
              <motion.button key={c} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + n * 0.1, type: "spring" }} whileTap={{ scale: 0.92 }} onClick={() => send(c)} className="card rounded-full px-5 py-2.5 text-sm">✨ {c}</motion.button>
            ))}
          </div>
        )}
        {msgs.map((m, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 14, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="space-y-2">
            <p className={`w-fit max-w-[85%] rounded-2xl px-4 py-2 text-sm leading-7 ${m.role === "user" ? "ms-auto" : ""}`} style={m.role === "user" ? { background: "var(--brand)", color: "#fff" } : { background: "var(--card)" }} dir="auto">{m.content}</p>
            {m.show?.map((s) => { const p = products.find((x) => x.slug === s); return p && (
              <Link key={s} href={`/product/${s}`} onClick={onClose} className="card flex items-center gap-3 p-2 text-sm">
                <img src={p.image_url} alt="" className="h-12 w-12 object-contain" /><span className="flex-1 truncate">{p.name}</span><b>{toman(p.price)}</b>
              </Link>); })}
            {!!m.added?.length && <Link href="/basket" onClick={onClose} className="card block p-3 text-sm font-bold" style={{ color: "var(--brand)" }}>✓ {m.added.join(tr("،"))}{" "}{tr("— مشاهده سبد")}</Link>}
          </motion.div>
        ))}
        {busy && <div className="card w-fit px-4 py-3"><Bars live /></div>}
        <div ref={end} />
      </div>
      <div className="flex gap-2 p-3 pb-6">
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send(text)} placeholder={tr("پیام شما…")} className="card flex-1 px-4 py-3 text-sm outline-none" />
        <motion.button key={text ? "send" : "mic"} initial={{ scale: 0.4, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} whileTap={{ scale: 0.8 }}
          onClick={() => (text.trim() ? send(text) : setVoice(true))} aria-busy={busy} disabled={busy} aria-label={text ? tr("ارسال") : tr("ورودی صوتی")}
          className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-lime-300 text-emerald-950 shadow-[0_0_24px_-4px_#34d399]">
          {!text && <motion.span aria-hidden className="absolute inset-0 rounded-full border-2 border-emerald-400" animate={{ scale: [1, 1.5], opacity: [0.8, 0] }} transition={{ duration: 1.4, repeat: Infinity }} />}
          {text ? <Send size={18} /> : <Mic size={20} />}
        </motion.button>
        <VoiceOverlay open={voice} onClose={() => setVoice(false)} onResult={send} />
      </div>
    </motion.div>, document.body);
}
