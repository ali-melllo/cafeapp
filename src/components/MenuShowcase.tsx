"use client";
import { lang } from "@/lib/i18n";
import { t as tr } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useMotionValue, useScroll, useSpring, useTransform, useReducedMotion, type MotionValue } from "framer-motion";
import { ArrowLeft, Check, Plus, Sparkles, Star } from "lucide-react";
import { useGetCategoriesQuery, useGetProductsQuery, useGetReviewsQuery, type Product } from "@/store/api/catalogApi";
import { useAddToCartMutation } from "@/store/api/basketApi";
import { useAuth } from "@/lib/auth";
import { toman } from "@/lib/format";
import CategoryPills from "./CategoryPills";

const spring = { type: "spring", stiffness: 90, damping: 17, mass: 1 } as const;
const rise = { hidden: { opacity: 0, y: 28, filter: "blur(8px)" }, show: { opacity: 1, y: 0, filter: "blur(0px)", transition: spring } };
const ROW = 84, RANGE = 240;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** The first three are always visible; the rest swing in as you scroll. */
function Card({ p, i, q, onOpen }: { p: Product; i: number; q: MotionValue<number>; onOpen: () => void }) {
  const hidden = useTransform(q, (v) => (i < 3 ? 1 : clamp(v * 2.5 - (Math.min(i, 6) - 3) * 0.15)));
  const rotateX = useTransform(hidden, [0, 1], [-60, 0]);
  return (
    <motion.div layout style={{ opacity: hidden, rotateX, height: ROW }} className="pt-2">
      <motion.button onClick={onOpen} whileTap={{ scale: 0.96 }} initial={{ opacity: 0, x: 80, rotateY: -30 }} animate={{ opacity: 1, x: 0, rotateY: 0 }}
        transition={{ ...spring, delay: Math.min(i, 3) * 0.09 }}
        className="relative ml-6 flex h-full w-[calc(100%-1.5rem)] items-center gap-2 rounded-2xl border border-black/10 dark:border-white/10 bg-gradient-to-r from-white to-white/70 dark:from-white/[.12] dark:to-white/[.03] pl-14 pr-3 text-left shadow-[0_10px_24px_-14px_rgba(0,0,0,.6)]">
        <img src={p.image_url} alt="" className="absolute -left-6 h-[4.5rem] w-[4.5rem] object-contain drop-shadow-[0_8px_8px_rgba(0,0,0,.7)]" />
        <span className="min-w-0 flex-1">
          <b className="block truncate text-sm">{p.name}</b>
          <span className="text-xs text-amber-500 dark:text-yellow-300">★ {p.rating}</span>
          <span className="text-[10px] text-neutral-500 dark:text-white/40"> ({p.rating_count})</span>
        </span>
        <span className="shrink-0 rounded-full bg-emerald-400 px-3 py-1 text-[11px] font-bold text-emerald-950">{toman(p.price)}</span>
      </motion.button>
    </motion.div>
  );
}

const glow = (color: string) => `radial-gradient(closest-side, ${color}, transparent)`;

