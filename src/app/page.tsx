"use client";
import { t as tr } from "@/lib/i18n";
import HeroBanner from "@/components/HeroBanner";
import CategoryPills from "@/components/CategoryPills";
import ProductCard from "@/components/ProductCard";
import { useGetProductsQuery } from "@/store/api/catalogApi";
import { Sparkles } from "lucide-react";
import Link from "next/link";
import Slot, { SK } from "@/components/Slot";
import Intro from "@/components/Intro";
import { useSelector } from "react-redux";
import SearchBar from "@/components/SearchBar";

export default function Home() {
  const { data: products, isLoading } = useGetProductsQuery();
  // true once no data request is still in flight
  const idle = useSelector((st: any) => Object.values(st).every((a: any) => Object.values(a?.queries ?? {}).every((x: any) => x?.status !== "pending")));
  const ready = !isLoading && idle;
  const featured = products?.filter((p) => p.is_featured);
  // same keys before and after loading, so each box stays and only gets filled
  const cards = (list: typeof products, count: number) =>
    (list ?? Array.from({ length: count }, () => undefined)).map((p, i) => (
      <Slot key={i} i={i + 4} skeleton={SK.card} ready={ready && !!p} min={260}>{p && <ProductCard product={p} />}</Slot>
    ));

  return (
    <div className="px-4 pt-4 space-y-5 overflow-x-clip">
      <Intro />
      <Slot i={0} skeleton={SK.title} ready={ready} min={48}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs" style={{ color: "var(--muted)" }}>{tr("صبح بخیر ☀️")}</p>
          <h1 className="text-xl font-extrabold">{tr("قهوه‌ی امروزت رو انتخاب کن ☕")}</h1>
        </div>
      </div>
      </Slot>

      <Slot i={1} skeleton={SK.search} ready={ready} min={48} className="z-20"><SearchBar /></Slot>
      <Slot i={2} skeleton={SK.banner} ready={ready} min={182}><HeroBanner /></Slot>
      <Slot i={3} skeleton={SK.pills} ready={ready} min={48}><CategoryPills /></Slot>

      {(!products || !!featured?.length) && (
        <div className="space-y-2">
          <div className="late flex items-center gap-1.5 text-sm font-bold">
            <Sparkles size={16} color="var(--accent)" />{" "}{tr("پیشنهاد شده برای شما")}{" "}</div>
          <div className="grid grid-cols-2 gap-3">
            {cards(featured, 2)}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="late flex items-center justify-between">
          <h2 className="text-sm font-bold">{tr("همه محصولات")}</h2>
          <Link href="/categories" className="text-xs font-semibold" style={{ color: "var(--brand)" }}>{tr("مشاهده بیشتر")}</Link>
        </div>
        <div className="grid grid-cols-2 gap-3">{cards(products, 4)}</div>
      </div>
    </div>
  );
}
