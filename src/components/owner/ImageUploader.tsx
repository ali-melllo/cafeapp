"use client";
import { t as tr } from "@/lib/i18n";
import { useState } from "react";
import { UploadCloud, Loader2, Check } from "lucide-react";
import Media from "@/components/Media";

/** Cuts transparent margins and centres the dish on a 1000×1000 canvas, so all plates look the same size. */
async function normalize(file: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(file);
    const c = document.createElement("canvas");
    c.width = bmp.width; c.height = bmp.height;
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.drawImage(bmp, 0, 0);
    const px = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++)
      if (px[(y * c.width + x) * 4 + 3] > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 <= x0) return file;
    const w = x1 - x0 + 1, h = y1 - y0 + 1, k = 960 / Math.max(w, h);
    const out = document.createElement("canvas");
    out.width = out.height = 1000;
    out.getContext("2d")!.drawImage(c, x0, y0, w, h, (1000 - w * k) / 2, (1000 - h * k) / 2, w * k, h * k);
    const blob = await new Promise<Blob | null>((ok) => out.toBlob(ok, "image/webp", 0.92));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".webp", { type: blob.type }) : file;
  } catch { return file; }
}

export default function ImageUploader({ value, onChange }: { value?: string; onChange: (url: string) => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(file: File) {
    setLoading(true); setError("");
    const form = new FormData();
    form.append("file", await normalize(file));
    const res = await fetch("/api/admin/upload", { method: "POST", body: form });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setError(data.error ?? tr("بارگذاری ناموفق بود")); return; }
    onChange(data.url);
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        {value && (
          <div className="relative h-16 w-16 rounded-xl overflow-hidden shrink-0" style={{ background: "var(--dark)" }}>
            <Media src={value} alt="" fill className="object-contain p-1" />
          </div>
        )}
        <label className="flex-1 flex items-center justify-center gap-2 text-sm font-semibold rounded-xl border-2 border-dashed px-4 py-3 cursor-pointer" style={{ borderColor: "var(--border)" }}>
          {loading ? <Loader2 size={16} className="animate-spin" /> : value ? <Check size={16} color="var(--brand)" /> : <UploadCloud size={16} />}
          {loading ? tr("در حال آپلود…") : value ? tr("تغییر تصویر") : tr("آپلود تصویر (S3)")}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
        </label>
      </div>
      <input
        placeholder={tr("یا آدرس تصویر را وارد کنید")}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border rounded-lg px-3 py-2 text-sm"
        style={{ borderColor: "var(--border)", background: "transparent" }}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
