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
  const input = [{ name: "Meditator", voice: "Calm.", priorities: ["low stress"] }];
  assert.deepEqual(parsePersonas(input), input);
});

test("parsePersonas rejects non-array or empty input", () => {
  assert.throws(() => parsePersonas({}), /non-empty JSON array/);
  assert.throws(() => parsePersonas([]), /non-empty JSON array/);
});

test("parsePersonas names the bad entry index", () => {
  const ok = { name: "A", voice: "v", priorities: ["p"] };
  assert.throws(() => parsePersonas([ok, { name: "B", voice: "v" }]), /entry 1.*priorities/);
  assert.throws(() => parsePersonas([{ name: "", voice: "v", priorities: ["p"] }]), /entry 0.*name/);
  assert.throws(() => parsePersonas([{ name: "C", priorities: ["p"] }]), /entry 0.*voice/);
  assert.throws(() => parsePersonas([{ name: "D", voice: "v", priorities: [1] }]), /entry 0.*priorities/);
  assert.throws(() => parsePersonas(["x"]), /entry 0 must be an object/);
});
