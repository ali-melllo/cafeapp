"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, useIsPresent } from "framer-motion";
import ProductView from "./ProductView";
import type { Zoom } from "@/lib/morph";

const HERO = 320, SIZE = HERO - 32; // matches the h-80 hero with 16px padding

export default function ProductZoom({ zoom: { product, el }, onClose }: { zoom: Zoom; onClose: () => void }) {
  const present = useIsPresent();
  const path = usePathname();
  const [openedOn] = useState(path);
  const scroller = useRef<HTMLDivElement>(null);
  const W = Math.min(window.innerWidth, 448);
  const [top] = useState(() => Math.max(0, document.querySelector("header")?.getBoundingClientRect().bottom ?? 0));
  // Re-measured on every render, so closing aims at exactly where the card picture is now.
  // The flying box keeps the card box's shape: a wide photo then has the same size at both ends.
  const pic = (el.querySelector("img") ?? el) as HTMLElement;
  const r = pic.getBoundingClientRect();
  const k = Math.min(SIZE / (pic.offsetWidth || 1), SIZE / (pic.offsetHeight || 1));
  const bw = pic.offsetWidth * k, bh = pic.offsetHeight * k;
  const onCard = { x: r.left + r.width / 2 - window.innerWidth / 2, y: r.top + r.height / 2 - (top + HERO / 2), scale: r.width / bw };
  const leave = useCallback(() => { scroller.current?.scrollTo(0, 0); onClose(); }, [onClose]);

  useEffect(() => { if (path !== openedOn) onClose(); }, [path, openedOn, onClose]);
  useEffect(() => {
    window.history.pushState(window.history.state, "");
    window.addEventListener("popstate", leave);
    const onNav = (e: MouseEvent) => { if ((e.target as Element).closest(`nav a[href="${openedOn}"]`)) leave(); };
    document.addEventListener("click", onNav);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("popstate", leave); document.removeEventListener("click", onNav); document.body.style.overflow = ""; };
  }, [leave, openedOn]);

  return (
    <div className={`fixed inset-x-0 bottom-0 z-[25] ${present ? "" : "pz-out pointer-events-none"}`} style={{ top }}>
      <motion.div className="pz-bg absolute inset-0" style={{ background: "var(--bg)" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} />
      <div ref={scroller} className="relative h-full overflow-y-auto overflow-x-hidden overscroll-contain">
        <div className="mx-auto pb-28" style={{ width: W }}>
          <ProductView id={product.slug} initial={product} onBack={() => window.history.back()}
            plate={
              <motion.div data-plate className="absolute will-change-transform" style={{ width: bw, height: bh, left: (W - bw) / 2, top: (HERO - bh) / 2 }}
                initial={onCard} animate={{ x: 0, y: 0, scale: 1 }} onAnimationComplete={() => { if (!present) el.style.opacity = ""; }} exit={onCard} transition={{ type: "tween", duration: 0.42, ease: [0.32, 0.72, 0, 1] }}>
                <img decoding="sync" src={product.image_url} alt={product.name} className="h-full w-full object-contain drop-shadow-[0_14px_10px_rgba(0,0,0,.4)]" />
              </motion.div>
            } />
        </div>
      </div>
    </div>
  );
}
