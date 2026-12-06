/* Director rule: while a big slammed word is on screen, the one-word caption must not repeat it.
   Words compare case-insensitive, punctuation dropped; a hyphenated word counts whole and by its parts
   ("2–4" = 24, 2, 4; "100-metre" = 100metre, 100, metre). ALIAS maps spoken forms to their big versions. */
const ALIAS: Record<string, string> = { kilometres: "km", kilometre: "km", metre: "m", metres: "m", "22000": "22220" };
const COMPOUND: Record<string, string[]> = { openstreetmap: ["open", "street", "map"] };

const keys = (text: string): string[] =>
  text
    .toLowerCase()
    .split(/\s+/)
    .flatMap((tok) => {
      const t = tok.replace(/[^\p{L}\p{N}\-–—]/gu, "");
      const parts = t.split(/[-–—]/).filter(Boolean);
      const joined = parts.join("");
      return [joined, ...(parts.length > 1 ? parts : []), ...(COMPOUND[joined] ?? [])];
    })
    .filter(Boolean)
    .map((k) => ALIAS[k] ?? k);

/** True when the caption word repeats any word of the big text currently on screen. */
export const dupOfBig = (caption: string, big: string[]): boolean => {
  if (!big.length) return false;
  const on = new Set(big.flatMap(keys));
  return keys(caption).some((k) => on.has(k));
};
