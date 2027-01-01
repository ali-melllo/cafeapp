"use client";
import { lang } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function Pwa() {
  const [deferred, setDeferred] = useState<any>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const handler = (e: any) => { e.preventDefault(); setDeferred(e); setShow(true); };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!deferred) return null;
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 80, opacity: 0, borderRadius: 28 }}
          animate={{ y: 0, opacity: 1, borderRadius: 20 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          className="fixed bottom-20 left-4 right-4 z-50 card p-4 flex items-center justify-between shadow-xl"
        >
          <div>
            <p className="font-semibold text-sm">{lang === "en" ? "Install Brew" : "نصب بروو"}</p>
            <p className="text-xs" style={{ color: "var(--muted)" }}>{(lang === "en" ? "Faster ordering, right from your home screen" : "سفارش سریع‌تر از صفحه اصلی گوشی")}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShow(false)} className="text-xs px-3 py-2">{lang === "en" ? "Later" : "بعداً"}</button>
            <button
              onClick={async () => { deferred.prompt(); await deferred.userChoice; setShow(false); }}
              className="text-xs px-3 py-2 rounded-full text-white"
              style={{ background: "var(--brand)" }}
            >
              {(lang === "en" ? "Install" : "نصب")}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
