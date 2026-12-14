import { test } from "node:test";
import assert from "node:assert/strict";
import { rankByInstallIntent, buildReport, buildJsonReport } from "./report.js";
import type { PersonaSimulationResult } from "./simulate.js";

function fakeResult(persona: string, score: number): PersonaSimulationResult {
  return {
    persona,
    critique: `${persona} critique`,
    rewrittenHeadline: `${persona} headline`,
    visualVariantSuggestion: `${persona} variant`,
    installIntentScore: score,
    firstScreenshotVerdict: `${persona} verdict`,
  };
}

test("buildReport has a first screenshot check section with one line per persona", () => {
  const empty = { ...fakeResult("Silent", 1), firstScreenshotVerdict: "" };
  const report = buildReport(
    "A sample description",
    [],
    { descriptionKeywords: [], matched: [], missing: [], coverageRatio: 0 },
    [fakeResult("Low", 2), fakeResult("High", 8), empty],
  );

  const start = report.indexOf("## First screenshot check");
  const end = report.indexOf("## Persona critiques");
  assert.ok(start !== -1 && start < end);
  const section = report.slice(start, end);
  const bullets = section.split("\n").filter((l) => l.startsWith("- "));
  assert.deepEqual(bullets, [
    "- **High** — High verdict",
    "- **Low** — Low verdict",
    "- **Silent** — (no verdict given)",
  ]);
});

test("rankByInstallIntent orders highest score first", () => {
  const results = [fakeResult("A", 3), fakeResult("B", 9), fakeResult("C", 6)];
  const ranked = rankByInstallIntent(results);
  assert.deepEqual(
    ranked.map((r) => r.persona),
    ["B", "C", "A"],
  );
});

test("buildReport lists personas in ranked order in the ranking section", () => {
  const results = [fakeResult("Low", 2), fakeResult("High", 8), fakeResult("Mid", 5)];
  const report = buildReport(
    "A sample description",
    [{ file: "shot1.png", text: "some text" }],
    { descriptionKeywords: ["sample"], matched: [], missing: ["sample"], coverageRatio: 0 },
    results,
  );

  const rankingSectionStart = report.indexOf("## Persona ranking");
  const critiquesSectionStart = report.indexOf("## Persona critiques");
  const rankingSection = report.slice(rankingSectionStart, critiquesSectionStart);

  const highIndex = rankingSection.indexOf("High");
  const midIndex = rankingSection.indexOf("Mid");
  const lowIndex = rankingSection.indexOf("Low");

  assert.ok(highIndex < midIndex);
  assert.ok(midIndex < lowIndex);
});

test("buildReport renders failed personas near the top with a one-line reason", () => {
  const report = buildReport(
    "A sample description",
    [{ file: "shot1.png", text: "some text" }],
    { descriptionKeywords: [], matched: [], missing: [], coverageRatio: 0 },
    [fakeResult("Ok", 7)],
    [{ persona: "Broken", reason: "529 overloaded\nmore detail" }],
  );

  const failuresStart = report.indexOf("## Personas that failed to simulate");
  assert.ok(failuresStart !== -1);
  assert.ok(failuresStart < report.indexOf("## Persona ranking"));
  assert.ok(report.includes("- **Broken** — 529 overloaded more detail"));
  assert.ok(report.includes("1. **Ok** — install intent: 7/10"));
});

test("buildReport omits the failures section when nothing failed", () => {
  const report = buildReport(
    "A sample description",
    [],
    { descriptionKeywords: [], matched: [], missing: [], coverageRatio: 0 },
    [fakeResult("Ok", 7)],
  );
  assert.ok(!report.includes("failed to simulate"));
});

test("buildJsonReport ranks personas and includes keyword coverage", () => {
  const results = [fakeResult("Low", 2), fakeResult("High", 8), fakeResult("Mid", 5)];
  const keywordReport = {
    descriptionKeywords: ["sample", "text"],
    matched: [{ keyword: "text", occurrences: 1 }],
    missing: ["sample"],
    coverageRatio: 0.5,
  };
  const json = buildJsonReport(
    "A sample description",
    [{ file: "shot1.png", text: "some text" }],
    keywordReport,
    results,
  );

  assert.equal(json.schemaVersion, 1);
  assert.ok(!Number.isNaN(Date.parse(json.generatedAt)));
  assert.deepEqual(
    json.personas.map((p) => p.persona),
    ["High", "Mid", "Low"],
  );
  assert.equal(json.personas[0].firstScreenshotVerdict, "High verdict");
  assert.equal(json.keywordCoverage.coverageRatio, 0.5);
  assert.deepEqual(json.keywordCoverage.matched, [{ keyword: "text", occurrences: 1 }]);
  assert.deepEqual(json.keywordCoverage.missing, ["sample"]);
  assert.deepEqual(json.ocr, [{ file: "shot1.png", text: "some text" }]);
  assert.deepEqual(JSON.parse(JSON.stringify(json)), json);
});
