"use client";
import { useEffect, useRef, useState } from "react";

/** Opening sequence: brand appears in the centre, then flies into its place in the header. */
export default function Intro() {
  const bg = useRef<HTMLDivElement>(null);
  const logo = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const brand = document.querySelector<HTMLElement>('header a[href="/"]');
    const el = logo.current!;
    if (!brand || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setDone(true); return; }
    window.scrollTo(0, 0);
    el.innerHTML = brand.innerHTML; // an exact copy, so the landing is seamless
    brand.style.opacity = "0";
    const to = brand.getBoundingClientRect();
    el.style.left = `${to.left}px`;
    el.style.top = `${to.top}px`;
    const x = window.innerWidth / 2 - (to.left + to.width / 2);
    const y = window.innerHeight * 0.44 - (to.top + to.height / 2);
    const at = (s: number) => `translate(${x}px,${y}px) scale(${s})`;
    const fly = el.animate(
      [
        { transform: at(1.7), opacity: 0, filter: "blur(14px)", offset: 0 },
        { transform: at(2), opacity: 1, filter: "blur(0px)", offset: 0.32 },
        { transform: at(2), opacity: 1, filter: "blur(0px)", offset: 0.66, easing: "cubic-bezier(.76,0,.2,1)" },
        { transform: "translate(0px,0px) scale(1)", opacity: 1, filter: "blur(0px)", offset: 1 },
      ],
      { duration: 1650, fill: "both" },
    );
    const fade = bg.current!.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 1150, duration: 500, fill: "both" });
    const nav = document.querySelector("nav")?.animate([{ translate: "0 110%", opacity: 0 }, { translate: "0 0", opacity: 1 }], { delay: 2800, duration: 600, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
    fly.onfinish = () => { brand.style.opacity = ""; setDone(true); };
    return () => { fly.onfinish = null; fly.cancel(); fade.cancel(); nav?.cancel(); brand.style.opacity = ""; };
  }, []);

  if (done) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[200]">
      <div ref={bg} className="absolute inset-0" style={{ background: "var(--bg)" }} />
      <div ref={logo} className="absolute flex items-center gap-2 opacity-0" />
    </div>
  );
}
