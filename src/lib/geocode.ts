const USER_AGENT = "TravelHub/1.0 (self-hosted personal travel journal)";
const NOMINATIM = "https://nominatim.openstreetmap.org";

type CacheEntry = { value: unknown; expires: number };
const cache = new Map<string, CacheEntry>();
const CACHE_TTL = 1000 * 60 * 60 * 24;

let lastRequest = 0;

async function throttle(): Promise<void> {
  const now = Date.now();
  const wait = Math.max(0, 1100 - (now - lastRequest));
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastRequest = Date.now();
}

async function fetchJson(url: string): Promise<unknown> {
  const cached = cache.get(url);
  if (cached && cached.expires > Date.now()) return cached.value;
  await throttle();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    cache.set(url, { value: data, expires: Date.now() + CACHE_TTL });
    return data;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export type GeoPoint = { latitude: number; longitude: number; label: string | null };

export async function forwardGeocode(query: string): Promise<GeoPoint | null> {
  const q = query.trim();
  if (!q) return null;
  const url = `${NOMINATIM}/search?q=${encodeURIComponent(q)}&format=json&limit=1&accept-language=en`;
  const data = (await fetchJson(url)) as Array<{ lat?: string; lon?: string; display_name?: string }> | null;
  if (!Array.isArray(data) || data.length === 0) return null;
  const hit = data[0];
  const latitude = Number(hit.lat);
  const longitude = Number(hit.lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { latitude, longitude, label: hit.display_name ?? null };
}

export async function reverseGeocode(latitude: number, longitude: number): Promise<string | null> {
  const url = `${NOMINATIM}/reverse?lat=${latitude}&lon=${longitude}&format=json&zoom=10&accept-language=en`;
  const data = (await fetchJson(url)) as
    | { address?: Record<string, string>; display_name?: string }
    | null;
  if (!data) return null;
  const a = data.address ?? {};
  const name =
    a.city ||
    a.town ||
    a.village ||
    a.municipality ||
    a.county ||
    a.state ||
    a.country ||
    data.display_name?.split(",")[0] ||
    null;
  return name ? name.trim() : null;
}
