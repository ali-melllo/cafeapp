"use client";
import { t as tr } from "@/lib/i18n";
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Star, Plus, Check } from "lucide-react";
import Tilt from "./Tilt";
import { useAuth } from "@/lib/auth";
import { useAddToCartMutation } from "@/store/api/basketApi";
import type { Product } from "@/store/api/catalogApi";
import { toman } from "@/lib/format";
import { useMorph } from "@/lib/morph";
import LikeButton from "./LikeButton";
import Plate from "./Plate";

export default function ProductCard({ product }: { product: Product }) {
  const { session } = useAuth();
  const morph = useMorph();
  const router = useRouter();
  const imgRef = useRef<HTMLDivElement>(null);
  const [addToCart, { isLoading }] = useAddToCartMutation();
  const [added, setAdded] = useState(false);
  const href = `/product/${product.slug}`;

  function open(e: React.MouseEvent) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!product.image_url || !imgRef.current) return; // no image → plain navigation
    e.preventDefault();
    morph.start(product, imgRef.current);
  }

  async function add(e: React.MouseEvent) {
    e.preventDefault(); e.stopPropagation();
    if (!session?.user) { router.push("/login"); return; }
    setAdded(true); // instant feedback — the basket badge updates optimistically too
    setTimeout(() => setAdded(false), 1400);
    await addToCart({
      user_id: session.user.id, product_id: product.id, quantity: 1, selected_options: {}, unit_price: product.price,
      product: { name: product.name, image_url: product.image_url, slug: product.slug },
    });
  }

  return (
    <div className="pt-9">
    <Tilt className="card morph !overflow-visible tilt-3d relative">
      <Link href={href} onClick={open} data-zoom className="block" prefetch>
        <div ref={imgRef} data-morph-source className="relative -mt-9 h-36 w-full">
          <div aria-hidden className="absolute inset-x-6 bottom-1 h-5 rounded-[50%] bg-black/40 blur-md" />
          {product.image_url && (
            <motion.div className="absolute inset-1" whileInView={{ rotate: 0, scale: 1.08 }} initial={{ rotate: -35, scale: 0.8 }} viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 120, damping: 12 }}>
              <Plate src={product.image_url} alt={product.name} className="drop-shadow-[0_14px_10px_rgba(0,0,0,.4)]" />
            </motion.div>
          )}
          {product.is_ai_pick && (
            <span className="absolute top-10 right-2 text-[10px] font-bold px-2 py-1 rounded-full z-10" style={{ background: "var(--accent)", color: "var(--hero-ink)" }}>{tr("پیشنهاد ویژه")}{" "}</span>
          )}
        </div>
        {/* pr-14 keeps the title/price clear of the add button that straddles the image edge */}
        <div className="p-3 pt-4 pr-3">
          <p className="font-bold text-sm truncate pr-11">{product.name}</p>
          <div className="flex items-center gap-1 text-xs mt-1" style={{ color: "var(--muted)" }}>
            <Star size={12} fill="var(--accent)" color="var(--accent)" />
            <span className="num">{product.rating.toFixed(1)}</span>
            <span className="num">({product.rating_count})</span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5 pr-11">
            <span className="font-extrabold text-sm num">{toman(product.price)}</span>
            {product.compare_at_price ? <span className="text-[11px] line-through num" style={{ color: "var(--muted)" }}>{toman(product.compare_at_price)}</span> : null}
          </div>
        </div>
      </Link>
      <LikeButton productId={product.id} size={12} className="absolute bottom-3.5 right-4 z-20 h-7 w-7 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center" />

      {/* Straddles the image/content seam (image is h-32 = 128px) — never overlaps the price row */}
      <motion.button
        type="button"
        onClick={add}
        disabled={isLoading}
        aria-label={tr("افزودن به سبد")}
        className="absolute right-3 z-20 h-9 w-9 rounded-full flex items-center justify-center text-white shadow-lg"
        style={{ bottom: 56, background: added ? "var(--accent)" : "var(--brand)", boxShadow: "0 8px 18px -8px var(--brand)" }}
        whileHover={{ scale: 1.12, rotate: 8 }}
        whileTap={{ scale: 0.8, rotate: -24 }}
        animate={added ? { scale: [1, 1.35, 0.92, 1], rotate: [0, 200, 360] } : { scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 420, damping: 14 }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {added ? (
            <motion.span key="ok" initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}><Check size={18} strokeWidth={3} color="var(--hero-ink)" /></motion.span>
          ) : (
            <motion.span key="plus" initial={{ scale: 0, rotate: 90 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}><Plus size={18} strokeWidth={3} /></motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </Tilt>
    </div>
  );
}
