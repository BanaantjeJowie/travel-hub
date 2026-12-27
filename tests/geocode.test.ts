import test from "node:test";
import assert from "node:assert/strict";
import { forwardGeocode, reverseGeocode } from "../src/lib/geocode";

test("forwardGeocode returns coordinates and caches the request", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = (async () => {
    calls += 1;
    return new Response(
      JSON.stringify([{ lat: "50.8503", lon: "4.3517", display_name: "Brussels, Belgium" }]),
      { status: 200 },
    );
  }) as typeof fetch;

  try {
    const first = await forwardGeocode("Brussels");
    const second = await forwardGeocode("Brussels");
    assert.deepEqual(first, { latitude: 50.8503, longitude: 4.3517, label: "Brussels, Belgium" });
    assert.deepEqual(second, first);
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = original;
  }
});

test("forwardGeocode returns null for empty input without calling fetch", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = (async () => {
    calls += 1;
    return new Response("[]", { status: 200 });
  }) as typeof fetch;
  try {
    assert.equal(await forwardGeocode("   "), null);
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = original;
  }
});

test("reverseGeocode prefers city over counties and countries", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        address: { county: "Some County", state: "Some State", country: "Belgium", city: "Ghent" },
        display_name: "Ghent, Belgium",
      }),
      { status: 200 },
    )) as typeof fetch;

  try {
    assert.equal(await reverseGeocode(51.05, 3.72), "Ghent");
  } finally {
    globalThis.fetch = original;
  }
});
