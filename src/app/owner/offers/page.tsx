"use client";
import { t as tr } from "@/lib/i18n";
import { useState } from "react";
import { useGetAllOffersQuery, useGetAllProductsQuery, useUpsertOfferMutation, useDeleteOfferMutation } from "@/store/api/adminApi";
import { Trash2, Plus, Pencil } from "lucide-react";
import ImageUploader from "@/components/owner/ImageUploader";
import Media from "@/components/Media";

const empty = { id: undefined as string | undefined, title: "", subtitle: "", image_url: "", cta_label: tr("سفارش بده"), product_id: "", discount_code: "", is_active: true, sort_order: 0, color: "#f3bb1c" };
const field = "w-full border rounded-lg px-3 py-2";
const fieldStyle = { borderColor: "var(--border)", background: "transparent" };

export default function OwnerOffers() {
  const { data: offers } = useGetAllOffersQuery();
  const { data: products } = useGetAllProductsQuery();
  const [upsert, { isLoading }] = useUpsertOfferMutation();
  const [remove] = useDeleteOfferMutation();
  const [form, setForm] = useState<any>(empty);
  const [open, setOpen] = useState(false);

  async function save() {
    if (!form.title.trim()) return;
    const { id, ...rest } = form;
    // empty strings must be null for uuid / optional columns
    const values = { ...(id ? { id } : {}), ...rest, product_id: rest.product_id || null, discount_code: rest.discount_code || null, image_url: rest.image_url || null };
    await upsert(values);
    setForm(empty); setOpen(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{tr("بنر اصلی و پیشنهادها")}</h1>
        <button onClick={() => { setForm(empty); setOpen(true); }} className="flex items-center gap-1 text-sm font-semibold px-3 py-2 rounded-full text-white" style={{ background: "var(--brand)" }}><Plus size={14} />{" "}{tr("بنر جدید")}</button>
      </div>
      <p className="text-xs" style={{ color: "var(--muted)" }}>{tr("بنرهای فعال به‌صورت اسلایدر بالای صفحه اصلی نمایش داده می‌شوند.")}</p>

      {open && (
        <div className="card p-4 space-y-2 max-w-lg">
          <input placeholder={tr("عنوان")} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={field} style={fieldStyle} />
          <input placeholder={tr("زیرعنوان")} value={form.subtitle ?? ""} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} className={field} style={fieldStyle} />
          <input placeholder={tr("متن دکمه")} value={form.cta_label ?? ""} onChange={(e) => setForm({ ...form, cta_label: e.target.value })} className={field} style={fieldStyle} />
          <div className="flex flex-wrap items-center gap-2 text-xs">{tr("رنگ بنر")}{" "}{["#f3bb1c", "#1f6e3f", "#c2410c", "#7c3aed", "#0f766e", "#15130f"].map((c) => (
              <button key={c} type="button" aria-label={c} onClick={() => setForm({ ...form, color: c })} className="h-7 w-7 rounded-full" style={{ background: c, outline: form.color === c ? "2px solid var(--text)" : "none", outlineOffset: 2 }} />
            ))}
            <input type="color" value={form.color || "#f3bb1c"} onChange={(e) => setForm({ ...form, color: e.target.value })} />
          </div>
          <ImageUploader value={form.image_url ?? ""} onChange={(url) => setForm({ ...form, image_url: url })} />
          <select value={form.product_id ?? ""} onChange={(e) => setForm({ ...form, product_id: e.target.value })} className={field} style={fieldStyle}>
            <option value="">{tr("اتصال به محصول…")}</option>
            {products?.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <input placeholder={tr("کد تخفیف (اختیاری)")} dir="ltr" value={form.discount_code ?? ""} onChange={(e) => setForm({ ...form, discount_code: e.target.value.toUpperCase() })} className={field} style={fieldStyle} />
          <input type="number" placeholder={tr("ترتیب نمایش")} value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} className={field} style={fieldStyle} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />{" "}{tr("فعال")}</label>
          <div className="flex gap-2">
            <button onClick={save} disabled={isLoading} aria-busy={isLoading} className="px-4 py-2 rounded-full text-white text-sm font-semibold" style={{ background: "var(--brand)" }}>{form.id ? tr("ذخیره تغییرات") : tr("ایجاد بنر")}</button>
            <button onClick={() => { setOpen(false); setForm(empty); }} className="px-4 py-2 rounded-full text-sm">{tr("انصراف")}</button>
          </div>
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {offers?.map((o: any) => (
          <div key={o.id} className="card p-3 flex items-center gap-3 text-sm">
            <div className="relative h-12 w-12 rounded-xl overflow-hidden shrink-0" style={{ background: o.color || "var(--hero)" }}>
              {o.image_url && <Media src={o.image_url} alt="" fill sizes="48px" className="object-contain p-1" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">{o.title}</p>
              <p className="text-xs" style={{ color: o.is_active ? "var(--brand)" : "var(--muted)" }}>{o.is_active ? tr("فعال") : tr("غیرفعال")}</p>
            </div>
            <button onClick={() => { setForm({ ...empty, ...o }); setOpen(true); }}><Pencil size={16} /></button>
            <button onClick={() => remove(o.id)}><Trash2 size={16} /></button>
          </div>
        ))}
        {!offers?.length && <p className="text-sm" style={{ color: "var(--muted)" }}>{tr("هنوز بنری ثبت نشده است.")}</p>}
      </div>
    </div>
  );
}
