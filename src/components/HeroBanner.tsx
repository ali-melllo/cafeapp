"use client";
import { t as tr } from "@/lib/i18n";
import { useGetOffersQuery, useGetProductsQuery } from "@/store/api/catalogApi";
import { HeroSkeleton } from "./Skeletons";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import Link from "next/link";
import Media from "@/components/Media";

export default function HeroBanner() {
  const { data: offers, isLoading } = useGetOffersQuery();
  const { data: products } = useGetProductsQuery();
  const [i, setI] = useState(0);

  useEffect(() => {
    if (!offers?.length) return;
    const t = setInterval(() => setI((v) => (v + 1) % offers.length), 4500);
    return () => clearInterval(t);
  }, [offers?.length]);

  if (isLoading) return <HeroSkeleton />;
  if (!offers?.length) return null;
  const offer = offers[i];
  const linkedProduct = products?.find((p) => p.id === offer.product_id);
  const href = linkedProduct ? `/product/${linkedProduct.slug}` : offer.product_id ? `/product/${offer.product_id}` : "/offers";

  const color = (offer as any).color || "#f3bb1c";
  const [r, g, b] = [1, 3, 5].map((n) => parseInt(color.slice(n, n + 2), 16));
  const ink = r * 0.299 + g * 0.587 + b * 0.114 > 150 ? "#1c140d" : "#fff";

  return (
    <div className="relative pt-6" style={{ perspective: 900 }}>
      <motion.div animate={{ backgroundColor: color }} initial={{ rotateX: 14 }} whileInView={{ rotateX: 0 }} whileTap={{ rotateX: 5, scale: 0.98 }} className="relative h-36 rounded-3xl" style={{ color: ink, boxShadow: `0 16px 30px -14px ${color}` }}>
        {/* top light and a thicker bottom edge give the slab its depth */}
        <div aria-hidden className="absolute inset-0 rounded-3xl bg-gradient-to-b from-white/25 to-black/10 shadow-[inset_0_1px_0_rgba(255,255,255,.5),inset_0_-5px_0_rgba(0,0,0,.18)]" />
        <AnimatePresence mode="wait">
          <motion.div key={offer.id} initial="a" animate="b" exit="a" className="absolute inset-0 flex">
            <motion.div variants={{ a: { opacity: 0, x: 24 }, b: { opacity: 1, x: 0 } }} className="flex h-full min-w-0 flex-1 flex-col justify-center gap-2 pl-6 pr-2">
              <h2 className="line-clamp-2 text-base font-black leading-snug">
                {offer.title.split(" ").map((w, n) => <motion.span key={n} className="inline-block" initial={{ opacity: 0, y: 14, rotateX: -80 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: 0.15 + n * 0.07, type: "spring" }}>{w}&nbsp;</motion.span>)}
              </h2>
              {offer.subtitle && <p className="line-clamp-1 text-xs opacity-80">{offer.subtitle}</p>}
              <div className="flex items-center gap-2">
                <Link href={href} className="btn-pill px-4 py-1.5 text-xs" style={{ background: ink, color }}>{offer.cta_label ?? tr("سفارش بده")}</Link>
                {offer.discount_code && <span dir="ltr" className="num rounded-full border border-dashed border-current px-2 py-1 text-[10px]">{offer.discount_code}</span>}
              </div>
            </motion.div>
            {offer.image_url && (
              <motion.div className="pointer-events-none relative -mt-7 w-[40%] shrink-0"
                variants={{ a: { opacity: 0, scale: 0.5, rotate: -45 }, b: { opacity: 1, scale: 1.08, rotate: 0 } }} transition={{ type: "spring", stiffness: 140, damping: 13 }}>
                <div aria-hidden className="absolute inset-x-5 bottom-2 h-4 rounded-[50%] bg-black/35 blur-md" />
                <motion.div className="relative h-full w-full" animate={{ y: [0, -6, 0] }} transition={{ duration: 3.5, repeat: Infinity }}>
                  <Media src={offer.image_url} alt={offer.title} fill className="object-contain drop-shadow-[0_18px_14px_rgba(0,0,0,.45)]" />
                </motion.div>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>
      <div className="mt-2 flex justify-center gap-1.5">
        {offers.map((_, n) => <span key={n} className="h-1.5 rounded-full transition-all" style={{ width: n === i ? 18 : 6, background: n === i ? color : "var(--border)" }} />)}
      </div>
    </div>
  );
}
