"use client";
import { motion, useReducedMotion } from "framer-motion";

// seconds: when each part of the page enters, following the logo flight
const AT = [1.45, 1.75, 1.95, 2.15];

/** One home-page box. Declarative animation only, so nothing runs before mount. */
export default function Slot({ i, ready, min, skeleton, className = "", children }: { i: number; ready: boolean; min: number; skeleton?: React.ReactNode; className?: string; children?: React.ReactNode }) {
  const still = useReducedMotion();
  const delay = AT[i] ?? 2.35 + Math.min(i - 4, 5) * 0.16;
  // text wipes in from the left; cards rise from below, small to full size
  const from = i === 0 ? { opacity: 0, clipPath: "inset(0 100% 0 0)" } : i < 4 ? { opacity: 0, y: 26, filter: "blur(8px)" } : { opacity: 0, y: 110, scale: 0.72, filter: "blur(10px)" };
  const to = i === 0 ? { opacity: 1, clipPath: "inset(0 0% 0 0)", transitionEnd: { clipPath: "none" } } : { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } };

  return (
    <motion.div initial={still ? false : from} animate={to} transition={{ delay, duration: i === 0 ? 0.9 : 0.75, ease: [0.22, 1, 0.36, 1] }}
      className={"relative min-w-0 " + className} style={{ minHeight: ready ? undefined : min }}>
      <div className="transition-opacity duration-500" style={{ opacity: ready ? 1 : 0 }}>{children}</div>
      {!ready && <div aria-hidden className="sk absolute inset-0">{skeleton}</div>}
    </motion.div>
  );
}

const Line = ({ c }: { c: string }) => <span className={"skeleton block h-3 !rounded-full " + c} />;

/** Skeletons shaped like the real components. */
export const SK = {
  title: <div className="space-y-2"><Line c="w-20" /><Line c="!h-5 w-3/4" /></div>,
  search: <div className="card flex h-12 items-center gap-3 !rounded-full px-4"><span className="skeleton h-5 w-5 !rounded-full" /><Line c="w-1/2" /></div>,
  banner: (
    <div className="pt-6"><div className="card flex h-36 items-center gap-4 px-5"><div className="flex-1 space-y-3"><Line c="!h-4 w-4/5" /><Line c="w-3/5" /><Line c="!h-7 w-24" /></div><span className="skeleton -mt-8 h-32 w-32 !rounded-full" /></div></div>
  ),
  pills: <div className="flex gap-2 overflow-hidden">{[0, 1, 2].map((n) => <div key={n} className="card flex shrink-0 items-center gap-2 !rounded-full py-1 pl-1 pr-4"><span className="skeleton h-8 w-8 !rounded-full" /><Line c="w-12" /></div>)}</div>,
  card: (
    <div className="h-full pt-9"><div className="card flex h-full flex-col px-3 pb-3"><span className="skeleton -mt-9 mx-auto h-32 w-32 shrink-0 !rounded-full" />
      <div className="mt-auto space-y-3"><div className="flex items-center justify-between"><Line c="w-3/5" /><span className="skeleton h-9 w-9 !rounded-full" /></div><div className="flex items-center justify-between"><Line c="!h-4 w-2/5" /><span className="skeleton h-9 w-9 !rounded-full" /></div></div></div></div>
  ),
};
