import { test } from "node:test";
import assert from "node:assert/strict";
import { imageMediaType } from "./simulate.js";

test("imageMediaType maps screenshot extensions to API media types", () => {
  assert.equal(imageMediaType("a.png"), "image/png");
  assert.equal(imageMediaType("dir/b.jpg"), "image/jpeg");
  assert.equal(imageMediaType("c.JPEG"), "image/jpeg");
  assert.equal(imageMediaType("d.webp"), "image/webp");
  assert.equal(imageMediaType("e.bmp"), null);
});
