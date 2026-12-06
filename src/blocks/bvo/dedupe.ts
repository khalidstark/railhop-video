/* Director rule (whole film): while a big headline word or number is on screen,
   the one-word caption must not repeat it. Case-insensitive, punctuation ignored,
   simple plural folded (VANS = van, PLACES = place), numbers match their big versions (25% = 25). */
export type Big = [number, number, string]; // [first frame visible, last frame visible (exclusive), the big text]

const norm = (w: string) => {
  const s = w.toLowerCase().replace(/[^a-z0-9]/g, "");
  return s.length > 3 && s.endsWith("s") ? s.slice(0, -1) : s;
};

export const bigHides = (bigs: Big[]) => (f: number, word: string) => {
  const w = norm(word);
  if (!w) return false;
  return bigs.some(([a, b, text]) => f >= a && f < b && text.split(/\s+/).some((t) => norm(t) === w));
};
