import { t as tr } from "@/lib/i18n";
// Free OpenStreetMap Nominatim helpers (Persian results). Fine for light use; swap for a paid provider at scale.
export type GeoHit = { lat: number; lng: number; label: string };

export async function searchPlaces(q: string): Promise<GeoHit[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=fa&countrycodes=ir&q=${encodeURIComponent(q)}`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const rows = await res.json();
  return rows.map((r: any) => ({ lat: Number(r.lat), lng: Number(r.lon), label: r.display_name as string }));
}

export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=fa&zoom=18&lat=${lat}&lon=${lng}`);
    const j = await res.json();
    const a = j.address ?? {};
    const parts = [a.road, a.neighbourhood || a.suburb, a.city || a.town || a.village].filter(Boolean);
    return parts.length ? parts.join(tr("،")) : (j.display_name ?? "");
  } catch { return ""; }
}
