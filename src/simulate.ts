import Anthropic from "@anthropic-ai/sdk";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Persona } from "./personas.js";

export interface PersonaSimulationResult {
  persona: string;
  critique: string;
  rewrittenHeadline: string;
  visualVariantSuggestion: string;
  installIntentScore: number;
}

const MODEL = "claude-sonnet-4-5";

// Anthropic API limit is 5 MB per image (applied to the base64-encoded data).
export const MAX_IMAGE_BASE64_BYTES = 5 * 1024 * 1024;

export type ImageMediaType = "image/png" | "image/jpeg" | "image/webp" | "image/gif";

export function mediaTypeForFile(file: string): ImageMediaType | null {
  switch (path.extname(file).toLowerCase()) {
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    default:
      return null;
  }
}

async function loadImageBlocks(
  screenshotFiles: string[],
): Promise<Anthropic.ImageBlockParam[]> {
  const blocks: Anthropic.ImageBlockParam[] = [];
  for (const file of screenshotFiles) {
    const mediaType = mediaTypeForFile(file);
    if (!mediaType) {
      console.warn(`Skipping image upload for ${file}: unsupported file type (OCR text only).`);
      continue;
    }
    const data = (await readFile(file)).toString("base64");
    if (data.length > MAX_IMAGE_BASE64_BYTES) {
      console.warn(`Skipping image upload for ${file}: exceeds 5 MB API limit (OCR text only).`);
      continue;
    }
    blocks.push({ type: "image", source: { type: "base64", media_type: mediaType, data } });
  }
  return blocks;
}

function buildPrompt(
  persona: Persona,
  description: string,
  ocrTexts: string[],
  imageCount: number,
): string {
  const screenshotText = ocrTexts
    .map((text, i) => `Screenshot ${i + 1} OCR text:\n"""${text || "(no text detected)"}"""`)
    .join("\n\n");

  return `You are roleplaying as a specific App Store shopper persona: "${persona.name}".
Voice/attitude: ${persona.voice}
What this persona cares about most: ${persona.priorities.join("; ")}

You are looking at an App Store listing.${
    imageCount > 0
      ? ` ${imageCount} of its screenshot image(s) are attached above, in order; judge their visual layout, colours, polish and clarity as a shopper would.`
      : ""
  } Here is the app's description:
"""${description}"""

Here is the text visible in the app's screenshots (extracted via OCR, so it reflects what
Apple's screenshot text indexing would also pick up):
${screenshotText}

Respond ONLY with a JSON object (no markdown fences, no extra prose) with exactly these keys:
{
  "critique": "2-4 sentences, in this persona's voice, on their first impression and whether the listing sells them on installing",
  "rewrittenHeadline": "a single rewritten headline/caption suggestion that would land better for this persona",
  "visualVariantSuggestion": "a plain-text description of one concrete change to the screenshots (not a generated image) that would better sell this persona",
  "installIntentScore": <integer 1-10, this persona's honest likelihood of installing based on this listing as-is>
}`;
}

function parseResponse(raw: string, personaName: string): PersonaSimulationResult {
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error(
      `Could not find JSON in Claude's response for persona "${personaName}": ${raw}`,
    );
  }
  const parsed = JSON.parse(jsonMatch[0]);
  return {
    persona: personaName,
    critique: String(parsed.critique ?? "").trim(),
    rewrittenHeadline: String(parsed.rewrittenHeadline ?? "").trim(),
    visualVariantSuggestion: String(parsed.visualVariantSuggestion ?? "").trim(),
    installIntentScore: Number(parsed.installIntentScore ?? 0),
  };
}

export async function simulatePersona(
  client: Anthropic,
  persona: Persona,
  description: string,
  ocrTexts: string[],
  screenshotFiles: string[] = [],
): Promise<PersonaSimulationResult> {
  const imageBlocks = await loadImageBlocks(screenshotFiles);
  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: [
          ...imageBlocks,
          {
            type: "text",
            text: buildPrompt(persona, description, ocrTexts, imageBlocks.length),
          },
        ],
      },
    ],
  });

  const textBlock = message.content.find((block) => block.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error(`No text response from Claude for persona "${persona.name}"`);
  }

  return parseResponse(textBlock.text, persona.name);
}
