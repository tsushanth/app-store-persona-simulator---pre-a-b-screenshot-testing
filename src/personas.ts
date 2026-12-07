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
 * Validates untrusted JSON (e.g. from a --personas file) and returns it as a
 * Persona list. Throws an error naming the offending entry index otherwise.
 */
export function parsePersonas(json: unknown): Persona[] {
  if (!Array.isArray(json) || json.length === 0) {
    throw new Error("Personas must be a non-empty JSON array");
  }
  return json.map((entry, i) => {
    const where = `Persona entry ${i}`;
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
      throw new Error(`${where} must be an object`);
    }
    const { name, voice, priorities } = entry as Record<string, unknown>;
    if (typeof name !== "string" || name.trim() === "") {
      throw new Error(`${where} must have a non-empty string "name"`);
    }
    if (typeof voice !== "string") {
      throw new Error(`${where} ("${name}") must have a string "voice"`);
    }
    if (
      !Array.isArray(priorities) ||
      priorities.length === 0 ||
      !priorities.every((p) => typeof p === "string" && p.trim() !== "")
    ) {
      throw new Error(`${where} ("${name}") must have a non-empty string array "priorities"`);
    }
    return { name, voice, priorities: [...priorities] };
  });
}
