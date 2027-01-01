"use client";
import { t as tr, locale } from "@/lib/i18n";
import { useMemo, useState } from "react";
import { useGetAllOrdersQuery, useUpdateOrderStatusMutation } from "@/store/api/adminApi";
import Pagination from "@/components/owner/Pagination";
import { toman } from "@/lib/format";

const STATUSES = ["pending", "confirmed", "preparing", "on_the_way", "delivered", "cancelled"];
const STATUS_FA: Record<string, string> = {
  pending: tr("در انتظار تایید"), confirmed: tr("تایید شده"), preparing: tr("در حال آماده‌سازی"),
  on_the_way: tr("در مسیر ارسال"), delivered: tr("تحویل شده"), cancelled: tr("لغو شده"),
};
const PAGE_SIZE = 10;

export default function OwnerOrders() {
  const { data } = useGetAllOrdersQuery();
  const [update] = useUpdateOrderStatusMutation();
  const [page, setPage] = useState(1);

  const pageCount = Math.max(1, Math.ceil((data?.length ?? 0) / PAGE_SIZE));
  const pageItems = useMemo(() => (data ?? []).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [data, page]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{tr("سفارش‌ها")}</h1>
      <div className="space-y-2">
        {pageItems.map((o) => (
          <div key={o.id} className="card p-3 flex items-center justify-between text-sm gap-3">
            <div>
              <p className="font-mono text-xs num" style={{ color: "var(--muted)" }}>{o.id.slice(0, 8)}</p>
              <p className="font-semibold num">{toman(o.total)}</p>
              <p className="num" style={{ color: "var(--muted)" }} dir="ltr">{new Date(o.created_at).toLocaleString(locale)}</p>
            </div>
            <select value={o.status} onChange={(e) => update({ id: o.id, status: e.target.value })} className="border rounded-lg px-2 py-1 text-xs" style={{ borderColor: "var(--border)", background: "transparent" }}>
              {STATUSES.map((s) => <option key={s} value={s}>{STATUS_FA[s]}</option>)}
            </select>
          </div>
        ))}
        {!pageItems.length && <p className="text-sm" style={{ color: "var(--muted)" }}>{tr("هنوز سفارشی ثبت نشده است.")}</p>}
      </div>
      <Pagination page={page} pageCount={pageCount} onChange={setPage} />
    </div>
  );
}
