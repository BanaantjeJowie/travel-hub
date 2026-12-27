import test from "node:test";
import assert from "node:assert/strict";
import { sniffMime, isImageBuffer } from "../src/lib/media";

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
const MP4 = Buffer.from([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]);
const HTML = Buffer.from("<html><script>alert(1)</script></html>");

test("sniffMime detects common image and video formats", () => {
  assert.equal(sniffMime(PNG), "image/png");
  assert.equal(sniffMime(JPEG), "image/jpeg");
  assert.equal(sniffMime(MP4), "video/mp4");
  assert.equal(sniffMime(HTML), null);
  assert.equal(isImageBuffer(PNG), true);
  assert.equal(isImageBuffer(HTML), false);
});
