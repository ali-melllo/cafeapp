"use client";
import { t as tr } from "@/lib/i18n";
import { useGetOffersQuery, useGetProductsQuery } from "@/store/api/catalogApi";
import Media from "@/components/Media";
import Link from "next/link";

export default function OffersPage() {
  const { data } = useGetOffersQuery();
  const { data: products } = useGetProductsQuery();
  return (
    <div className="px-4 pt-4 space-y-3">
      <h1 className="text-xl font-extrabold">{tr("تخفیف‌ها و پیشنهادها")}</h1>
      {data?.map((o) => {
        const product = products?.find((p) => p.id === o.product_id);
        const href = product ? `/product/${product.slug}` : o.product_id ? `/product/${o.product_id}` : "#";
        return (
        <Link key={o.id} href={href} className="card p-4 flex gap-3 items-center morph relative overflow-hidden">
          {o.image_url && <div className="relative h-16 w-16 rounded-xl overflow-hidden shrink-0" style={{ background: "var(--dark)" }}><Media src={o.image_url} alt={o.title} fill className="object-contain p-1" /></div>}
          <div>
            <p className="font-bold">{o.title}</p>
            <p className="text-xs" style={{ color: "var(--muted)" }}>{o.subtitle}</p>
            {o.discount_code && <span className="text-[11px] font-bold num mt-1 inline-block px-2 py-0.5 rounded" style={{ background: "var(--bg)" }} dir="ltr">{o.discount_code}</span>}
          </div>
        </Link>
        );
      })}
      {!data?.length && <p className="text-sm" style={{ color: "var(--muted)" }}>{tr("فعلاً پیشنهادی ثبت نشده است.")}</p>}
    </div>
  );
}
