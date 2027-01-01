"use client";
import { t as tr } from "@/lib/i18n";
import * as React from "react";
import { createPortal } from "react-dom";
import { Bell, ArrowUpRight, X, Package } from "lucide-react";
import Link from "next/link";
import { motion, AnimatePresence, type Transition } from "framer-motion";
import { useAuth } from "@/lib/auth";
import { useGetNotificationsQuery, useMarkReadMutation } from "@/store/api/notificationsApi";
import { useGetAllOrdersQuery } from "@/store/api/adminApi";

const springy: Transition = { type: "spring", stiffness: 420, damping: 24, mass: 0.9 };
const panelSpring: Transition = { type: "spring", stiffness: 380, damping: 28, mass: 0.9 };
const cardSpring: Transition = { type: "spring", stiffness: 320, damping: 24 };

const cardVariants = (i: number) => ({
  collapsed: { marginTop: i === 0 ? 0 : -40, scaleX: 1 - i * 0.04 },
  expanded: { marginTop: i === 0 ? 0 : 4, scaleX: 1, transition: { ...cardSpring, delay: 0.06 + i * 0.05 } },
});

/**
 * Notification bell + dropdown, ported from the Haikyuu reference's
 * notification-list component (card-stack reveal, portal-rendered panel).
 * `admin` mode additionally surfaces recent pending orders so the owner sees
 * more operational detail than a regular customer.
 */
export default function NotificationPanel({ admin = false }: { admin?: boolean }) {
  const { session } = useAuth();
  const uid = session?.user?.id ?? "";
  const [isOpen, setIsOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const { data: notifications } = useGetNotificationsQuery(uid, { pollingInterval: 30000, refetchOnMountOrArgChange: true });
  const [markRead] = useMarkReadMutation();
  const { data: orders } = useGetAllOrdersQuery(undefined, { skip: !admin });
  const pendingOrders = admin ? orders?.filter((o) => o.status === "pending").slice(0, 5) : [];

  const [seen, setSeen] = React.useState<string[]>([]);
  React.useEffect(() => { setSeen(JSON.parse(localStorage.getItem("seen_notifs") ?? "[]")); }, []);
  const items = (notifications ?? []).map((n) => ({ ...n, read: n.read || seen.includes(n.id) }));
  const unread = items.filter((n) => !n.read).length + (pendingOrders?.length ?? 0);

  React.useEffect(() => { setMounted(true); }, []);
  const close = () => {
    const ids = items.map((n) => n.id);
    items.filter((n) => !n.read && n.user_id).forEach((n) => markRead(n.id));
    localStorage.setItem("seen_notifs", JSON.stringify(ids));
    setSeen(ids); setIsOpen(false);
  };
  React.useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setIsOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen]);

  return (
    <>
      <AnimatePresence initial={false}>
        {!isOpen && (
          <motion.button
            key="bell" type="button" aria-label={tr("اعلان‌ها")} aria-haspopup="dialog"
            className="relative z-50 h-9 w-9 rounded-full nav-shell flex items-center justify-center cursor-pointer"
            initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }}
            transition={springy} whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.9 }}
            onClick={() => setIsOpen(true)}
          >
            <motion.span className="flex" animate={{ rotate: [0, -14, 12, -8, 6, 0] }} transition={{ duration: 0.7, ease: "easeInOut" }}>
              <Bell size={16} />
            </motion.span>
            {unread > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow num">
                {unread}
              </span>
            )}
          </motion.button>
        )}
      </AnimatePresence>

      {mounted && createPortal(
        <>
          <AnimatePresence>
            {isOpen && (
              <motion.div key="overlay" aria-hidden className="fixed inset-0 z-[60] bg-black/30 backdrop-blur-md cursor-pointer"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
                onClick={close} />
            )}
          </AnimatePresence>

          <AnimatePresence initial={false}>
            {isOpen && (
              <motion.div
                key="panel" role="dialog" aria-label={tr("اعلان‌ها")}
                className="fixed top-16 left-1/2 -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0 z-[70] w-[22rem] max-w-[calc(100vw-2rem)] origin-top nav-shell p-3"
                initial={{ opacity: 0, scale: 0.85, y: -16 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: -12 }}
                transition={panelSpring}
              >
                <motion.button type="button" aria-label={tr("بستن")} className="absolute -top-3 -right-3 h-7 w-7 rounded-full flex items-center justify-center shadow-lg cursor-pointer"
                  style={{ background: "var(--dark)", color: "#fff" }}
                  initial={{ opacity: 0, scale: 0.6, rotate: -90 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0, scale: 0.6, rotate: 90 }}
                  transition={{ ...springy, delay: 0.08 }} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}
                  onClick={close}>
                  <X size={14} />
                </motion.button>

                <motion.div className="max-h-[min(28rem,calc(100vh-3rem))] overflow-y-auto space-y-3 pr-1" initial="collapsed" animate="expanded">
                  {admin && pendingOrders && pendingOrders.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold flex items-center gap-1" style={{ color: "var(--muted)" }}><Package size={12} />{" "}{tr("سفارش‌های در انتظار")}</p>
                      {pendingOrders.map((o) => (
                        <Link key={o.id} href="/owner/orders" onClick={() => setIsOpen(false)}
                          className="block rounded-xl px-3 py-2 text-xs" style={{ background: "var(--bg)" }}>{tr("سفارش")}{" "}<span className="num">#{o.id.slice(0, 6)}</span>{" "}{tr("— مبلغ")}{" "}<span className="num">{o.total.toLocaleString("en-US")}</span>{" "}{tr("تومان")}{" "}</Link>
                      ))}
                    </div>
                  )}

                  {items.length === 0 && (!admin || !pendingOrders?.length) && (
                    <p className="p-3 text-sm text-center" style={{ color: "var(--muted)" }}>{tr("اعلان جدیدی ندارید.")}</p>
                  )}

                  <div>
                    {items.map((n, i) => (
                      <motion.div key={n.id} className="rounded-xl px-4 py-2.5 relative" style={{ background: "var(--bg)", zIndex: items.length - i }}
                        variants={cardVariants(i)}>
                        <div className="flex justify-between items-center gap-2">
                          <h4 className="text-sm font-bold">{n.title}</h4>
                          {!n.read && <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-rose-500" />}
                        </div>
                        <div className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>{n.body}</div>
                        <div className="mt-2 flex items-center gap-2 text-xs font-bold">
                          {n.url && (
                            <Link href={n.url} onClick={() => { markRead(n.id); setIsOpen(false); }}
                              className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-white" style={{ background: "var(--brand)" }}>{tr("مشاهده")}{" "}<ArrowUpRight size={12} />
                            </Link>
                          )}
                          {!n.read && !n.url && (
                            <button onClick={() => markRead(n.id)} className="rounded-lg px-3 py-1.5" style={{ border: "1px solid var(--border)" }}>{tr("خوانده شد")}{" "}</button>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </>,
        document.body
      )}
    </>
  );
}
