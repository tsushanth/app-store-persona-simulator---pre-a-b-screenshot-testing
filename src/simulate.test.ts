import { test } from "node:test";
import assert from "node:assert/strict";
import { mediaTypeForFile } from "./simulate.js";

test("mediaTypeForFile maps supported screenshot extensions", () => {
  assert.equal(mediaTypeForFile("a.png"), "image/png");
  assert.equal(mediaTypeForFile("b.jpg"), "image/jpeg");
  assert.equal(mediaTypeForFile("c.JPEG"), "image/jpeg");
  assert.equal(mediaTypeForFile("dir/d.webp"), "image/webp");
  assert.equal(mediaTypeForFile("e.txt"), null);
});
