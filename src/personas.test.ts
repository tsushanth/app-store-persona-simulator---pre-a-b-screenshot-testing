import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAS, parsePersonas } from "./personas.js";

test("persona list is non-empty and each entry has required fields", () => {
  assert.ok(PERSONAS.length >= 3, "expected at least 3 personas for the demo");

  for (const persona of PERSONAS) {
    assert.equal(typeof persona.name, "string");
    assert.ok(persona.name.length > 0);

    assert.equal(typeof persona.voice, "string");
    assert.ok(persona.voice.length > 0);

    assert.ok(Array.isArray(persona.priorities));
    assert.ok(persona.priorities.length > 0);
    for (const priority of persona.priorities) {
      assert.equal(typeof priority, "string");
      assert.ok(priority.length > 0);
    }
  }
});

test("persona names are unique", () => {
  const names = PERSONAS.map((p) => p.name);
  assert.equal(new Set(names).size, names.length);
});

test("parsePersonas accepts a valid list", () => {
  const input = [{ name: "Meditator", voice: "calm", priorities: ["short sessions"] }];
  assert.deepEqual(parsePersonas(input), input);
});

test("parsePersonas rejects empty or non-array input", () => {
  assert.throws(() => parsePersonas([]), /non-empty JSON array/);
  assert.throws(() => parsePersonas({ name: "x" }), /non-empty JSON array/);
});

test("parsePersonas names the index of a bad entry", () => {
  const good = { name: "A", voice: "v", priorities: ["p"] };
  assert.throws(() => parsePersonas([good, { name: "B", voice: "v" }]), /index 1.*priorities/);
  assert.throws(() => parsePersonas([{ name: "", voice: "v", priorities: ["p"] }]), /index 0.*name/);
  assert.throws(() => parsePersonas([good, good, { name: "C", priorities: ["p"] }]), /index 2.*voice/);
  assert.throws(() => parsePersonas([{ name: "D", voice: "v", priorities: [1] }]), /index 0.*priorities/);
  assert.throws(() => parsePersonas(["oops"]), /index 0 must be an object/);
});
