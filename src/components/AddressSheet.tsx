"use client";
import { t as tr } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { Search, LocateFixed, X, Loader2, Home, Briefcase, MapPin } from "lucide-react";
import { searchPlaces, reverseGeocode, type GeoHit } from "@/lib/geo";
import type { MapApi } from "./LeafletMap";

const LeafletMap = dynamic(() => import("./LeafletMap"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse" style={{ background: "var(--border)" }} /> });

const TEHRAN: [number, number] = [35.7219, 51.3347];
const LABELS = [{ v: tr("خانه"), i: Home }, { v: tr("محل کار"), i: Briefcase }, { v: tr("دیگر"), i: MapPin }];

export type AddressDraft = { label: string; line1: string; line2?: string; lat: number; lng: number };

/** Bottom-sheet address picker: search, drag/tap the pin, "my location", auto-filled readable address. */
export default function AddressSheet({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (a: AddressDraft) => Promise<void> | void }) {
  const [pos, setPos] = useState<[number, number]>(TEHRAN);
  const [label, setLabel] = useState(tr("خانه"));
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<GeoHit[]>([]);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const api = useRef<MapApi | null>(null);
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [open]);

  async function moved(la: number, ln: number) {
    setPos([la, ln]);
    setBusy(true);
    setLine1(await reverseGeocode(la, ln));
    setBusy(false);
  }

  function onSearch(v: string) {
    setQ(v);
    clearTimeout(t.current);
    if (v.trim().length < 3) { setHits([]); return; }
    t.current = setTimeout(async () => setHits(await searchPlaces(v)), 450);
  }

  function locate() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { api.current?.flyTo(p.coords.latitude, p.coords.longitude); moved(p.coords.latitude, p.coords.longitude); setLocating(false); },
      () => setLocating(false), { enableHighAccuracy: true, timeout: 8000 });
  }

  async function save() {
    if (!line1.trim()) return;
    setSaving(true);
    await onSave({ label, line1: line1.trim(), line2: line2.trim() || undefined, lat: pos[0], lng: pos[1] });
    setSaving(false); setLine1(""); setLine2(""); setQ(""); setHits([]);
    onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-[80] bg-black/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            className="fixed bottom-0 left-0 right-0 z-[90] mx-auto max-w-md max-h-[92dvh] overflow-y-auto rounded-t-[32px] p-4 pb-[max(20px,env(safe-area-inset-bottom))] space-y-3"
            style={{ background: "var(--bg)" }}
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 300, damping: 32 }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold">{tr("افزودن آدرس جدید")}</h2>
              <button onClick={onClose} className="h-8 w-8 rounded-full card-flat flex items-center justify-center" aria-label={tr("بستن")}><X size={16} /></button>
            </div>

            <div className="relative">
              <div className="card-flat flex items-center gap-2 px-3 py-2.5" style={{ borderRadius: 999 }}>
                <Search size={16} style={{ color: "var(--muted)" }} />
                <input value={q} onChange={(e) => onSearch(e.target.value)} placeholder={tr("جستجوی محله، خیابان یا مکان…")} className="flex-1 bg-transparent outline-none text-sm" />
              </div>
              {hits.length > 0 && (
                <div className="absolute z-20 left-0 right-0 mt-2 card p-1.5 max-h-52 overflow-y-auto">
                  {hits.map((h, i) => (
                    <button key={i} className="w-full text-start text-xs leading-6 px-3 py-2 rounded-xl hover:bg-black/5"
                      onClick={() => { setHits([]); setQ(h.label.split(tr("،"))[0]); api.current?.flyTo(h.lat, h.lng); moved(h.lat, h.lng); }}>
                      {h.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative h-60 rounded-3xl overflow-hidden" style={{ boxShadow: "0 0 0 1px var(--border)" }}>
              <LeafletMap lat={pos[0]} lng={pos[1]} onChange={moved} apiRef={api} />
              <motion.button whileTap={{ scale: 0.88 }} onClick={locate} aria-label={tr("موقعیت من")}
                className="absolute bottom-3 right-3 z-[400] h-11 w-11 rounded-full flex items-center justify-center text-white shadow-lg" style={{ background: "var(--brand)" }}>
                {locating ? <Loader2 size={18} className="animate-spin" /> : <LocateFixed size={18} />}
              </motion.button>
              <div className="absolute top-3 left-3 right-3 z-[400] pointer-events-none">
                <span className="inline-block text-[11px] font-bold px-3 py-1.5 rounded-full bg-black/55 text-white backdrop-blur">{tr("پین را جابه‌جا کنید یا روی نقشه بزنید")}</span>
              </div>
            </div>

            <div className="flex gap-2">
              {LABELS.map(({ v, i: Icon }) => (
                <button key={v} onClick={() => setLabel(v)} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-full text-xs font-bold transition-colors"
                  style={{ background: label === v ? "var(--brand)" : "var(--card)", color: label === v ? "#fff" : "var(--text)", boxShadow: "0 0 0 1px var(--border)" }}>
                  <Icon size={14} /> {v}
                </button>
              ))}
            </div>

            <div className="relative">
              <textarea value={line1} onChange={(e) => setLine1(e.target.value)} rows={2} placeholder={tr("آدرس (با جابه‌جایی پین خودکار پر می‌شود)")} className="w-full card-flat px-4 py-3 text-sm outline-none resize-none" style={{ borderRadius: 20 }} />
              {busy && <Loader2 size={14} className="absolute top-3 left-3 animate-spin" style={{ color: "var(--muted)" }} />}
            </div>
            <input value={line2} onChange={(e) => setLine2(e.target.value)} placeholder={tr("پلاک، واحد، طبقه (اختیاری)")} className="w-full card-flat px-4 py-3 text-sm outline-none" style={{ borderRadius: 999 }} />

            <motion.button whileTap={{ scale: 0.97 }} onClick={save} disabled={saving || !line1.trim()}
              className="w-full py-3.5 rounded-full font-bold text-white disabled:opacity-50" style={{ background: "var(--brand)" }}>
              {saving ? tr("در حال ذخیره…") : tr("ذخیره آدرس")}
            </motion.button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
