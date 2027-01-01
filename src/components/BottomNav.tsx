"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { NAV } from "@/config/nav";

const spring = { type: "spring", stiffness: 420, damping: 20, mass: 0.8 } as const;

/**
 * "Socket dock" bottom bar: the active tab carves a round hole into the bar
 * (the notch) and a glossy 3D sphere pops up out of it. Both the hole and the
 * sphere are shared layout elements, so they slide/stretch between tabs with an
 * overshooting spring instead of just cross-fading.
 */
export default function BottomNav({ basketCount = 0 }: { basketCount?: number }) {
  const pathname = usePathname();
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-6 pointer-events-none" style={{ perspective: 800 }}>
      <div className="nav-shell mx-auto max-w-md h-[68px] flex items-stretch px-1.5 relative pointer-events-auto" style={{ borderRadius: 30 }}>
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/" && pathname?.startsWith(href + "/"));
          return (
            <Link key={href} href={href} className="relative flex-1 flex flex-col items-center justify-end pb-2 select-none" aria-current={active ? "page" : undefined}>
              {active && (
                <motion.span
                  layoutId="nav-hole"
                  transition={spring}
                  className="absolute left-1/2 -top-[26px] h-[58px] w-[58px] -translate-x-1/2 rounded-full"
                  style={{
                    background: "var(--bg)",
                    boxShadow: "inset 0 6px 12px rgba(0,0,0,.28), inset 0 -2px 4px rgba(255,255,255,.06), 0 0 0 6px var(--card)",
                  }}
                />
              )}

              <motion.span
                className="relative flex h-11 w-11 items-center justify-center rounded-full"
                animate={active ? { y: -22, scale: 1 } : { y: 0, scale: 1 }}
                whileTap={{ scale: 0.82, rotateX: 28 }}
                transition={spring}
                style={{ transformStyle: "preserve-3d" }}
              >
                {active && (
                  <motion.span
                    layoutId="nav-sphere"
                    transition={spring}
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: "radial-gradient(circle at 32% 26%, #7ff0ab 0%, var(--brand) 42%, #0c4a26 100%)",
                      boxShadow: "0 10px 18px -6px var(--brand), inset 0 -4px 8px rgba(0,0,0,.35), inset 0 3px 6px rgba(255,255,255,.45)",
                    }}
                  />
                )}
                <motion.span
                  key={href === "/basket" ? `basket-${basketCount}` : "icon"}
                  className="relative z-10"
                  initial={href === "/basket" && basketCount > 0 ? { y: -9, scale: 1.35, rotate: -18 } : false}
                  animate={active ? { y: 0, scale: 1, rotate: [0, -14, 10, 0] } : { y: 0, scale: 1, rotate: 0 }}
                  transition={href === "/basket" ? { type: "spring", stiffness: 500, damping: 12 } : { duration: 0.5, ease: "easeOut" }}
                >
                  <Icon size={active ? 20 : 21} color={active ? "#fff" : "var(--muted)"} strokeWidth={2.3} />
                </motion.span>
                {href === "/basket" && basketCount > 0 && (
                  <motion.span
                    key={basketCount}
                    initial={{ scale: 0.2, y: 6 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 600, damping: 13 }}
                    className="absolute -top-1 -right-1 z-20 h-4 min-w-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center num"
                    style={{ background: "var(--accent)", color: "var(--hero-ink)" }}
                  >
                    {basketCount}
                  </motion.span>
                )}
              </motion.span>

              <motion.span
                className="text-[10px] font-bold leading-none"
                animate={{ opacity: active ? 1 : 0.75, y: active ? 0 : 0 }}
                style={{ color: active ? "var(--brand)" : "var(--muted)" }}
              >
                {label}
              </motion.span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
