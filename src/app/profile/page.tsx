"use client";
import { t as tr, locale } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { LogOut, MapPin, Plus, Trash2, Pencil, Check, Package, Heart, Star, ChevronDown, Phone } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useGetProfileQuery, useUpsertProfileMutation, useGetAddressesQuery, useAddAddressMutation, useRemoveAddressMutation, useSetDefaultAddressMutation } from "@/store/api/profileApi";
import { useGetMyOrdersQuery } from "@/store/api/ordersApi";
import { useGetLikesQuery } from "@/store/api/likesApi";
import AddressSheet from "@/components/AddressSheet";
import { RevealGroup, RevealItem } from "@/components/Reveal";
import { toman } from "@/lib/format";

const STATUS: Record<string, { fa: string; color: string }> = {
  pending: { fa: tr("در انتظار تایید"), color: "#f0b429" },
  confirmed: { fa: tr("تایید شده"), color: "#3b82f6" },
  preparing: { fa: tr("در حال آماده‌سازی"), color: "#a855f7" },
  on_the_way: { fa: tr("در مسیر ارسال"), color: "#06b6d4" },
  delivered: { fa: tr("تحویل شده"), color: "#22c55e" },
  cancelled: { fa: tr("لغو شده"), color: "#ef4444" },
};

export default function ProfilePage() {
  const { session, signOut, loading } = useAuth();
  const uid = session?.user?.id ?? "";
  const router = useRouter();
  const { data: profile } = useGetProfileQuery(uid, { skip: !uid });
  const { data: addresses } = useGetAddressesQuery(uid, { skip: !uid });
  const { data: orders } = useGetMyOrdersQuery(uid, { skip: !uid });
  const { data: likes } = useGetLikesQuery(uid, { skip: !uid });
  const [saveProfile] = useUpsertProfileMutation();
  const [addAddress] = useAddAddressMutation();
  const [removeAddress] = useRemoveAddressMutation();
  const [setDefault] = useSetDefaultAddressMutation();
  const [sheet, setSheet] = useState(false);
  const [editName, setEditName] = useState(false);
  const [name, setName] = useState("");
  const [openOrder, setOpenOrder] = useState<string | null>(null);

  useEffect(() => { setName(profile?.full_name ?? ""); }, [profile?.full_name]);

  if (!loading && !uid) return (
    <div className="px-6 pt-24 text-center space-y-4">
      <Link href="/likes" className="card p-4 flex items-center gap-2 font-bold text-sm">{tr("❤️ علاقه‌مندی‌ها")}</Link>
      <div className="mx-auto h-20 w-20 rounded-[30%] flex items-center justify-center text-4xl" style={{ background: "var(--hero)" }}>☕</div>
      <h1 className="text-lg font-extrabold">{tr("به حساب خود وارد شوید")}</h1>
      <p className="text-sm" style={{ color: "var(--muted)" }}>{tr("برای دیدن سفارش‌ها، آدرس‌ها و علاقه‌مندی‌ها وارد شوید.")}</p>
      <button onClick={() => router.push("/login")} className="px-8 py-3 rounded-full text-white font-bold" style={{ background: "var(--brand)" }}>{tr("ورود / ثبت‌نام")}</button>
    </div>
  );

  const phone = profile?.phone ?? (session?.user?.user_metadata as any)?.phone ?? "";
  const initial = (profile?.full_name || "☕").trim().charAt(0);
  const stats = [
    { icon: Package, label: tr("سفارش"), value: orders?.length ?? 0, href: "#orders" },
    { icon: Heart, label: tr("علاقه‌مندی"), value: likes?.length ?? 0, href: "/likes" },
    { icon: MapPin, label: tr("آدرس"), value: addresses?.length ?? 0, href: "#addresses" },
  ];

  return (
    <RevealGroup className="px-4 pt-4 space-y-5">
      <RevealItem>
        <div className="relative overflow-hidden p-5 text-white" style={{ borderRadius: 32, background: "linear-gradient(135deg, #0f3d22 0%, var(--brand) 100%)", boxShadow: "0 24px 40px -24px var(--brand)" }}>
          <div className="absolute -top-10 -left-10 h-40 w-40 rounded-full bg-white/10" />
          <div className="absolute -bottom-14 -right-6 h-44 w-44 rounded-full bg-white/10" />
          <div className="relative flex items-center gap-4">
            <div className="h-16 w-16 rounded-[30%] flex items-center justify-center text-2xl font-black shrink-0" style={{ background: "var(--hero)", color: "var(--hero-ink)" }}>{initial}</div>
            <div className="flex-1 min-w-0">
              {editName ? (
                <div className="flex items-center gap-2">
                  <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("نام شما")} className="flex-1 min-w-0 bg-white/15 rounded-full px-3 py-1.5 text-sm outline-none placeholder:text-white/60" />
                  <button onClick={async () => { await saveProfile({ id: uid, full_name: name.trim() }); setEditName(false); }} className="h-8 w-8 rounded-full bg-white text-black flex items-center justify-center"><Check size={16} /></button>
                </div>
              ) : (
                <button onClick={() => setEditName(true)} className="flex items-center gap-2 text-start">
                  <span className="text-lg font-extrabold truncate">{profile?.full_name || tr("نام خود را وارد کنید")}</span>
                  <Pencil size={13} className="opacity-70 shrink-0" />
                </button>
              )}
              {phone && <p className="text-xs opacity-80 mt-1 flex items-center gap-1"><Phone size={11} /><span className="num" dir="ltr">{phone}</span></p>}
            </div>
          </div>
          <div className="relative grid grid-cols-3 gap-2 mt-5">
            {stats.map(({ icon: Icon, label, value, href }) => (
              <Link key={label} href={href} className="rounded-2xl bg-white/12 backdrop-blur px-3 py-2.5 text-center">
                <Icon size={15} className="mx-auto opacity-80" />
                <p className="text-lg font-black num leading-tight mt-0.5">{value}</p>
                <p className="text-[10px] opacity-75">{label}</p>
              </Link>
            ))}
          </div>
        </div>
      </RevealItem>

      <RevealItem className="space-y-2.5" >
        <div id="addresses" className="flex items-center justify-between scroll-mt-20">
          <h2 className="font-extrabold text-sm">{tr("آدرس‌های من")}</h2>
          <button onClick={() => setSheet(true)} className="flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full text-white" style={{ background: "var(--brand)" }}><Plus size={13} />{" "}{tr("افزودن")}</button>
        </div>
        {addresses?.map((a) => (
          <motion.div layout key={a.id} className="card p-3.5 flex items-start gap-3">
            <div className="h-10 w-10 rounded-2xl flex items-center justify-center shrink-0" style={{ background: "color-mix(in srgb, var(--brand) 14%, transparent)" }}><MapPin size={18} color="var(--brand)" /></div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-sm flex items-center gap-2">{a.label}{a.is_default && <span className="text-[10px] px-2 py-0.5 rounded-full text-white" style={{ background: "var(--brand)" }}>{tr("پیش‌فرض")}</span>}</p>
              <p className="text-xs leading-6 mt-0.5" style={{ color: "var(--muted)" }}>{a.line1}{a.line2 ? ` — ${a.line2}` : ""}</p>
              {!a.is_default && <button onClick={() => setDefault({ userId: uid, id: a.id })} className="text-[11px] font-bold mt-1" style={{ color: "var(--brand)" }}>{tr("انتخاب به عنوان پیش‌فرض")}</button>}
            </div>
            <button onClick={() => removeAddress(a.id)} aria-label={tr("حذف")} className="p-1.5"><Trash2 size={15} color="var(--muted)" /></button>
          </motion.div>
        ))}
        {addresses && addresses.length === 0 && (
          <button onClick={() => setSheet(true)} className="w-full card-flat p-5 text-sm text-center border-2 border-dashed" style={{ color: "var(--muted)", borderColor: "var(--border)" }}>{tr("هنوز آدرسی ندارید — برای افزودن از روی نقشه بزنید")}{" "}</button>
        )}
      </RevealItem>

      <RevealItem className="space-y-2.5">
        <h2 id="orders" className="font-extrabold text-sm scroll-mt-20">{tr("تاریخچه سفارش‌ها")}</h2>
        {orders?.map((o) => {
          const st = STATUS[o.status] ?? { fa: o.status, color: "#999" };
          const isOpen = openOrder === o.id;
          return (
            <div key={o.id} className="card overflow-hidden">
              <button onClick={() => setOpenOrder(isOpen ? null : o.id)} className="w-full p-3.5 flex items-center gap-3 text-start">
                <div className="flex-1">
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full" style={{ background: `${st.color}22`, color: st.color }}>{st.fa}</span>
                  <p className="text-xs mt-1.5 num" style={{ color: "var(--muted)" }} dir="ltr">{new Date(o.created_at).toLocaleDateString(locale)}</p>
                </div>
                <span className="font-extrabold text-sm num">{toman(o.total)}</span>
                <ChevronDown size={16} style={{ transform: isOpen ? "rotate(180deg)" : "none", transition: "transform .25s", color: "var(--muted)" }} />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="px-3.5 pb-3.5 space-y-1.5 text-xs" style={{ borderTop: "1px solid var(--border)" }}>
                      <div className="pt-2.5 space-y-1.5">
                        {(o.items ?? []).map((it: any, i: number) => (
                          <div key={i} className="flex justify-between"><span>{it.name ?? tr("محصول")} × <span className="num">{it.qty}</span></span><span className="num">{toman(it.unit_price * it.qty)}</span></div>
                        ))}
                        {o.discount_amount > 0 && <div className="flex justify-between" style={{ color: "var(--brand)" }}><span>{tr("تخفیف")}</span><span className="num">-{toman(o.discount_amount)}</span></div>}
                        <div className="flex justify-between" style={{ color: "var(--muted)" }}><span>{tr("هزینه ارسال")}</span><span className="num">{toman(o.delivery_fee)}</span></div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
        {orders && orders.length === 0 && <p className="text-sm text-center py-4" style={{ color: "var(--muted)" }}>{tr("هنوز سفارشی ثبت نکرده‌اید.")}</p>}
      </RevealItem>

      <RevealItem>
        <button onClick={async () => { await signOut(); router.push("/"); }} className="w-full py-3.5 rounded-full font-bold text-sm flex items-center justify-center gap-2 text-red-500 card-flat">
          <LogOut size={16} />{" "}{tr("خروج از حساب")}{" "}</button>
      </RevealItem>

      <AddressSheet open={sheet} onClose={() => setSheet(false)} onSave={async (a) => { await addAddress({ user_id: uid, ...a, is_default: !addresses?.length }); }} />
    </RevealGroup>
  );
}
