import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeScore, parseResponse } from "./simulate.js";

test("normalizeScore reads numbers and numeric strings", () => {
  assert.equal(normalizeScore(7), 7);
  assert.equal(normalizeScore("7"), 7);
  assert.equal(normalizeScore("7/10"), 7);
  assert.equal(normalizeScore(6.6), 7);
});

test("normalizeScore clamps to 1-10", () => {
  assert.equal(normalizeScore(15), 10);
  assert.equal(normalizeScore(0), 1);
});

test("normalizeScore returns null when no number can be read", () => {
  assert.equal(normalizeScore("abc"), null);
  assert.equal(normalizeScore(undefined), null);
  assert.equal(normalizeScore(NaN), null);
});

test("parseResponse uses the normalized score", () => {
  const raw = JSON.stringify({
    critique: "c",
    rewrittenHeadline: "h",
    visualVariantSuggestion: "v",
    installIntentScore: "7/10",
  });
  assert.equal(parseResponse(raw, "P").installIntentScore, 7);
});

test("parseResponse throws on an unreadable score", () => {
  const raw = JSON.stringify({ critique: "c", installIntentScore: "abc" });
  assert.throws(() => parseResponse(raw, "P"), /installIntentScore/);
});
