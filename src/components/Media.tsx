"use client";
import { useState } from "react";
import Image, { type ImageProps } from "next/image";
import clsx from "clsx";

/**
 * next/image wrapper that shows a shimmering skeleton in its own box until the
 * picture has actually finished loading — ported from the Haikyuu reference's
 * shimmer skeleton so loading state is consistent across the whole app.
 */
export default function Media({ className, wrapperClassName, onLoad, alt = "", ...props }: ImageProps & { wrapperClassName?: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className={clsx("relative overflow-hidden w-full h-full", wrapperClassName)}>
      {!loaded && (
        <span aria-hidden className="absolute inset-0 overflow-hidden rounded-[inherit]" style={{ background: "var(--border)" }}>
          <span className="skeleton-shimmer absolute inset-0" />
        </span>
      )}
      <Image
        alt={alt}
        className={clsx(className, "transition-opacity duration-300", loaded ? "opacity-100" : "opacity-0")}
        onLoad={(e) => { setLoaded(true); onLoad?.(e); }}
        {...props}
      />
    </div>
  );
}