// wavy top edge: high on the left (name), low on the right (room for the plate)
const EDGE = "M0 7 C0 2 3 0 8 0 H38 C50 0 46 27 62 29 S84 21 100 28";
const MASK = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 30" preserveAspectRatio="none"><path d="${EDGE} V30 H0Z"/></svg>`)}"), linear-gradient(#000,#000)`;

/** Layered emerald light: drifting blobs, a breathing halo behind the plate, slow rings and rising sparks. */
function Backdrop({ detail, dim, hue, still }: { detail: boolean; dim: MotionValue<number>; hue: number; still: boolean }) {
  const opacity = useTransform(dim, [0, 1], [1, 0.45]);
  const loop = (duration: number) => ({ duration, repeat: Infinity, ease: "easeInOut" as const });
  return (
    <motion.div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden bg-[#f3faf4] dark:bg-[#020805]" style={{ opacity }}>
      <motion.div className="absolute aspect-square w-[150%]" style={{ left: "-25%", top: "-6%" }}
        animate={{ x: detail ? "17%" : "0%", y: detail ? "-10%" : "0%" }} transition={spring}>
        <motion.div className="absolute inset-0" style={{ background: glow("rgba(22,163,92,.75)") }}
          animate={still ? {} : { scale: [1, 1.1, 1], opacity: [0.8, 1, 0.8] }} transition={loop(5)} />
        <motion.div key={hue} className="absolute inset-[22%]" style={{ background: glow("rgba(110,231,160,.8)") }}
          initial={{ scale: 0.3, opacity: 1 }} animate={{ scale: 1.9, opacity: 0 }} transition={{ duration: 1.1, ease: "easeOut" }} />
        {[18, 8].map((inset, n) => (
          <motion.div key={inset} className="absolute rounded-full border border-dashed border-emerald-600/20 dark:border-emerald-300/15" style={{ inset: `${inset}%` }}
            animate={still ? {} : { rotate: n ? -360 : 360 }} transition={{ duration: 60 + n * 30, repeat: Infinity, ease: "linear" }} />
        ))}
      </motion.div>
      <motion.div className="absolute -left-1/3 top-1/3 aspect-square w-full" style={{ background: glow("rgba(13,148,136,.45)") }}
        animate={still ? {} : { x: [0, 70, 0], y: [0, -50, 0] }} transition={loop(11)} />
      <motion.div className="absolute -right-1/3 bottom-0 aspect-square w-full" style={{ background: glow("rgba(132,204,22,.22)") }}
        animate={still ? {} : { x: [0, -60, 0], y: [0, -80, 0] }} transition={loop(14)} />
      {!still && Array.from({ length: 14 }, (_, n) => (
        <motion.span key={n} className="absolute h-1 w-1 rounded-full bg-emerald-200" style={{ left: `${(n * 37 + 9) % 100}%`, top: `${20 + ((n * 53) % 70)}%` }}
          animate={{ y: [0, -90], opacity: [0, 0.7, 0] }} transition={{ duration: 4 + (n % 5), delay: (n % 7) * 0.6, repeat: Infinity, ease: "linear" }} />
      ))}
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-white dark:from-black to-transparent" />
    </motion.div>
  );
}

export default function MenuShowcase() {
  const { data } = useGetProductsQuery();
  return data?.length ? <Stage items={data} /> : <div className="h-dvh bg-black" />;
}

function Stage({ items }: { items: Product[] }) {
  const router = useRouter();
  const { session } = useAuth();
  const { data: cats } = useGetCategoriesQuery();
  const [add, { isLoading }] = useAddToCartMutation();
  const [at, setAt] = useState(0);
  const [detail, setDetail] = useState(false);
  const [shot, setShot] = useState("");
  const [opts, setOpts] = useState<Record<string, string>>({});
  const [fly, setFly] = useState(0);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");
  const still = useReducedMotion();
  const scroller = useRef<HTMLDivElement>(null);
  const swiped = useRef(false);
  const p = items[at] ?? items[0];
  const { data: reviews } = useGetReviewsQuery(p.id, { skip: !detail });

  // scroll drives everything; `mix` fades that influence out while the detail view is open
  const { scrollY } = useScroll({ container: scroller });
  const mix = useSpring(1, { stiffness: 90, damping: 20 });
  useEffect(() => { mix.set(detail ? 0 : 1); }, [detail, mix]);
  const q = useTransform(scrollY, (v) => clamp(v / RANGE));
  const smooth = useSpring(q, { stiffness: 200, damping: 30 });
  const k = useTransform([smooth, mix], ([a, m]: number[]) => a * m);
  const scale = useTransform(k, [0, 1], [1, 0.62]);
  const y = useTransform(k, [0, 1], [0, -70]);
  const opacity = useTransform(k, [0, 0.5, 1], [1, 0.7, 0.1]);
  const spin = useTransform(k, [0, 1], [0, -70]);
  const tiltX = useTransform(k, [0, 1], [0, 38]);
  const heroFade = useTransform(smooth, [0, 0.45], [1, 0]);

  // finger tilt on the zoomed plate
  const px = useMotionValue(0), py = useMotionValue(0);
  const rx = useSpring(py, spring), ry = useSpring(px, spring);

  const options = p.options ?? [];
  const chosen = Object.fromEntries(options.filter((o) => o.choices.length).map((o) => [o.name, opts[o.name] ?? o.choices[0].label]));
  const price = Number(p.price) + options.reduce((s, o) => s + Number(o.choices.find((c) => c.label === chosen[o.name])?.delta ?? 0), 0);
  const category = cats?.find((c) => c.id === p.category_id)?.name;

  const reset = () => { setShot(""); setOpts({}); setAdded(false); setError(""); px.set(0); py.set(0); };
  const pick = (i: number) => { setAt((i + items.length) % items.length); reset(); };
  const open = (i: number) => { pick(i); setDetail(true); };

  async function buy() {
    if (!session?.user) return router.push("/login");
    setError("");
    try {
      await add({ user_id: session.user.id, product_id: p.id, unit_price: price, selected_options: chosen, product: { name: p.name, image_url: p.image_url, slug: p.slug } }).unwrap();
      setFly((n) => n + 1); setAdded(true);
    } catch (e: any) { setError(e.message ?? tr("خطا")); }
  }

  return (
    <div dir="ltr" className="relative mx-auto flex h-[calc(100dvh-9.75rem)] max-w-md flex-col overflow-hidden text-neutral-900 dark:text-white">
      <Backdrop detail={detail} dim={smooth} hue={at} still={!!still} />

      <div className="relative z-30 shrink-0 px-4 pt-2"><CategoryPills /></div>

      <div className="relative min-h-0 flex-1" style={{ perspective: 900 }}>
        {/* the plate: one element for both screens, so the zoom is continuous */}
        <motion.div className="pointer-events-none absolute aspect-square" initial={false}
          animate={detail ? { left: "40%", top: 0, width: "92%" } : { left: "22%", top: 4, width: "56%" }} transition={spring}>
          <motion.div className="h-full w-full" style={{ scale, y, opacity, rotate: spin, rotateX: tiltX }}>
            <motion.div className="h-full w-full" style={{ rotateX: rx, rotateY: ry }} animate={{ rotate: detail ? 28 : 0 }} transition={spring}>
              <AnimatePresence mode="popLayout">
                <motion.img key={shot || p.id} src={shot || p.image_url} alt={p.name} className="h-full w-full object-contain drop-shadow-[0_30px_28px_rgba(0,0,0,.85)]"
                  initial={{ opacity: 0, rotate: -140, scale: 0.4, x: "60%" }} animate={{ opacity: 1, rotate: 0, scale: 1, x: 0, y: still ? 0 : [0, -6, 0] }}
                  exit={{ opacity: 0, rotate: 140, scale: 0.4, x: "-60%" }} transition={{ ...spring, y: { duration: 4, repeat: Infinity, ease: "easeInOut" } }} />
              </AnimatePresence>
            </motion.div>
          </motion.div>
        </motion.div>

        {/* browse: scroll morphs the row into a list; only a click zooms in */}
        <motion.div ref={scroller} animate={{ opacity: detail ? 0 : 1, y: detail ? 60 : 0 }}
          onPanStart={() => (swiped.current = true)}
          onPanEnd={(_, i) => { if (q.get() < 0.2 && Math.abs(i.offset.x) > 50 && Math.abs(i.offset.x) > Math.abs(i.offset.y)) pick(at + (i.offset.x < 0 ? 1 : -1)); }}
          onPointerDownCapture={() => (swiped.current = false)}
          className={`absolute inset-0 touch-pan-y overflow-y-auto overflow-x-hidden overscroll-contain px-4 [mask-image:linear-gradient(transparent,#000_8%,#000_90%,transparent)] ${detail ? "pointer-events-none" : ""}`}>
          <button aria-label={p.name} onClick={() => !swiped.current && open(at)} className="block w-full pt-[60%]" />
          <motion.div style={{ opacity: heroFade }} className="h-14 pt-1 text-center">
            <motion.p key={p.id} initial={{ opacity: 0, y: 14, letterSpacing: "0.2em" }} animate={{ opacity: 1, y: 0, letterSpacing: "0em" }} className="text-sm font-bold">{p.name}</motion.p>
          </motion.div>
          <div style={{ minHeight: `calc(100% + ${RANGE - 160}px)`, perspective: 800 }}>
            {[...items.slice(at), ...items.slice(0, at)].map((x, i) => <Card key={x.id} p={x} i={i} q={smooth} onOpen={() => !swiped.current && open((at + i) % items.length)} />)}
          </div>
        </motion.div>

        <AnimatePresence>
          {detail && (
            <motion.section key="detail" className="absolute inset-0 flex flex-col" initial="hidden" animate="show" exit={{ opacity: 0, y: 40 }}
              variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.15 } } }}>
              {/* height = plate height, so nothing below can cover the image */}
              <div className="relative w-full shrink-0 pt-[66%]"
                onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); px.set(((e.clientX - r.left) / r.width - 0.5) * 24); py.set((0.5 - (e.clientY - r.top) / r.height) * 24); }}
                onPointerLeave={() => { px.set(0); py.set(0); }}>
                <motion.ul variants={rise} className="absolute left-5 top-8 w-[32%] space-y-3 text-xs font-bold">
                  {[category, ...(p.tags ?? [])].filter(Boolean).slice(0, 4).map((t) => <li key={t} className="flex items-center gap-2"><Sparkles size={11} className="shrink-0 text-emerald-400" /><span className="truncate">{t}</span></li>)}
                </motion.ul>
                <motion.button variants={rise} whileTap={{ scale: 0.85 }} onClick={() => { setDetail(false); setShot(""); }} aria-label={tr("بازگشت")} className="absolute bottom-5 left-5 rounded-xl bg-[#d9c56a] p-2.5 text-black"><ArrowLeft size={16} /></motion.button>
                <motion.div variants={rise} className="absolute bottom-4 left-20 flex gap-2">
                  {(p.gallery?.length ? [p.image_url, ...p.gallery] : []).slice(0, 4).map((g) => g && (
                    <button key={g} onClick={() => setShot(g)} className="h-10 w-10 rounded-lg bg-black/[.06] dark:bg-white/10"><img src={g} alt="" className="h-full w-full object-contain" /></button>
                  ))}
                </motion.div>
              </div>

              {/* one glass sheet: its wavy top rises on the left for the name and dips away from the plate */}
              <motion.div variants={rise} className="relative mx-2 mb-2 flex min-h-0 flex-1 flex-col" style={{ containerType: "inline-size" }}>
                {/* soft shadow cast upwards by the wave, plus a faint light on its lip */}
                <svg aria-hidden viewBox="0 0 100 30" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 w-full overflow-visible" style={{ height: "30cqw" }}>
                  <path d={EDGE} fill="none" stroke="#000" strokeOpacity=".38" strokeWidth="14" vectorEffect="non-scaling-stroke" style={{ filter: "blur(9px)", transform: "translateY(-3px)" }} />
                </svg>
                <div aria-hidden className="absolute inset-0 rounded-b-[2rem] bg-white/55 dark:bg-white/[.09] backdrop-blur-2xl" style={{ WebkitMaskImage: MASK, maskImage: MASK, WebkitMaskSize: "100% 30cqw, 100% calc(100% - 30cqw + 1px)", maskSize: "100% 30cqw, 100% calc(100% - 30cqw + 1px)", WebkitMaskPosition: "top, bottom", maskPosition: "top, bottom", WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat" }} />
                <svg aria-hidden viewBox="0 0 100 30" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 w-full overflow-visible" style={{ height: "30cqw" }}>
                  <path d={EDGE} fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                </svg>

                <div className="relative h-[30cqw] shrink-0 px-5 pt-4">
                  <h2 dir="auto" className="line-clamp-2 w-[42%] text-xl font-black leading-tight">{p.name}</h2>
                  <p className="mt-1 text-xs"><span className="text-amber-500">★</span> {p.rating} <span className="opacity-50">({p.rating_count})</span></p>
                </div>

                <div className="relative min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-5 py-2">
                  <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                    {[[`★ ${p.rating}`, lang === "en" ? "Rating" : "امتیاز"], [String(p.rating_count), lang === "en" ? "Reviews" : "نظر"], [category ?? "—", lang === "en" ? "Category" : "دسته"]].map(([v, l]) => (
                      <div key={l} className="rounded-2xl border border-black/5 dark:border-white/10 bg-white/40 dark:bg-white/[.06] px-1 py-2"><b className="block truncate text-sm">{v}</b><span className="opacity-60">{l}</span></div>
                    ))}
                  </div>
                  {!!p.tags?.length && <div className="flex flex-wrap gap-1.5">{p.tags.map((tag) => <span key={tag} className="rounded-full bg-emerald-400/15 px-3 py-1 text-[11px] font-semibold">✦ {tag}</span>)}</div>}
                  {!!p.description && <p dir="auto" className="text-sm leading-7 opacity-80">{p.description}</p>}
                  {options.map((o) => (
                    <div key={o.name} className="flex flex-wrap gap-2">
                      {o.choices.map((c) => <button key={c.label} onClick={() => { setOpts({ ...opts, [o.name]: c.label }); setAdded(false); }}
                        className={`rounded-full border px-4 py-2 text-xs font-bold ${chosen[o.name] === c.label ? "border-emerald-400 bg-emerald-400 text-emerald-950" : "border-black/10 dark:border-white/15"}`}>{c.label}</button>)}
                    </div>
                  ))}
                  <div className="border-t border-black/10 dark:border-white/10 pt-3">
                    <div className="flex justify-between text-xs font-bold"><span>{lang === "en" ? "Reviews" : "نظرات"}</span><Link href={`/product/${p.slug}`} className="underline opacity-60">{lang === "en" ? "All / write" : "همه / ثبت"}</Link></div>
                    {reviews?.slice(0, 3).map((r: any) => <p key={r.id} dir="auto" className="mt-2 text-xs opacity-80"><span className="text-amber-500">{"★".repeat(r.rating)}</span> {r.comment}</p>)}
                    {!reviews?.length && <p className="mt-2 text-xs opacity-50">{lang === "en" ? "No reviews yet." : "هنوز نظری ثبت نشده است."}</p>}
                  </div>
                  {items.length > 1 && (
                    <div className="pb-1">
                      <p className="mb-2 text-xs font-bold">{lang === "en" ? "You may also like" : "شاید دوست داشته باشید"}</p>
                      <div className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
                        {items.map((x, i) => x.id !== p.id && (
                          <button key={x.id} onClick={() => pick(i)} className="w-24 shrink-0 rounded-2xl border border-black/5 dark:border-white/10 bg-white/40 dark:bg-white/[.06] p-2 text-center">
                            <img src={x.image_url} alt="" className="mx-auto h-14 w-14 object-contain" />
                            <span className="block truncate text-[11px] font-semibold">{x.name}</span>
                            <span className="block text-[10px] opacity-60">{toman(x.price)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="relative flex shrink-0 items-center gap-3 p-3">
                  <div className="pl-2">
                    {!!p.compare_at_price && p.compare_at_price > p.price && <s className="block text-[10px] opacity-50">{toman(p.compare_at_price)}</s>}
                    <b className="num text-lg font-black">{toman(price)}</b>
                    {error && <p className="text-xs text-red-400" dir="auto">{error}</p>}
                  </div>
                  <motion.button whileTap={{ scale: 0.95 }} onClick={buy} disabled={isLoading} aria-busy={isLoading} className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-lime-300 py-4 text-base font-black text-emerald-950 shadow-[0_14px_30px_-10px_#34d399]">
                    {added ? <><Check size={18} /> {lang === "en" ? "Added" : "اضافه شد"}</> : <><Plus size={18} /> {lang === "en" ? "Add to basket" : "افزودن به سبد"}</>}
                  </motion.button>
                </div>
              </motion.div>
            </motion.section>
          )}
        </AnimatePresence>

        {fly > 0 && (
          <motion.img key={fly} src={p.image_url} alt="" className="pointer-events-none absolute z-20 w-28 object-contain"
            initial={{ left: "55%", top: "10%", scale: 1.3 }} animate={{ left: ["55%", "20%", "42%"], top: ["10%", "35%", "95%"], scale: 0.15, rotate: 360, opacity: [1, 1, 0] }} transition={{ duration: 0.9, ease: "easeInOut" }} />
        )}
      </div>
    </div>
  );
}
