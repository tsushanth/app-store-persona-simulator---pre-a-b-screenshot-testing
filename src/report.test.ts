import { test } from "node:test";
import assert from "node:assert/strict";
import {
  rankByInstallIntent,
  buildReport,
  buildJsonReport,
  JSON_REPORT_SCHEMA_VERSION,
} from "./report.js";
import type { PersonaSimulationResult } from "./simulate.js";

function fakeResult(persona: string, score: number): PersonaSimulationResult {
  return {
    persona,
    critique: `${persona} critique`,
    rewrittenHeadline: `${persona} headline`,
    visualVariantSuggestion: `${persona} variant`,
    installIntentScore: score,
  };
}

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

test("buildJsonReport ranks personas and includes coverage fields", () => {
  const results = [fakeResult("Low", 2), fakeResult("High", 8), fakeResult("Mid", 5)];
  const keywordReport = {
    descriptionKeywords: ["focus", "timer"],
    matched: [{ keyword: "focus", occurrences: 2 }],
    missing: ["timer"],
    coverageRatio: 0.5,
  };
  const ocr = [{ file: "shot1.png", text: "focus focus" }];

  const json = JSON.parse(
    JSON.stringify(buildJsonReport("  Focus timer  ", ocr, keywordReport, results)),
  );

  assert.equal(json.schemaVersion, JSON_REPORT_SCHEMA_VERSION);
  assert.ok(!Number.isNaN(Date.parse(json.generatedAt)));
  assert.equal(json.description, "Focus timer");
  assert.deepEqual(
    json.personas.map((p: { persona: string }) => p.persona),
    ["High", "Mid", "Low"],
  );
  assert.equal(json.keywordCoverage.coverageRatio, 0.5);
  assert.deepEqual(json.keywordCoverage.matched, [{ keyword: "focus", occurrences: 2 }]);
  assert.deepEqual(json.keywordCoverage.missing, ["timer"]);
  assert.deepEqual(json.ocr, ocr);
});
