"use client";
import LangSwitch from "./LangSwitch";
import { t as tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { motion, AnimatePresence } from "framer-motion";
import { Sun, Moon, User, LogOut, ChevronDown } from "lucide-react";
import { useAuth } from "@/lib/auth";
import NotificationPanel from "./NotificationPanel";

export default function Header() {
  const { resolvedTheme, setTheme } = useTheme();
  const { session, isAdmin, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  // resolvedTheme is undefined on the server — render the theme icon only after mount to avoid a hydration mismatch.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <header className="sticky top-0 z-30 backdrop-blur" style={{ background: "color-mix(in srgb, var(--bg) 85%, transparent)" }}>
      <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-xl flex items-center justify-center font-black text-sm morph" style={{ background: "var(--brand)", color: "#fff" }}>B</div>
          <span className="font-extrabold text-sm">{tr("بروو")}</span>
        </Link>

        <div className="flex items-center gap-1.5">
          <motion.button
            whileTap={{ scale: 0.85, rotate: 20 }}
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="h-9 w-9 rounded-full card-flat flex items-center justify-center"
            aria-label={tr("تغییر پوسته")}
          >
            <AnimatePresence mode="wait" initial={false}>
              {!mounted ? <span key="ph" className="block h-4 w-4" /> : resolvedTheme === "dark" ? (
                <motion.span key="sun" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                  <Sun size={16} color="var(--accent)" />
                </motion.span>
              ) : (
                <motion.span key="moon" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
                  <Moon size={16} color="var(--muted)" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          <LangSwitch />
        <NotificationPanel />

          <div className="relative">
            <motion.button whileTap={{ scale: 0.92 }} onClick={() => setMenuOpen((s) => !s)}
              className="h-9 px-1.5 rounded-full card-flat flex items-center gap-1">
              <div className="h-6 w-6 rounded-full flex items-center justify-center" style={{ background: "var(--brand)" }}>
                <User size={13} color="#fff" />
              </div>
              <ChevronDown size={13} style={{ color: "var(--muted)" }} />
            </motion.button>
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={{ duration: 0.18 }}
                  className="absolute right-0 top-11 w-44 max-w-[calc(100vw-1.5rem)] card p-1.5 text-sm z-40 origin-top-right"
                >
                  {session?.user ? (
                    <>
                      <Link href="/profile" onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-xl hover:bg-black/5">{tr("حساب من")}</Link>
                      <Link href="/basket" onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-xl hover:bg-black/5">{tr("سبد خرید")}</Link>
                      {isAdmin && <Link href="/owner" onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-xl hover:bg-black/5">{tr("پنل مدیریت")}</Link>}
                      <button onClick={() => { setMenuOpen(false); signOut(); }} className="w-full text-right flex items-center gap-1.5 px-3 py-2 rounded-xl text-red-500 hover:bg-black/5">
                        <LogOut size={14} />{" "}{tr("خروج")}{" "}</button>
                    </>
                  ) : (
                    <Link href="/login" onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-xl font-semibold" style={{ color: "var(--brand)" }}>{tr("ورود به حساب")}</Link>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}
