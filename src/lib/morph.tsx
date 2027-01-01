"use client";
import { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence } from "framer-motion";
import ProductZoom from "@/components/ProductZoom";
import type { Product } from "@/store/api/catalogApi";

export type Zoom = { product: Product; el: HTMLElement };
type Ctx = { active: boolean; start: (product: Product, el: HTMLElement) => void; arrive: (el: HTMLElement) => void };

const MorphCtx = createContext<Ctx | null>(null);
export const useMorph = () => useContext(MorphCtx)!;
const noop = () => {};

export function MorphProvider({ children }: { children: React.ReactNode }) {
  const [zoom, setZoom] = useState<Zoom | null>(null);
  const [shown, setShown] = useState(false);

  const start = useCallback((product: Product, el: HTMLElement) => {
    setZoom({ product, el });
    setShown(true);
    el.style.opacity = "0.001"; // the plate "leaves" the card
  }, []);
  const close = useCallback(() => setShown(false), []);

  return (
    <MorphCtx.Provider value={{ active: false, start, arrive: noop }}>
      {children}
      <AnimatePresence onExitComplete={() => { if (zoom) zoom.el.style.opacity = ""; setZoom(null); }}>
        {zoom && shown && <ProductZoom key={zoom.product.id} zoom={zoom} onClose={close} />}
      </AnimatePresence>
    </MorphCtx.Provider>
  );
}
