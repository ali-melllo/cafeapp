"use client";
import { ChevronRight, ChevronLeft } from "lucide-react";

export default function Pagination({ page, pageCount, onChange }: { page: number; pageCount: number; onChange: (p: number) => void }) {
  if (pageCount <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2 pt-2">
      <button disabled={page <= 1} onClick={() => onChange(page - 1)} className="h-8 w-8 rounded-full card-flat flex items-center justify-center disabled:opacity-30">
        <ChevronRight size={14} />
      </button>
      <span className="text-xs num px-2" style={{ color: "var(--muted)" }}>{page} / {pageCount}</span>
      <button disabled={page >= pageCount} onClick={() => onChange(page + 1)} className="h-8 w-8 rounded-full card-flat flex items-center justify-center disabled:opacity-30">
        <ChevronLeft size={14} />
      </button>
    </div>
  );
}
