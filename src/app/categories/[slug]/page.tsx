"use client";
import { t as tr } from "@/lib/i18n";
import { useParams } from "next/navigation";
import { useGetProductsQuery, useGetCategoriesQuery } from "@/store/api/catalogApi";
import ProductCard from "@/components/ProductCard";
import { GridSkeleton } from "@/components/Skeletons";

export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: categories } = useGetCategoriesQuery();
  const { data: products, isLoading } = useGetProductsQuery();
  const category = categories?.find((c) => c.slug === slug);
  const filtered = products?.filter((p) => p.category_id === category?.id);

  return (
    <div className="px-4 pt-4 space-y-3">
      <h1 className="text-xl font-extrabold">{category?.name_fa ?? category?.name ?? tr("منو")}</h1>
      {isLoading ? <GridSkeleton /> : (
        <div className="grid grid-cols-2 gap-3">
          {filtered?.map((p) => <ProductCard key={p.id} product={p} />)}
          {filtered?.length === 0 && <p className="col-span-2 text-sm" style={{ color: "var(--muted)" }}>{tr("هنوز محصولی اضافه نشده است.")}</p>}
        </div>
      )}
    </div>
  );
}
