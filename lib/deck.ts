import type { Card, Drawn } from "./types.ts";

/** Bilangan bulat acak 0..n-1 tanpa bias (rejection sampling). */
export function randomInt(n: number): number {
  const limit = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % n;
}

/**
 * Mengacak salinan dek (Fisher-Yates) dan menentukan arah tiap kartu.
 * Peluang tegak dan terbalik sama besar, masing-masing satu dari dua.
 */
export function shuffle(cards: readonly Card[]): Drawn[] {
  const deck: Drawn[] = cards.map((card) => ({
    card,
    orientation: randomInt(2) === 0 ? "upright" : "reversed",
  }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
