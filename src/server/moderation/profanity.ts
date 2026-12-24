import fs from "node:fs";
import path from "node:path";

// Parity with ProfanityFilterService + moderation/profanity-{en,my}.txt.
const DATA_DIR = path.join(process.cwd(), "src", "data", "moderation");

let cached: { en: string[]; my: string[] } | null = null;

function loadTerms(filename: string): string[] {
  try {
    return fs.readFileSync(path.join(DATA_DIR, filename), "utf8")
      .split(/\r?\n/)
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.length > 0 && !s.startsWith("#"));
  } catch {
    return [];
  }
}

export function getWordLists() {
  if (!cached) cached = { en: loadTerms("profanity-en.txt"), my: loadTerms("profanity-my.txt") };
  return cached;
}

export function containsProfanity(text: string | null | undefined): boolean {
  if (!text) return false;
  const lower = text.toLowerCase();
  const { en, my } = getWordLists();
  return [...en, ...my].some((term) => lower.includes(term));
}
