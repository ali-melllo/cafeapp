"use client";
import { t as tr, locale } from "@/lib/i18n";
import { useGetAllOrdersQuery, useGetAllProductsQuery } from "@/store/api/adminApi";
import Link from "next/link";
import { Clock, Coffee, ReceiptText, Wallet } from "lucide-react";
import { toman } from "@/lib/format";

const STATUS_FA: Record<string, string> = {
  pending: tr("در انتظار تایید"), confirmed: tr("تایید شده"), preparing: tr("در حال آماده‌سازی"),
  on_the_way: tr("در مسیر ارسال"), delivered: tr("تحویل شده"), cancelled: tr("لغو شده"),
};

export default function OwnerDashboard() {
  const { data: orders, isLoading } = useGetAllOrdersQuery();
  const { data: products } = useGetAllProductsQuery();
  const revenue = orders?.reduce((n, o) => n + o.total, 0) ?? 0;
  const pending = orders?.filter((o) => o.status === "pending").length ?? 0;

  const stats = [
    { label: tr("درآمد کل"), value: toman(revenue) },
    { label: tr("تعداد سفارش‌ها"), value: String(orders?.length ?? 0) },
    { label: tr("سفارش‌های در انتظار"), value: String(pending) },
    { label: tr("تعداد محصولات"), value: String(products?.length ?? 0) },
  ];

  const looks = [[Wallet, "#10b981"], [ReceiptText, "#6366f1"], [Clock, "#f59e0b"], [Coffee, "#ec4899"]] as const;
  const days = Array.from({ length: 7 }, (_, n) => {
    const d = new Date(Date.now() - (6 - n) * 864e5);
    const total = orders?.filter((o: any) => o.status !== "cancelled" && new Date(o.created_at).toDateString() === d.toDateString()).reduce((a, o) => a + Number(o.total), 0) ?? 0;
    return { label: d.toLocaleDateString(locale, { weekday: "short" }), total };
  });
  const max = Math.max(1, ...days.map((d) => d.total));

  if (isLoading) return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3, 4, 5].map((n) => <div key={n} className="skeleton h-28" />)}</div>;

  return (
    <div className="space-y-5">
      <h1>{tr("داشبورد")}</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s, n) => {
          const [Icon, color] = looks[n];
          return (
            <div key={s.label} className="card p-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl" style={{ background: color + "22", color }}><Icon size={20} /></span>
              <p className="mt-3 text-xs" style={{ color: "var(--muted)" }}>{s.label}</p>
              <p className="num mt-1 text-xl font-bold">{s.value}</p>
            </div>
          );
        })}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="card p-4">
          <div className="flex h-40 items-end gap-2">
            {days.map((d) => (
              <div key={d.label} className="flex h-full flex-1 flex-col justify-end text-center" title={toman(d.total)}>
                <div className="rounded-t-lg transition-all duration-700" style={{ height: `${Math.max(3, (d.total / max) * 85)}%`, background: "linear-gradient(var(--brand), transparent)" }} />
                <span className="mt-1 text-[10px]" style={{ color: "var(--muted)" }}>{d.label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-4">
          <h2 className="mb-2 flex justify-between font-semibold">{tr("سفارش‌های اخیر")}<Link href="/owner/orders" aria-label="orders">→</Link></h2>
          {orders?.slice(0, 6).map((o) => (
            <div key={o.id} className="flex justify-between border-b py-2 text-sm" style={{ borderColor: "var(--border)" }}>
              <span className="rounded-full px-2.5 py-0.5 text-xs" style={{ background: "color-mix(in srgb, var(--brand) 16%, transparent)" }}>{STATUS_FA[o.status] ?? o.status}</span>
              <span className="num">{toman(o.total)}</span>
            </div>
          ))}
          {!orders?.length && <p className="text-sm" style={{ color: "var(--muted)" }}>{tr("هنوز سفارشی ثبت نشده است.")}</p>}
        </div>
      </div>
    </div>
  );
}
