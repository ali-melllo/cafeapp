"use client";
import { useEffect } from "react";
import { useGetProductsQuery } from "@/store/api/catalogApi";

const kept = new Map<string, HTMLImageElement>(); // keeps decoded images in memory

export default function Preload() {
  const { data } = useGetProductsQuery();
  useEffect(() => {
    data?.forEach((p) => {
      if (!p.image_url || kept.has(p.image_url)) return;
      const img = new Image();
      img.src = p.image_url;
      img.decode().catch(() => kept.delete(p.image_url!));
      kept.set(p.image_url, img);
    });
  }, [data]);
  return null;
}
