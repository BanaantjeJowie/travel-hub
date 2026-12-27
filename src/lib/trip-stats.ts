export type GeoPoint = { latitude: number | null; longitude: number | null };

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function routeDistanceKm(points: GeoPoint[]): number {
  let total = 0;
  let prev: { lat: number; lon: number } | null = null;
  for (const p of points) {
    if (typeof p.latitude !== "number" || typeof p.longitude !== "number") continue;
    if (prev) total += haversineKm(prev.lat, prev.lon, p.latitude, p.longitude);
    prev = { lat: p.latitude, lon: p.longitude };
  }
  return Math.round(total);
}

export function tripDurationDays(
  startDate: string | Date | null,
  endDate: string | Date | null,
  eventDates: (string | Date | null)[] = [],
): number | null {
  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
      const days = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
      return days > 0 ? days : null;
    }
  }
  const unique = new Set(
    eventDates
      .filter((d): d is string | Date => !!d)
      .map((d) => new Date(d))
      .filter((d) => !Number.isNaN(d.getTime()))
      .map((d) => d.toISOString().slice(0, 10)),
  );
  return unique.size > 0 ? unique.size : null;
}
