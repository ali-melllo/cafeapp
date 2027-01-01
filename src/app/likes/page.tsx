"use client";
import { t as tr } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { useGetLikesQuery } from "@/store/api/likesApi";
import ProductCard from "@/components/ProductCard";
import { GridSkeleton } from "@/components/Skeletons";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";

export default function LikesPage() {
  const { session } = useAuth();
  const uid = session?.user?.id ?? "";
  const { data, isLoading } = useGetLikesQuery(uid, { skip: !uid });
  const router = useRouter();

  if (!uid) return (
    <div className="p-6 text-center space-y-3">
      <p style={{ color: "var(--muted)" }}>{tr("برای مشاهده علاقه‌مندی‌ها وارد شوید.")}</p>
      <button onClick={() => router.push("/login")} className="px-5 py-2 rounded-full text-white font-bold" style={{ background: "var(--brand)" }}>{tr("ورود")}</button>
    </div>
  );

  return (
    <div className="px-4 pt-4 space-y-3">
      <h1 className="text-xl font-extrabold flex items-center gap-1.5"><Heart size={18} fill="#ef4444" color="#ef4444" />{" "}{tr("علاقه‌مندی‌های من")}</h1>
      {isLoading ? <GridSkeleton /> : (
        <div className="grid grid-cols-2 gap-3">
          {data?.filter((l) => l.product).map((l) => <ProductCard key={l.id} product={l.product!} />)}
        </div>
      )}
      {!isLoading && !data?.length && <p className="text-sm" style={{ color: "var(--muted)" }}>{tr("هنوز محصولی را لایک نکرده‌اید.")}</p>}
    </div>
  );
}
