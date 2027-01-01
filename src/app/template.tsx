"use client";
import { motion } from "framer-motion";

// Opacity-only on purpose: any translate here would shift the detail image's measured
// rect and make the shared-element morph land a few pixels off.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
      {children}
    </motion.div>
  );
}
