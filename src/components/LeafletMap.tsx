"use client";
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useTheme } from "next-themes";

const TILE = "https://tile.openstreetmap.org/{z}/{x}/{y}.png"; // free, no API key

// Leaflet's default marker PNGs break under bundlers, so draw our own pin with CSS.
const pin = () => L.divIcon({
  className: "",
  iconSize: [44, 56],
  iconAnchor: [22, 52],
  html: `<div class="brew-pin"><span class="brew-pin-pulse"></span><svg width="44" height="56" viewBox="0 0 44 56"><path d="M22 2C11.5 2 3 10.2 3 20.4 3 34 22 54 22 54s19-20 19-33.6C41 10.2 32.5 2 22 2z" fill="#1f6e3f" stroke="#fff" stroke-width="3"/><circle cx="22" cy="20" r="7" fill="#fff"/></svg></div>`,
});

export type MapApi = { flyTo: (lat: number, lng: number, zoom?: number) => void };

export default function LeafletMap({
  lat, lng, onChange, interactive = true, apiRef,
}: {
  lat: number; lng: number; onChange?: (lat: number, lng: number) => void; interactive?: boolean; apiRef?: React.MutableRefObject<MapApi | null>;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  const tiles = useRef<L.TileLayer | null>(null);
  const cb = useRef(onChange);
  cb.current = onChange; // always call the latest handler (the map is created only once)
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { zoomControl: false, attributionControl: false, dragging: interactive, scrollWheelZoom: interactive, doubleClickZoom: interactive, touchZoom: interactive })
      .setView([lat, lng], 16);
    tiles.current = L.tileLayer(TILE, { maxZoom: 19 }).addTo(m);
    L.control.attribution({ prefix: false, position: "bottomleft" }).addAttribution("© OpenStreetMap").addTo(m);
    const mk = L.marker([lat, lng], { icon: pin(), draggable: interactive }).addTo(m);
    mk.on("dragend", () => { const p = mk.getLatLng(); cb.current?.(p.lat, p.lng); });
    if (interactive) m.on("click", (e: L.LeafletMouseEvent) => { mk.setLatLng(e.latlng); m.panTo(e.latlng); cb.current?.(e.latlng.lat, e.latlng.lng); });
    map.current = m; marker.current = mk;
    if (apiRef) apiRef.current = { flyTo: (la, ln, z = 17) => { mk.setLatLng([la, ln]); m.flyTo([la, ln], z, { duration: 0.8 }); } };
    setTimeout(() => m.invalidateSize(), 250);
    return () => { m.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div className={`h-full w-full ${resolvedTheme === "dark" ? "map-dark" : ""}`}><div ref={el} className="h-full w-full z-0" /></div>;
}
