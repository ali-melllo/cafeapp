"use client";
import { t as tr } from "@/lib/i18n";
import { useState } from "react";
import { useGetDiscountsQuery, useUpsertDiscountMutation, useDeleteDiscountMutation } from "@/store/api/adminApi";
import { Trash2, Plus } from "lucide-react";

export default function OwnerDiscounts() {
  const { data: codes } = useGetDiscountsQuery();
  const [upsert] = useUpsertDiscountMutation();
  const [remove] = useDeleteDiscountMutation();
  const [form, setForm] = useState({ code: "", kind: "percent", amount: 10, max_uses: 0 });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{tr("کدهای تخفیف")}</h1>
      <div className="card p-4 space-y-2 max-w-md">
        <input placeholder={tr("کد")} dir="ltr" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="w-full border rounded-lg px-3 py-2" style={{ borderColor: "var(--border)", background: "transparent" }} />
        <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })} className="w-full border rounded-lg px-3 py-2" style={{ borderColor: "var(--border)", background: "transparent" }}>
          <option value="percent">{tr("درصدی")}</option>
          <option value="fixed">{tr("مبلغ ثابت")}</option>
        </select>
        <input type="number" placeholder={tr("مقدار")} value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2" style={{ borderColor: "var(--border)", background: "transparent" }} />
        <button onClick={async () => { await upsert(form); setForm({ code: "", kind: "percent", amount: 10, max_uses: 0 }); }} className="px-4 py-2 rounded-full text-white text-sm font-semibold flex items-center gap-1" style={{ background: "var(--brand)" }}><Plus size={14} />{tr("ایجاد")}</button>
      </div>
      <div className="space-y-2">
        {codes?.map((c) => (
          <div key={c.id} className="card p-3 flex items-center justify-between text-sm">
            <span className="font-mono num">{c.code} — {c.kind === "percent" ? `${c.amount}%` : `${c.amount} ${tr("تومان")}`}</span>
            <button onClick={() => remove(c.id)}><Trash2 size={16} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
