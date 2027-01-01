"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { INTRO_KEY, INTRO_MS } from "@/lib/intro";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.02 } },
};
const item = {
  hidden: { opacity: 0, scale: 0.93, y: 22, filter: "blur(8px)" },
  show: { opacity: 1, scale: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 150, damping: 18 } },
};

// Waits for the first-visit splash to lift, then reveals its children box by box.
export function RevealGroup({ children, className }: { children: React.ReactNode; className?: string }) {
  const [go, setGo] = useState(false);
  useEffect(() => {
    const seen = sessionStorage.getItem(INTRO_KEY);
    const t = setTimeout(() => setGo(true), seen ? 0 : INTRO_MS - 350);
    return () => clearTimeout(t);
  }, []);
  return (
    <motion.div className={className} variants={container} initial="hidden" animate={go ? "show" : "hidden"}>
      {children}
    </motion.div>
  );
}

export function RevealItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return <motion.div className={className} variants={item}>{children}</motion.div>;
}

// Each box blurs and springs into place as it enters the screen.
export function Pop({ children, i = 0 }: { children: React.ReactNode; i?: number }) {
  const [go, setGo] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setGo(true), sessionStorage.getItem(INTRO_KEY) ? 0 : INTRO_MS - 200);
    return () => clearTimeout(t);
  }, []);
  const to = { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" };
  return (
    <motion.div initial={{ opacity: 0, y: 40, scale: 0.85, filter: "blur(10px)" }} whileInView={go ? to : undefined}
      viewport={{ once: true }} transition={{ type: "spring", stiffness: 140, damping: 16, delay: (i % 6) * 0.1 }}>
      {children}
    </motion.div>
  );
}
