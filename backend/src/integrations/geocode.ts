import { loadEnv } from "../config/env";

export interface GeoResult { label: string; latitude: number; longitude: number }
/** Server-side proxy to public OpenStreetMap Nominatim (no API key; usage policy: identify app, ≤1 req/s). */
export async function geocode(query: string): Promise<GeoResult[]> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query); url.searchParams.set("format", "jsonv2"); url.searchParams.set("limit", "5");
  const r = await fetch(url, { headers: { "User-Agent": loadEnv().GEOCODER_USER_AGENT, Accept: "application/json" }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`Geocoder responded ${r.status}`);
  const rows = (await r.json()) as Array<{ display_name: string; lat: string; lon: string }>;
  return rows.map((x) => ({ label: x.display_name, latitude: Number(x.lat), longitude: Number(x.lon) })).filter((x) => Number.isFinite(x.latitude) && Number.isFinite(x.longitude));
}
