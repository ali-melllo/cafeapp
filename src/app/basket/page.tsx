"use client";
import { t as tr } from "@/lib/i18n";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, Trash2, Ticket, MapPin, Check, X, ShoppingBasket, StickyNote } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useGetCartQuery, useUpdateQuantityMutation, useRemoveFromCartMutation, useClearCartMutation } from "@/store/api/basketApi";
import { usePlaceOrderMutation, useValidateDiscountCodeMutation } from "@/store/api/ordersApi";
import { useGetAddressesQuery } from "@/store/api/profileApi";
import Media from "@/components/Media";
import { toman } from "@/lib/format";

const DELIVERY_FEE = 25000;
const OPT_FA: Record<string, string> = { Small: tr("کوچک"), Medium: tr("متوسط"), Large: tr("بزرگ") };

export default function BasketPage() {
  const { session, loading } = useAuth();
  const uid = session?.user?.id ?? "";
  const router = useRouter();
  const { data: cart, isLoading } = useGetCartQuery(uid, { skip: !uid });
  const { data: addresses } = useGetAddressesQuery(uid, { skip: !uid });
  const [updateQty] = useUpdateQuantityMutation();
  const [remove] = useRemoveFromCartMutation();
  const [clearCart] = useClearCartMutation();
  const [placeOrder, { isLoading: placing }] = usePlaceOrderMutation();
  const [validateCode, { isLoading: checking }] = useValidateDiscountCodeMutation();
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<{ code: string; amount: number } | null>(null);
  const [codeMsg, setCodeMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const address = addresses?.find((a) => a.is_default) ?? addresses?.[0];
  const subtotal = useMemo(() => cart?.reduce((n, i) => n + i.unit_price * i.quantity, 0) ?? 0, [cart]);
  const discount = applied ? Math.min(applied.amount, subtotal) : 0;
  const delivery = subtotal > 0 ? DELIVERY_FEE : 0;
  const total = Math.max(subtotal - discount + delivery, 0);

  async function applyCode() {
    const c = code.trim().toUpperCase();
    if (!c) return;
    const res: any = await validateCode(c);
    const dc = res.data;
    if (!dc) { setApplied(null); setCodeMsg({ ok: false, text: tr("این کد تخفیف معتبر نیست") }); return; }
    if (dc.expires_at && new Date(dc.expires_at) < new Date()) { setCodeMsg({ ok: false, text: tr("مهلت این کد تمام شده است") }); return; }
    if (dc.max_uses && dc.used_count >= dc.max_uses) { setCodeMsg({ ok: false, text: tr("ظرفیت استفاده از این کد تمام شده") }); return; }
    if (dc.min_subtotal && subtotal < dc.min_subtotal) { setCodeMsg({ ok: false, text: `${tr("حداقل خرید برای این کد")} ${toman(dc.min_subtotal)} ${tr("است")}` }); return; }
    const amount = dc.kind === "percent" ? Math.round(subtotal * (dc.amount / 100)) : Number(dc.amount);
    setApplied({ code: c, amount });
    setCodeMsg({ ok: true, text: tr("کد تخفیف اعمال شد 🎉") });
  }

  async function checkout() {
    setError("");
    if (!uid || !cart?.length) return;
    if (!address) { setError(tr("برای ثبت سفارش ابتدا یک آدرس اضافه کنید.")); return; }
    const res: any = await placeOrder({
      user_id: uid, address_id: address.id,
      items: cart.map((c) => ({ product_id: c.product_id, name: c.product?.name, qty: c.quantity, unit_price: c.unit_price, options: c.selected_options })),
      subtotal, discount_code: applied?.code, discount_amount: discount, delivery_fee: delivery, total, note: note.trim() || undefined,
    });
    if (res.error) { setError(res.error.message ?? tr("ثبت سفارش ناموفق بود")); return; }
    await clearCart(uid);
    setDone(true);
    setTimeout(() => router.push("/profile"), 1800);
  }

  if (!loading && !uid) return (
    <div className="px-6 pt-24 text-center space-y-4">
      <div className="mx-auto h-20 w-20 rounded-[30%] flex items-center justify-center" style={{ background: "var(--hero)" }}><ShoppingBasket size={34} color="var(--hero-ink)" /></div>
      <p className="font-extrabold">{tr("برای مشاهده سبد خرید وارد شوید")}</p>
      <button onClick={() => router.push("/login")} className="px-8 py-3 rounded-full text-white font-bold" style={{ background: "var(--brand)" }}>{tr("ورود")}</button>
    </div>
  );

  const empty = !isLoading && !cart?.length;

  return (
    <div className="px-4 pt-4 space-y-4 pb-32">
      <div className="flex items-end justify-between">
        <h1 className="text-xl font-extrabold">{tr("سبد خرید")}</h1>
        {!!cart?.length && <span className="text-xs num" style={{ color: "var(--muted)" }}>{cart.reduce((n, i) => n + i.quantity, 0)}{" "}{tr("مورد")}</span>}
      </div>

      {empty && !done && (
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="card p-8 text-center space-y-3 mt-6">
          <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 2.2 }} className="text-6xl">🛒</motion.div>
          <p className="font-extrabold">{tr("سبد خرید شما خالی است")}</p>
          <p className="text-xs" style={{ color: "var(--muted)" }}>{tr("یک قهوه‌ی خوب انتخاب کنید و دوباره برگردید.")}</p>
          <Link href="/categories" className="inline-block px-6 py-2.5 rounded-full text-white text-sm font-bold" style={{ background: "var(--brand)" }}>{tr("مشاهده منو")}</Link>
        </motion.div>
      )}

      <div className="space-y-3">
        <AnimatePresence initial={false}>
          {cart?.map((item) => (
            <motion.div key={item.id} layout initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: -60, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 300, damping: 26 }} className="card p-3 flex items-center gap-3">
              <Link href={`/product/${item.product?.slug ?? item.product_id}`} className="relative h-20 w-20 rounded-2xl overflow-hidden shrink-0 block" style={{ background: "var(--dark)" }}>
                {item.product?.image_url && <Media src={item.product.image_url} alt="" fill sizes="80px" className="object-contain p-1.5" />}
              </Link>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm truncate">{item.product?.name ?? "…"}</p>
                {Object.values(item.selected_options ?? {}).length > 0 && (
                  <div className="flex gap-1 mt-1">{Object.values(item.selected_options).map((v) => <span key={v} className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: "var(--border)" }}>{OPT_FA[v] ?? v}</span>)}</div>
                )}
                <div className="flex items-center justify-between mt-2">
                  <span className="font-extrabold text-sm num">{toman(item.unit_price * item.quantity)}</span>
                  <div className="flex items-center rounded-full p-0.5" style={{ background: "var(--bg)", boxShadow: "inset 0 1px 3px rgba(0,0,0,.12)" }}>
                    <motion.button whileTap={{ scale: 0.8 }} aria-label={tr("کم کردن")}
                      onClick={() => item.quantity > 1 ? updateQty({ id: item.id, quantity: item.quantity - 1, user_id: uid }) : remove({ id: item.id, user_id: uid })}
                      className="h-7 w-7 rounded-full flex items-center justify-center" style={{ background: "var(--card)" }}>
                      {item.quantity > 1 ? <Minus size={13} /> : <Trash2 size={13} color="#ef4444" />}
                    </motion.button>
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span key={item.quantity} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }} className="w-8 text-center text-sm font-bold num">{item.quantity}</motion.span>
                    </AnimatePresence>
                    <motion.button whileTap={{ scale: 0.8 }} aria-label={tr("زیاد کردن")} onClick={() => updateQty({ id: item.id, quantity: item.quantity + 1, user_id: uid })}
                      className="h-7 w-7 rounded-full flex items-center justify-center text-white" style={{ background: "var(--brand)" }}><Plus size={13} /></motion.button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {!!cart?.length && (
        <>
          <div className="card p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold flex items-center gap-1.5"><MapPin size={15} color="var(--brand)" />{" "}{tr("آدرس تحویل")}</h2>
              <Link href="/profile#addresses" className="text-xs font-bold" style={{ color: "var(--brand)" }}>{address ? tr("تغییر") : tr("افزودن")}</Link>
            </div>
            {address
              ? <p className="text-xs leading-6" style={{ color: "var(--muted)" }}><b style={{ color: "var(--text)" }}>{address.label}</b> — {address.line1}{address.line2 ? `${tr("،")} ${address.line2}` : ""}</p>
              : <p className="text-xs" style={{ color: "#ef4444" }}>{tr("هنوز آدرسی ثبت نکرده‌اید.")}</p>}
          </div>

          <div className="card p-4 space-y-2.5">
            <h2 className="text-sm font-extrabold flex items-center gap-1.5"><Ticket size={15} color="var(--accent)" />{" "}{tr("کد تخفیف")}</h2>
            {applied ? (
              <div className="flex items-center justify-between rounded-2xl px-4 py-2.5" style={{ background: "color-mix(in srgb, var(--brand) 14%, transparent)" }}>
                <span className="text-sm font-bold flex items-center gap-2" style={{ color: "var(--brand)" }}><Check size={15} /><span className="num" dir="ltr">{applied.code}</span></span>
                <button onClick={() => { setApplied(null); setCode(""); setCodeMsg(null); }} aria-label={tr("حذف کد")}><X size={16} /></button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === "Enter" && applyCode()} placeholder={tr("کد را وارد کنید")} dir="ltr" className="flex-1 min-w-0 card-flat px-4 py-2.5 text-sm outline-none" style={{ borderRadius: 999 }} />
                <motion.button whileTap={{ scale: 0.94 }} onClick={applyCode} disabled={checking} className="px-5 rounded-full text-sm font-bold text-white" style={{ background: "var(--dark)" }}>{checking ? "…" : tr("اعمال")}</motion.button>
              </div>
            )}
            {codeMsg && <p className="text-xs" style={{ color: codeMsg.ok ? "var(--brand)" : "#ef4444" }}>{codeMsg.text}</p>}
          </div>

          <div className="card p-4 space-y-2">
            <h2 className="text-sm font-extrabold flex items-center gap-1.5"><StickyNote size={15} color="var(--muted)" />{" "}{tr("توضیحات سفارش")}</h2>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder={tr("مثلاً: شکر کمتر، زنگ نزنید…")} className="w-full bg-transparent outline-none text-sm resize-none" />
          </div>

          <div className="card p-4 text-sm space-y-2">
            <div className="flex justify-between"><span style={{ color: "var(--muted)" }}>{tr("جمع کالاها")}</span><span className="num">{toman(subtotal)}</span></div>
            <AnimatePresence>{discount > 0 && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="flex justify-between overflow-hidden" style={{ color: "var(--brand)" }}>
                <span>{tr("تخفیف")}</span><span className="num">-{toman(discount)}</span>
              </motion.div>)}</AnimatePresence>
            <div className="flex justify-between"><span style={{ color: "var(--muted)" }}>{tr("هزینه ارسال")}</span><span className="num">{toman(delivery)}</span></div>
            <div className="flex justify-between font-extrabold text-base pt-2" style={{ borderTop: "1px dashed var(--border)" }}><span>{tr("مبلغ قابل پرداخت")}</span><span className="num">{toman(total)}</span></div>
          </div>
          {error && <p className="text-xs text-red-500 px-2">{error}</p>}
        </>
      )}

      {/* sticky checkout bar above the bottom nav */}
      <AnimatePresence>
        {!!cart?.length && (
          <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} className="fixed left-0 right-0 bottom-[108px] z-30 px-4 pointer-events-none">
            <motion.button whileTap={{ scale: 0.97 }} onClick={checkout} disabled={placing} aria-busy={placing}
              className="pointer-events-auto mx-auto max-w-md w-full flex items-center justify-between rounded-full pl-6 pr-2 py-2 text-white font-bold disabled:opacity-70"
              style={{ background: "var(--brand)", boxShadow: "0 18px 30px -12px var(--brand)" }}>
              <span className="text-sm">{placing ? tr("در حال ثبت سفارش…") : tr("ثبت سفارش")}</span>
              <span className="rounded-full px-4 py-2.5 text-sm font-extrabold num" style={{ background: "rgba(0,0,0,.22)" }}>{toman(total)}</span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {done && (
          <motion.div className="fixed inset-0 z-[120] flex flex-col items-center justify-center gap-4 backdrop-blur-xl" style={{ background: "color-mix(in srgb, var(--bg) 80%, transparent)" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} className="h-24 w-24 rounded-full flex items-center justify-center text-white" style={{ background: "var(--brand)", boxShadow: "0 0 0 14px color-mix(in srgb, var(--brand) 20%, transparent)" }}>
              <Check size={48} strokeWidth={3} />
            </motion.div>
            <motion.p initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 }} className="font-extrabold text-lg">{tr("سفارش شما ثبت شد!")}</motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
