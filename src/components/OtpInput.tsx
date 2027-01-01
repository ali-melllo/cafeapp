"use client";
import { useRef } from "react";
import { motion } from "framer-motion";

const FA = "۰۱۲۳۴۵۶۷۸۹";
const toEn = (s: string) => s.replace(/[۰-۹]/g, (d) => String(FA.indexOf(d))).replace(/\D/g, "");

// One box per digit: auto-advance, backspace goes back, paste fills all boxes,
// Persian digits are converted to English.
export default function OtpInput({ length = 5, value, onChange, onComplete }: {
  length?: number; value: string; onChange: (v: string) => void; onComplete?: (v: string) => void;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  function commit(next: string) {
    onChange(next);
    if (next.length === length) onComplete?.(next);
  }

  return (
    <div className="flex justify-center gap-2" dir="ltr">
      {digits.map((d, i) => (
        <motion.input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          value={d}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          whileFocus={{ scale: 1.08, y: -2 }}
          className="h-13 w-11 rounded-2xl card-flat text-center text-xl font-extrabold outline-none num"
          style={{ height: 52, borderColor: d ? "var(--brand)" : undefined }}
          onChange={(e) => {
            const v = toEn(e.target.value);
            if (!v) return;
            const next = (value.slice(0, i) + v[0] + value.slice(i + 1)).slice(0, length);
            commit(next);
            refs.current[Math.min(i + 1, length - 1)]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              e.preventDefault();
              if (value[i]) commit(value.slice(0, i) + value.slice(i + 1));
              else if (i > 0) { commit(value.slice(0, i - 1) + value.slice(i)); refs.current[i - 1]?.focus(); }
            }
            if (e.key === "ArrowLeft") refs.current[i - 1]?.focus();
            if (e.key === "ArrowRight") refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            e.preventDefault();
            const v = toEn(e.clipboardData.getData("text")).slice(0, length);
            if (!v) return;
            commit(v);
            refs.current[Math.min(v.length, length - 1)]?.focus();
          }}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  );
}
