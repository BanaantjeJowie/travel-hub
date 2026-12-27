import test from "node:test";
import assert from "node:assert/strict";
import { rateLimit, resetRateLimits } from "../src/lib/rate-limit";

test("rateLimit allows up to the limit within the window and then blocks", () => {
  resetRateLimits();
  for (let i = 0; i < 5; i += 1) assert.equal(rateLimit("k1", 5, 60_000).ok, true);
  const blocked = rateLimit("k1", 5, 60_000);
  assert.equal(blocked.ok, false);
  assert.ok(blocked.retryAfterSec >= 1);
});

test("rateLimit buckets are independent per key", () => {
  resetRateLimits();
  assert.equal(rateLimit("a", 1, 60_000).ok, true);
  assert.equal(rateLimit("a", 1, 60_000).ok, false);
  assert.equal(rateLimit("b", 1, 60_000).ok, true);
});
