"use client";
import { t as tr } from "@/lib/i18n";
import { useMemo, useState } from "react";
import { useGetAllReviewsQuery, useDeleteReviewMutation } from "@/store/api/adminApi";
import Pagination from "@/components/owner/Pagination";
import { Trash2 } from "lucide-react";

const PAGE_SIZE = 10;

export default function OwnerReviews() {
  const { data: reviews } = useGetAllReviewsQuery();
  const [remove] = useDeleteReviewMutation();
  const [page, setPage] = useState(1);

  const pageCount = Math.max(1, Math.ceil((reviews?.length ?? 0) / PAGE_SIZE));
  const pageItems = useMemo(() => (reviews ?? []).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [reviews, page]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{tr("نظرات")}</h1>
      <div className="space-y-2">
        {pageItems.map((r) => (
          <div key={r.id} className="card p-3 flex items-center justify-between text-sm">
            <div><p className="font-semibold">{r.products?.name} — <span className="num">{r.rating}</span>★</p><p style={{ color: "var(--muted)" }}>{r.comment}</p></div>
            <button onClick={() => remove(r.id)}><Trash2 size={16} /></button>
          </div>
        ))}
        {!pageItems.length && <p className="text-sm" style={{ color: "var(--muted)" }}>{tr("هنوز نظری ثبت نشده است.")}</p>}
      </div>
      <Pagination page={page} pageCount={pageCount} onChange={setPage} />
    </div>
  );
}
