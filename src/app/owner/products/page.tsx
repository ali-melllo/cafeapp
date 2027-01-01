"use client";
import { t as tr } from "@/lib/i18n";
import { useMemo, useState } from "react";
import { useGetAllProductsQuery, useGetAllCategoriesQuery, useUpsertProductMutation, useDeleteProductMutation } from "@/store/api/adminApi";
import { Trash2, Pencil, Plus } from "lucide-react";
import ImageUploader from "@/components/owner/ImageUploader";
import Pagination from "@/components/owner/Pagination";
import { toman } from "@/lib/format";

const empty = { id: undefined, slug: "", name: "", description: "", image_url: "", price: 0, category_id: "", is_featured: false, is_active: true };
const PAGE_SIZE = 8;

export default function OwnerProducts() {
  const { data: products, refetch } = useGetAllProductsQuery();
  const { data: categories } = useGetAllCategoriesQuery();
  const [upsert] = useUpsertProductMutation();
  const [remove] = useDeleteProductMutation();
  const [form, setForm] = useState<any>(empty);
  const [editing, setEditing] = useState(false);
  const [page, setPage] = useState(1);

  const pageCount = Math.max(1, Math.ceil((products?.length ?? 0) / PAGE_SIZE));
  const pageItems = useMemo(() => (products ?? []).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [products, page]);

  async function save() {
    const { category_id, image_url, compare_at_price, ...rest } = form;
    await upsert({ ...rest, price: Number(form.price) || 0, category_id: category_id || null, image_url: image_url || null, compare_at_price: compare_at_price || null });
    setForm(empty); setEditing(false); refetch();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{tr("محصولات")}</h1>
        <button onClick={() => { setForm(empty); setEditing(true); }} className="flex items-center gap-1 text-sm font-semibold px-3 py-2 rounded-full text-white" style={{ background: "var(--brand)" }}>
          <Plus size={14} />{" "}{tr("محصول جدید")}{" "}</button>
      </div>

      {editing && (
        <div className="card p-4 space-y-2 max-w-lg">
          <input placeholder={tr("نام محصول")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: form.slug || e.target.value.toLowerCase().replace(/\s+/g, "-") })} className="w-full border rounded-lg px-3 py-2" style={{ borderColor: "var(--border)", background: "transparent" }} />
          <input placeholder={tr("اسلاگ (slug)")} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} dir="ltr" className="w-full border rounded-lg px-3 py-2" style={{ borderColor: "var(--border)", background: "transparent" }} />
          <textarea placeholder={tr("توضیحات")} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border rounded-lg px-3 py-2" style={{ borderColor: "var(--border)", background: "transparent" }} />
          <ImageUploader value={form.image_url} onChange={(url) => setForm({ ...form, image_url: url })} />
          <input placeholder={tr("قیمت (تومان)")} type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full border rounded-lg px-3 py-2" style={{ borderColor: "var(--border)", background: "transparent" }} />
          <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="w-full border rounded-lg px-3 py-2" style={{ borderColor: "var(--border)", background: "transparent" }}>
            <option value="">{tr("دسته‌بندی…")}</option>
            {categories?.map((c) => <option key={c.id} value={c.id}>{c.name_fa ?? c.name}</option>)}
          </select>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />{" "}{tr("ویژه")}</label>
          <div className="flex gap-2">
            <button onClick={save} className="px-4 py-2 rounded-full text-white text-sm font-semibold" style={{ background: "var(--brand)" }}>{tr("ذخیره")}</button>
            <button onClick={() => setEditing(false)} className="px-4 py-2 rounded-full text-sm">{tr("انصراف")}</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {pageItems.map((p) => (
          <div key={p.id} className="card p-3 flex items-center justify-between text-sm">
            <div><p className="font-semibold">{p.name}</p><p className="num" style={{ color: "var(--muted)" }}>{toman(p.price)} · {p.is_active ? tr("فعال") : tr("غیرفعال")}</p></div>
            <div className="flex gap-2">
              <button onClick={() => { setForm(p); setEditing(true); }}><Pencil size={16} /></button>
              <button onClick={() => remove(p.id)}><Trash2 size={16} /></button>
            </div>
          </div>
        ))}
      </div>
      <Pagination page={page} pageCount={pageCount} onChange={setPage} />
    </div>
  );
}
