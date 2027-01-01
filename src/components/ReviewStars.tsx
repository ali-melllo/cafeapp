"use client";
import { Star } from "lucide-react";
import { useState } from "react";

export default function ReviewStars({ value, onChange, size = 20 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)} onClick={() => onChange?.(n)}>
          <Star size={size} fill={(hover || value) >= n ? "var(--accent)" : "none"} color="var(--accent)" />
        </button>
      ))}
    </div>
  );
}
