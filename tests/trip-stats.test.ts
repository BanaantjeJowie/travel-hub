import test from "node:test";
import assert from "node:assert/strict";
import { haversineKm, routeDistanceKm, tripDurationDays } from "../src/lib/trip-stats";

test("haversineKm computes Brussels to Paris ~ 264 km", () => {
  const d = haversineKm(50.8503, 4.3517, 48.8566, 2.3522);
  assert.ok(d > 255 && d < 275, `got ${d}`);
});

test("routeDistanceKm skips points without coordinates", () => {
  const km = routeDistanceKm([
    { latitude: 50.85, longitude: 4.35 },
    { latitude: null, longitude: null },
    { latitude: 51.05, longitude: 3.72 },
    { latitude: 51.05, longitude: 3.72 },
  ]);
  assert.ok(km > 45 && km < 70, `got ${km}`);
});

test("tripDurationDays prefers start/end dates and falls back to event dates", () => {
  assert.equal(tripDurationDays("2027-03-01", "2027-03-14"), 14);
  assert.equal(tripDurationDays(null, null, ["2026-12-01T10:00:00Z", "2026-12-01T18:00:00Z", "2026-12-03T09:00:00Z"]), 2);
  assert.equal(tripDurationDays(null, null, []), null);
});
