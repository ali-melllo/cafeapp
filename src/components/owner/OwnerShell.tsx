"use client";
import { t as tr } from "@/lib/i18n";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { LayoutGrid, Coffee, Tag, Percent, ClipboardList, Star, LogOut, Sun, Moon, MoreHorizontal } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import NotificationPanel from "@/components/NotificationPanel";

const LINKS = [
  { href: "/owner", label: tr("داشبورد"), icon: LayoutGrid },
  { href: "/owner/products", label: tr("محصولات"), icon: Coffee },
  { href: "/owner/categories", label: tr("دسته‌بندی‌ها"), icon: Tag },
  { href: "/owner/orders", label: tr("سفارش‌ها"), icon: ClipboardList },
];
const MORE_LINKS = [
  { href: "/owner/offers", label: tr("پیشنهادها و بنر"), icon: Percent },
  { href: "/owner/discounts", label: tr("کدهای تخفیف"), icon: Percent },
  { href: "/owner/reviews", label: tr("نظرات"), icon: Star },
  { href: "/owner/notifications", label: tr("ارسال اعلان"), icon: ClipboardList },
];

export default function OwnerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [moreOpen, setMoreOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  async function logout() {
    await fetch("/api/auth/owner", { method: "DELETE" });
    router.push("/owner/login");
  }

  return (
    <div className="min-h-dvh flex" style={{ background: "var(--bg)" }}>
      {/* Desktop sidebar */}
      <aside className="w-56 shrink-0 border-r p-4 space-y-1 hidden sm:block" style={{ borderColor: "var(--border)" }}>
        <p className="font-bold px-2 pb-3">{tr("پنل مدیریت بروو")}</p>
        {[...LINKS, ...MORE_LINKS].map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm"
            style={{ background: pathname === href ? "var(--brand)" : "transparent", color: pathname === href ? "#fff" : "var(--text)" }}>
            <Icon size={16} /> {label}
          </Link>
        ))}
        <button onClick={logout} className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm mt-4" style={{ color: "var(--muted)" }}>
          <LogOut size={16} />{" "}{tr("خروج")}{" "}</button>
      </aside>

      <div className="flex-1 flex flex-col min-h-dvh">
        {/* Mobile-smooth header, same component family as the customer app */}
        <header className="sticky top-0 z-30 backdrop-blur sm:hidden" style={{ background: "color-mix(in srgb, var(--bg) 85%, transparent)" }}>
          <div className="px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-xl flex items-center justify-center font-black text-sm" style={{ background: "var(--dark)", color: "#fff" }}>B</div>
              <span className="font-extrabold text-sm">{tr("پنل مدیریت")}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <motion.button whileTap={{ scale: 0.85 }} onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                className="h-9 w-9 rounded-full nav-shell flex items-center justify-center">
                {!mounted ? <span className="block h-4 w-4" /> : resolvedTheme === "dark" ? <Sun size={16} color="var(--accent)" /> : <Moon size={16} />}
              </motion.button>
              <NotificationPanel admin />
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-5 overflow-y-auto pb-24 sm:pb-5">{children}</main>

        {/* Mobile-only bottom nav, same smooth animated-pill pattern as the main app */}
        <nav className="fixed bottom-0 left-0 right-0 z-40 px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2 sm:hidden">
          <div className="nav-shell mx-auto max-w-md flex justify-between items-center px-2 py-2">
            {LINKS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link key={href} href={href} className="relative flex-1 flex flex-col items-center gap-1 py-1.5">
                  {active && (
                    <motion.div layoutId="owner-nav-pill" className="absolute inset-x-2 top-0 bottom-0 rounded-2xl"
                      style={{ background: "var(--brand)", opacity: 0.14 }} transition={{ type: "spring", stiffness: 380, damping: 30 }} />
                  )}
                  <Icon size={19} color={active ? "var(--brand)" : "var(--muted)"} strokeWidth={2.2} />
                  <span className="text-[10px] font-medium" style={{ color: active ? "var(--brand)" : "var(--muted)" }}>{label}</span>
                </Link>
              );
            })}
            <button onClick={() => setMoreOpen(true)} className="relative flex-1 flex flex-col items-center gap-1 py-1.5">
              <MoreHorizontal size={19} color="var(--muted)" />
              <span className="text-[10px] font-medium" style={{ color: "var(--muted)" }}>{tr("بیشتر")}</span>
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {moreOpen && (
            <>
              <motion.div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm sm:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMoreOpen(false)} />
              <motion.div
                className="fixed bottom-0 left-0 right-0 z-50 nav-shell rounded-b-none p-4 pb-[max(20px,env(safe-area-inset-bottom))] sm:hidden"
                initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 300, damping: 30 }}
              >
                <div className="h-1 w-10 rounded-full mx-auto mb-4" style={{ background: "var(--border)" }} />
                <div className="grid grid-cols-2 gap-2">
                  {MORE_LINKS.map(({ href, label, icon: Icon }) => (
                    <Link key={href} href={href} onClick={() => setMoreOpen(false)} className="card-flat p-3 flex flex-col items-center gap-1.5 text-xs font-semibold">
                      <Icon size={18} /> {label}
                    </Link>
                  ))}
                  <button onClick={logout} className="card-flat p-3 flex flex-col items-center gap-1.5 text-xs font-semibold text-red-500 col-span-2">
                    <LogOut size={18} />{" "}{tr("خروج از پنل")}{" "}</button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
