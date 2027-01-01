"use client";
import { t as tr } from "@/lib/i18n";
import Plate from "@/components/Plate";
import { motion } from "framer-motion";

import { useLayoutEffect, useRef, useState } from "react";
import { Star, ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useGetProductQuery, useGetReviewsQuery, useAddReviewMutation, type Product } from "@/store/api/catalogApi";
import { useAddToCartMutation } from "@/store/api/basketApi";
import { useAuth } from "@/lib/auth";
import ReviewStars from "@/components/ReviewStars";
import { toman } from "@/lib/format";
import { useMorph } from "@/lib/morph";

export default function ProductView({ id, initial, onBack, plate }: { id: string; initial?: Product; onBack?: () => void; plate?: React.ReactNode }) {
  const query = useGetProductQuery(id);
  const product = query.data ?? initial;
  const isLoading = !product && query.isLoading;
  const { data: reviews } = useGetReviewsQuery(product?.id ?? "", { skip: !product?.id });
  const { session } = useAuth();
  const [addToCart] = useAddToCartMutation();
  const [addReview] = useAddReviewMutation();
  const [size, setSize] = useState("Small");
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(5);
  const morph = useMorph();
  const heroRef = useRef<HTMLDivElement>(null);
  const hasProduct = !!product;
  const [adding, setAdding] = useState(false);

  // Tell the morph overlay exactly where the real image sits so it can land on it.
  useLayoutEffect(() => {
    if (heroRef.current) morph.arrive(heroRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasProduct]);

  if (isLoading) return (
    <div>
      <div ref={heroRef} className="h-80 w-full" style={{ background: "var(--dark)" }} />
      <div className="card -mt-7 relative p-5 space-y-3">
        <div className="skeleton h-5 w-1/3 rounded-lg" />
        <div className="skeleton h-8 w-2/3 rounded-lg" />
        <div className="skeleton h-20 w-full rounded-lg" />
      </div>
    </div>
  );
  if (!product) return (
    <div className="p-8 text-center space-y-3">
      <p className="font-bold">{tr("محصول پیدا نشد")}</p>
      <Link href="/" className="text-sm font-semibold" style={{ color: "var(--brand)" }}>{tr("بازگشت به خانه")}</Link>
    </div>
  );
  const sizeOption = product.options?.find((o) => o.name === "Size");

  return (
    <div>
      <div ref={heroRef} className="relative z-10 h-80 w-full">
        <div aria-hidden dir="ltr" className="pointer-events-none absolute inset-x-0 -top-10 -bottom-20 overflow-hidden [mask-image:linear-gradient(#000_60%,transparent)]">
          <div className="absolute inset-0" style={{ background: "linear-gradient(160deg, rgba(245,158,11,.35), rgba(225,29,72,.18) 45%, transparent 75%)" }} />
          <motion.div className="absolute top-1/3 flex w-max gap-8 whitespace-nowrap text-7xl font-black opacity-10" animate={{ x: ["0%", "-50%"] }} transition={{ duration: 18, repeat: Infinity, ease: "linear" }}>
            {[0, 1, 2, 3].map((n) => <span key={n} dir="auto">{product.name}</span>)}
          </motion.div>
          <div className="absolute bottom-24 left-1/2 h-6 w-48 -translate-x-1/2 rounded-[50%] bg-black/35 blur-lg" />
        </div>
        <Link href="/" onClick={(e) => { if (onBack) { e.preventDefault(); onBack(); } }} className="absolute top-4 left-4 z-10 h-9 w-9 rounded-full bg-black/40 flex items-center justify-center text-white">
          <ChevronLeft size={20} />
        </Link>
        {plate ?? (<motion.div className="relative h-full w-full" animate={{ y: [0, -10, 0] }} transition={{ duration: 4, repeat: Infinity, delay: 1 }}>
          <div className="absolute inset-4" style={{ opacity: morph.active ? 0 : 1, transition: "opacity .12s linear" }}>
            {product.image_url && <Plate src={product.image_url} alt={product.name} className="drop-shadow-[0_30px_24px_rgba(0,0,0,.5)]" />}
          </div>
        </motion.div>)}
      </div>

      <motion.div
        initial={{ y: 40, opacity: 0, borderRadius: 56 }}
        animate={{ y: 0, opacity: 1, borderRadius: 32 }}
        transition={{ type: "spring", stiffness: 160, damping: 20, delay: 0.15 }}
        className="pdp relative -mt-4 p-5 space-y-4"
        style={{ background: "linear-gradient(var(--card) 45%, transparent)" }}
      >
        <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-7 !m-0 h-7 overflow-hidden" dir="ltr">
          <motion.svg viewBox="0 0 800 28" preserveAspectRatio="none" className="h-full w-[200%]" style={{ fill: "var(--card)" }}
            animate={{ x: ["0%", "-50%"] }} transition={{ duration: 7, ease: "linear", repeat: Infinity }}>
            <path d="M0 16 Q50 0 100 16 T200 16 T300 16 T400 16 T500 16 T600 16 T700 16 T800 16 V28 H0Z" />
          </motion.svg>
        </div>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold px-2 py-1 rounded-full" style={{ background: "var(--brand-ink)", color: "var(--brand)" }}>{tr("انتخاب باریستا")}{" "}</span>
          </div>
          <div className="text-right">
            <p className="text-xl font-extrabold num" style={{ color: "var(--brand)" }}>{toman(product.price)}</p>
            {product.compare_at_price && <p className="text-xs line-through num" style={{ color: "var(--muted)" }}>{toman(product.compare_at_price)}</p>}
          </div>
        </div>

        <h1 className="text-2xl font-extrabold">{product.name}</h1>

        <div className="flex gap-3">
          <div className="card-flat px-3 py-2 flex items-center gap-1 text-sm">
            <Star size={14} fill="var(--accent)" color="var(--accent)" /> <span className="num">{product.rating.toFixed(1)}/5</span>
            <span className="text-xs num" style={{ color: "var(--muted)" }}>({product.rating_count})</span>
          </div>
          {product.is_ai_pick && <div className="card-flat px-3 py-2 text-sm font-semibold">{tr("پیشنهاد هوشمند")}</div>}
        </div>

        {sizeOption && (
          <div className="flex gap-2">
            {sizeOption.choices.map((c) => (
              <button key={c.label} onClick={() => setSize(c.label)}
                className="flex-1 py-2.5 rounded-full text-sm font-bold morph"
                style={{ background: size === c.label ? "var(--brand)" : "var(--card)", color: size === c.label ? "#fff" : "var(--text)", border: "1px solid var(--border)" }}>
                {c.label === "Small" ? tr("کوچک") : c.label === "Medium" ? tr("متوسط") : c.label === "Large" ? tr("بزرگ") : c.label}
              </button>
            ))}
          </div>
        )}

        <p className="text-sm leading-7" style={{ color: "var(--muted)" }}>{product.description}</p>

        <button
          onClick={async () => { setAdding(true); if (session?.user) await addToCart({ user_id: session!.user.id, product_id: product.id, quantity: 1, selected_options: { size }, unit_price: product.price, product: { name: product.name, image_url: product.image_url, slug: product.slug } }); setAdding(false); }}
          aria-busy={adding} disabled={adding}
          className="w-full py-3.5 rounded-full font-bold text-white morph"
          style={{ background: "var(--brand)" }}
        >{tr("افزودن به سبد خرید")}{" "}</button>

        <section className="space-y-3 pt-2">
          <h2 className="font-bold text-sm">{tr("نظرات کاربران")}</h2>
          {reviews?.map((r) => (
            <div key={r.id} className="card-flat p-3 text-sm space-y-1">
              <ReviewStars value={r.rating} size={14} />
              <p style={{ color: "var(--muted)" }}>{r.comment}</p>
            </div>
          ))}
          {session?.user && (
            <div className="card-flat p-3 space-y-2">
              <ReviewStars value={rating} onChange={setRating} />
              <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder={tr("تجربه خود را بنویسید…")}
                className="w-full text-sm bg-transparent outline-none" rows={2} />
              <button
                onClick={() => { addReview({ product_id: product.id, user_id: session.user.id, rating, comment }); setComment(""); }}
                className="text-sm font-bold" style={{ color: "var(--brand)" }}>{tr("ثبت نظر")}{" "}</button>
            </div>
          )}
        </section>
      </motion.div>
    </div>
  );
}
