"use client";
import { t as tr } from "@/lib/i18n";
import ChatSheet from "./ChatSheet";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, Sparkles, X, Loader2, Mic } from "lucide-react";
import VoiceOverlay from "./VoiceOverlay";
import { useGetProductsQuery } from "@/store/api/catalogApi";
import ProductCard from "./ProductCard";

/**
 * Search field with an "AI mode" pill inside it (as in the reference UI).
 * Normal mode: instant client-side filter of the menu.
 * AI mode: sends the free-text request to /api/ai/search (OpenRouter) and shows
 * the assistant's short reply plus the matching products.
 */
export default function SearchBar() {
  const { data: products } = useGetProductsQuery();
  const [q, setQ] = useState("");
  const [ai, setAi] = useState(false);
  const [loading, setLoading] = useState(false);
  const [aiResult, setAiResult] = useState<{ reply: string; slugs: string[] } | null>(null);
  const [error, setError] = useState("");
  const [voice, setVoice] = useState(false);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (ai || !t) return [];
    return (products ?? []).filter((p) =>
      [p.name, p.description, ...(p.tags ?? [])].some((v) => v?.toLowerCase().includes(t))
    ).slice(0, 6);
  }, [q, ai, products]);

  const aiProducts = useMemo(
    () => (aiResult?.slugs ?? []).map((s) => products?.find((p) => p.slug === s)).filter(Boolean) as NonNullable<typeof products>,
    [aiResult, products]
  );

  const [chat, setChat] = useState<string | null>(null);
  async function askAi(text?: string, _unused = false) {
    const query = (text ?? q).trim();
    if (!query || loading) return;
    setLoading(true); setError(""); setAiResult(null);
    try {
      const res = await fetch("/api/ai/search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? tr("خطا"));
      setAiResult(data);
    } catch (e: any) { setError(e.message); }
    setLoading(false);
  }

  function clear() { setQ(""); setAiResult(null); setError(""); }
  const open = (ai && (loading || aiResult || error)) || (!ai && q.trim().length > 0);

  return (
    <div className="space-y-3">
      <VoiceOverlay open={voice} onClose={() => setVoice(false)} onResult={(t) => setChat(t)} />
      {chat !== null && <ChatSheet first={chat} onClose={() => { setChat(null); setAi(false); }} />}
      <motion.div layout className="card flex items-center gap-2 pl-4 pr-1.5 py-1.5" style={{ borderRadius: 999 }}>
        <Search size={18} style={{ color: "var(--muted)" }} className="shrink-0" />
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); if (ai) setAiResult(null); }}
          onKeyDown={(e) => { if (e.key === "Enter" && ai) setChat(q.trim()); }}
          placeholder={ai ? tr("مثلاً: یه نوشیدنی خنک و شیرین می‌خوام…") : tr("جستجوی قهوه، شیرینی…")}
          className="flex-1 min-w-0 bg-transparent outline-none text-sm py-2"
          enterKeyHint={ai ? "send" : "search"}
        />
        <AnimatePresence>
          {q && (
            <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} onClick={clear} aria-label={tr("پاک کردن")} className="h-7 w-7 rounded-full flex items-center justify-center" style={{ background: "var(--border)" }}>
              <X size={14} />
            </motion.button>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {ai && (
            <motion.button type="button" initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} whileTap={{ scale: 0.85 }}
              onClick={() => setVoice(true)} aria-label={tr("ورودی صوتی")} className="h-9 w-9 shrink-0 rounded-full flex items-center justify-center" style={{ background: "var(--border)" }}>
              <Mic size={16} />
            </motion.button>
          )}
        </AnimatePresence>
        <motion.button
          type="button"
          onClick={() => { setAi(true); setChat(q.trim()); setQ(""); }}
          onDoubleClick={() => { setAi(false); setAiResult(null); }}
          whileTap={{ scale: 0.92 }}
          className="shrink-0 flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold"
          style={{ background: ai ? "var(--brand)" : "color-mix(in srgb, var(--brand) 18%, transparent)", color: ai ? "#fff" : "var(--brand)" }}
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <motion.span animate={ai ? { rotate: [0, 180, 360] } : {}} transition={{ duration: 0.6 }}><Sparkles size={14} /></motion.span>}
          {ai ? (q.trim() ? tr("بپرس") : tr("حالت هوشمند ✓")) : tr("حالت هوشمند")}
        </motion.button>
      </motion.div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden space-y-3">
            {ai && loading && <div className="card p-4 text-sm flex items-center gap-2" style={{ color: "var(--muted)" }}><Loader2 size={16} className="animate-spin" />{" "}{tr("دستیار در حال انتخاب بهترین‌هاست…")}</div>}
            {ai && error && <div className="card p-4 text-sm text-red-500">{error}</div>}
            {ai && aiResult && (
              <>
                {aiResult.reply && (
                  <div className="card p-4 text-sm leading-7 flex gap-2"><Sparkles size={16} className="shrink-0 mt-1" color="var(--brand)" />{aiResult.reply}</div>
                )}
                {aiProducts.length > 0 && <div className="grid grid-cols-2 gap-3">{aiProducts.map((p) => <ProductCard key={p.slug} product={p} />)}</div>}
              </>
            )}
            {!ai && (filtered.length > 0
              ? <div className="grid grid-cols-2 gap-3">{filtered.map((p) => <ProductCard key={p.id} product={p} />)}</div>
              : <p className="text-sm px-2" style={{ color: "var(--muted)" }}>{tr("محصولی با این عبارت پیدا نشد. «حالت هوشمند» را امتحان کنید.")}</p>)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
