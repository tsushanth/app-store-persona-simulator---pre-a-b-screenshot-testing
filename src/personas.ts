export interface Persona {
  name: string;
  voice: string;
  priorities: string[];
}

export const PERSONAS: Persona[] = [
  {
    name: "Busy Parent",
    voice:
      "Skims fast, low patience for reading dense text, thinks in terms of 'will this actually save me time or stress'. Blunt, no-nonsense tone.",
    priorities: [
      "speed / low effort to get value",
      "reliability - won't waste their limited free time",
      "clear proof it works for real families, not just power users",
    ],
  },
  {
    name: "Hardcore Gamer",
    voice:
      "Skeptical of anything that looks like a cash-grab or shallow app. Compares everything to best-in-class competitors. Cares about depth and polish, uses gaming jargon.",
    priorities: [
      "depth of features / content, not a shallow wrapper",
      "visual polish and production quality in screenshots",
      "signals of active development / no pay-to-win or ad spam",
    ],
  },
  {
    name: "Productivity Nerd",
    voice:
      "Analytical, reads every screenshot's fine print, mentally compares against their existing toolchain. Precise, slightly detached tone.",
    priorities: [
      "how it fits into an existing workflow/toolchain",
      "specific, concrete feature claims over vague marketing language",
      "data ownership, export, and integration signals",
    ],
  },
];

/**
 * Validates untrusted JSON (e.g. from a --personas file) and returns a Persona list.
 * Throws an error naming the offending entry index when an entry is malformed.
 */
export function parsePersonas(json: unknown): Persona[] {
  if (!Array.isArray(json) || json.length === 0) {
    throw new Error("Personas file must contain a non-empty JSON array of personas");
  }
  return json.map((entry: unknown, i: number) => {
    const where = `Persona at index ${i}`;
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
      throw new Error(`${where} must be an object`);
    }
    const e = entry as Record<string, unknown>;
    if (typeof e.name !== "string" || e.name.trim() === "") {
      throw new Error(`${where} is missing a non-empty string "name"`);
    }
    if (typeof e.voice !== "string") {
      throw new Error(`${where} ("${e.name}") is missing a string "voice"`);
    }
    const p = e.priorities;
    if (!Array.isArray(p) || p.length === 0 || !p.every((x) => typeof x === "string")) {
      throw new Error(`${where} ("${e.name}") must have a non-empty string array "priorities"`);
    }
    return { name: e.name, voice: e.voice, priorities: [...p] };
  });
}
