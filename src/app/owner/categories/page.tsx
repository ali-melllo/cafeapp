"use client";
import { t as tr } from "@/lib/i18n";
import { useState } from "react";
import { useGetAllCategoriesQuery, useUpsertCategoryMutation, useDeleteCategoryMutation } from "@/store/api/adminApi";
import { Trash2, Plus } from "lucide-react";

export default function OwnerCategories() {
  const { data, refetch } = useGetAllCategoriesQuery();
  const [upsert] = useUpsertCategoryMutation();
  const [remove] = useDeleteCategoryMutation();
  const [name, setName] = useState("");

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{tr("دسته‌بندی‌ها")}</h1>
      <div className="flex gap-2 max-w-md">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("نام دسته‌بندی جدید")} className="flex-1 border rounded-lg px-3 py-2" style={{ borderColor: "var(--border)", background: "transparent" }} />
        <button onClick={async () => { if (!name) return; await upsert({ name, slug: name.toLowerCase().replace(/\s+/g, "-") }); setName(""); refetch(); }} className="px-4 rounded-full text-white text-sm flex items-center gap-1" style={{ background: "var(--brand)" }}><Plus size={14} />{tr("افزودن")}</button>
      </div>
      <div className="space-y-2">
        {data?.map((c) => (
          <div key={c.id} className="card p-3 flex items-center justify-between text-sm">
            <span>{c.name}</span>
            <button onClick={() => remove(c.id)}><Trash2 size={16} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
