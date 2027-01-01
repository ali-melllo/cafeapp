"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/** Orbit + steam while a dish image is on its way. */
export function Cooking() {
  return (
    <motion.div className="absolute inset-0 m-auto aspect-square h-3/4" exit={{ scale: 1.6, opacity: 0 }}>
      {[0, 1, 2].map((n) => (
        <motion.span key={n} className="absolute rounded-full border-2 border-transparent border-t-emerald-400" style={{ inset: n * 10 + "%" }}
          animate={{ rotate: n % 2 ? -360 : 360 }} transition={{ duration: 1 + n * 0.35, repeat: Infinity, ease: "linear" }} />
      ))}
      <span className="absolute inset-0 flex items-center justify-center gap-1">
        {[0, 1, 2].map((n) => <motion.i key={n} className="h-4 w-1 rounded-full bg-emerald-300" animate={{ y: [6, -10], opacity: [0, 1, 0] }} transition={{ duration: 1.1, delay: n * 0.2, repeat: Infinity }} />)}
      </span>
    </motion.div>
  );
}

export default function Plate({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const ref = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<"wait" | "ok" | "bad">(() => {
    if (typeof window === "undefined") return "wait";
    const probe = new window.Image();
    probe.src = src;
    return probe.complete && probe.naturalWidth ? "ok" : "wait";
  });
  useEffect(() => { setState(ref.current?.complete && ref.current.naturalWidth ? "ok" : "wait"); }, [src]);
  return (
    <div className="absolute inset-0">
      <AnimatePresence>{state === "wait" && <Cooking />}</AnimatePresence>
      {state === "bad" ? <span className="absolute inset-0 grid place-items-center text-4xl">🍽️</span> : (
        <motion.img decoding="sync" ref={ref} src={src} alt={alt} onLoad={() => setState("ok")} onError={() => setState("bad")}
          className={"h-full w-full object-contain " + className} initial={false}
          animate={state === "ok" ? { opacity: 1, scale: 1, rotate: 0 } : { opacity: 0, scale: 0.5, rotate: -50 }}
          transition={{ type: "spring", stiffness: 140, damping: 14 }} />
      )}
    </div>
  );
}
