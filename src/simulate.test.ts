import { test } from "node:test";
import assert from "node:assert/strict";
import Anthropic from "@anthropic-ai/sdk";
import { simulatePersona } from "./simulate.js";
import type { Persona } from "./personas.js";

const persona: Persona = {
  name: "Busy Parent",
  voice: "tired but practical",
  priorities: ["saves time", "safe for kids"],
};

type Step = { content: Array<{ type: string; text?: string }> } | Error;

// Fake client: returns (or throws) each step in order and records the request params.
function fakeClient(steps: Step[]) {
  const calls: any[] = [];
  const client = {
    messages: {
      create: async (params: any) => {
        calls.push(params);
        const step = steps[calls.length - 1];
        if (!step) throw new Error("unexpected extra call");
        if (step instanceof Error) throw step;
        return step;
      },
    },
  };
  return { client: client as unknown as Anthropic, calls };
}

const text = (t: string) => ({ content: [{ type: "text", text: t }] });

const validJson = JSON.stringify({
  critique: "  Looks handy.  ",
  rewrittenHeadline: "Dinner in 10 minutes",
  visualVariantSuggestion: "Show a parent cooking",
  installIntentScore: 7,
  firstScreenshotVerdict: " Yes, the hero promises fast dinners. ",
});

test("simulatePersona parses a JSON reply and builds the prompt from inputs", async () => {
  const { client, calls } = fakeClient([text(`Sure!\n${validJson}\nThanks`)]);
  const result = await simulatePersona(client, persona, "Meal planner app", ["Plan meals", ""]);

  assert.deepEqual(result, {
    persona: "Busy Parent",
    critique: "Looks handy.",
    rewrittenHeadline: "Dinner in 10 minutes",
    visualVariantSuggestion: "Show a parent cooking",
    installIntentScore: 7,
    firstScreenshotVerdict: "Yes, the hero promises fast dinners.",
  });
  assert.equal(calls.length, 1);
  const prompt: string = calls[0].messages[0].content;
  assert.match(prompt, /"Busy Parent"/);
  assert.match(prompt, /saves time; safe for kids/);
  assert.match(prompt, /Meal planner app/);
  assert.match(prompt, /Screenshot 1 OCR text:\n"""Plan meals"""/);
  assert.match(prompt, /Screenshot 2 OCR text:\n"""\(no text detected\)"""/);
  assert.match(prompt, /Screenshot 1 is the hero screenshot/);
  assert.match(prompt, /"firstScreenshotVerdict"/);
});

test("simulatePersona defaults missing fields and skips non-text blocks", async () => {
  const { client } = fakeClient([
    { content: [{ type: "tool_use" }, { type: "text", text: "{}" }] },
  ]);
  const result = await simulatePersona(client, persona, "desc", []);
  assert.deepEqual(result, {
    persona: "Busy Parent",
    critique: "",
    rewrittenHeadline: "",
    visualVariantSuggestion: "",
    installIntentScore: 0,
    firstScreenshotVerdict: "",
  });
});

test("simulatePersona does not retry non-retryable API errors", async () => {
  const apiErr = new Anthropic.BadRequestError(400, undefined, "bad request", undefined as any);
  const { client, calls } = fakeClient([apiErr]);
  await assert.rejects(simulatePersona(client, persona, "desc", []), (err) => err === apiErr);
  assert.equal(calls.length, 1);
});

test("simulatePersona retries once after an unparseable reply", async () => {
  const { client, calls } = fakeClient([text("no json here"), text(validJson)]);
  const result = await simulatePersona(client, persona, "desc", []);
  assert.equal(result.installIntentScore, 7);
  assert.equal(calls.length, 2);
});

test("simulatePersona rejects when the retry also fails", async () => {
  const { client, calls } = fakeClient([
    new Anthropic.RateLimitError(429, undefined, "slow down", undefined as any),
    { content: [] },
  ]);
  await assert.rejects(
    simulatePersona(client, persona, "desc", []),
    /No text response from Claude for persona "Busy Parent"/,
  );
  assert.equal(calls.length, 2);
});
