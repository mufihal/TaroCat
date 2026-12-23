import type { Drawn, Position, Spread } from "./types.ts";

export const ORIENTATION_LABEL = { upright: "Tegak", reversed: "Terbalik" } as const;

export const DISCLAIMER = "Hasil ini untuk hiburan dan refleksi, bukan kepastian tentang masa depan.";

export const keywords = (d: Drawn) => d.card.keywords[d.orientation];

/** Label dan pembuka jawaban untuk permainan Ya atau Tidak. Pemetaannya ada di data tiap kartu. */
export const ANSWER = {
  yes: { label: "Cenderung ya", lead: "Kartumu condong ke ya." },
  no: { label: "Cenderung tidak", lead: "Kartumu condong ke tidak, setidaknya untuk sekarang." },
  maybe: { label: "Mungkin", lead: "Kartumu belum condong ke mana-mana." },
} as const;

export const answerOf = (d: Drawn, spread: Spread) =>
  spread.category === "ya-tidak" ? ANSWER[d.card.yes_no[d.orientation]] : null;

/** Makna selalu diambil dari data kartu sesuai arah dan jenis permainannya, lalu diberi konteks posisi. */
export function interpret(d: Drawn, position: Position, spread: Spread): string {
  const meaning = spread.category === "cinta" ? d.card.love[d.orientation]
    : d.orientation === "upright" ? d.card.upright_meaning : d.card.reversed_meaning;
  const lead = answerOf(d, spread)?.lead ?? position.lead;
  return lead ? `${lead} ${meaning}` : meaning;
}

const SUIT_THEME: Record<string, string> = {
  Wands: "tindakan dan semangat",
  Cups: "perasaan dan hubungan",
  Swords: "pikiran dan komunikasi",
  Pentacles: "pekerjaan dan hal praktis",
};

/**
 * Rangkuman spread tiga kartu (Tiga Kartu dan Cinta). Aturannya tetap:
 * 1. alur tema dari posisi pertama ke terakhir,
 * 2. kelompok kartu yang dominan (dua kartu atau lebih),
 * 3. pola tegak dan terbalik antarposisi.
 */
export function summarize(drawn: Drawn[], spread: Spread): string[] {
  if (drawn.length < 2 || drawn.length !== spread.card_count) return [];
  const theme = (d: Drawn) => keywords(d)[0].toLowerCase();
  const [first, now, next] = drawn;
  const love = spread.category === "cinta";
  const out = [
    love
      ? `Perasaanmu membawa tema “${theme(first)}”. Yang perlu kamu lihat adalah “${theme(now)}”, dan kartu langkahmu bicara tentang “${theme(next)}”.`
      : `Ceritamu bergerak dari “${theme(first)}” ke “${theme(now)}”, dan arah berikutnya bicara tentang “${theme(next)}”.`,
  ];

  const majors = drawn.filter((d) => d.card.arcana_type === "Major").length;
  const suit = Object.keys(SUIT_THEME).find((s) => drawn.filter((d) => d.card.suit === s).length >= 2);
  if (majors >= 2) out.push(`Ada ${majors} kartu Major Arcana, jadi temanya cenderung besar dan layak kamu pikirkan pelan-pelan.`);
  else if (suit) out.push(`Kartu ${suit} muncul lebih dari sekali, jadi ceritanya banyak berkisar pada ${SUIT_THEME[suit]}.`);
  else out.push("Kartunya datang dari kelompok yang berbeda, " + (love ? "jadi urusan hati ini terhubung dengan beberapa sisi hidupmu." : "jadi ada beberapa sisi hidupmu yang saling terhubung di sini."));

  const [a, b, c] = drawn.map((d) => d.orientation === "reversed");
  const count = [a, b, c].filter(Boolean).length;
  if (love) {
    if (count === 0) out.push("Ketiganya tegak, jadi ini waktu yang enak untuk terbuka dan mengobrol.");
    else if (count === 3) out.push("Ketiganya terbalik, jadi rawat dirimu dulu sebelum mencari jawaban dari orang lain.");
    else if (c) out.push("Kartu langkahmu terbalik, jadi mulai dari hal yang kecil dan jangan memaksa diri.");
    else out.push("Ada bagian yang masih mengganjal, tetapi kartu langkahmu tegak. Obrolan yang jujur bisa jadi awalnya.");
  } else if (count === 0) out.push("Ketiganya tegak, tanda temanya sedang terbuka dan mudah kamu kenali.");
  else if (count === 3) out.push("Ketiganya terbalik, jadi ini ajakan untuk melambat dan melihat ke dalam dulu.");
  else if (!c) out.push("Ada yang sempat tertahan, tetapi kartu terakhirnya tegak, jadi arah berikutnya lebih mudah kamu baca.");
  else if (!b) out.push("Kartu masa depannya terbalik, jadi pakai kekuatanmu yang sekarang untuk melangkah lebih pelan dan siap.");
  else out.push("Kartu sekarang dan masa depan terbalik, jadi bereskan satu hal kecil dulu sebelum menambah yang baru.");
  return out;
}

export function shareText(drawn: Drawn[], spread: Spread, question: string): string {
  const lines = drawn.map((d, i) => {
    const p = spread.positions[i];
    const head = `${d.card.name} (${ORIENTATION_LABEL[d.orientation].toLowerCase()})`;
    const answer = answerOf(d, spread);
    return `${answer ? `${answer.label}. ` : ""}${spread.card_count > 1 ? `${p.label}: ` : ""}${head}\n${interpret(d, p, spread)}`;
  });
  return [
    `Hasil ${spread.spread_name} dari TaroCat`,
    ...(question ? [`Pertanyaanku: ${question}`] : []),
    ...lines,
    ...(spread.card_count > 1 ? [summarize(drawn, spread).join(" ")] : [`Kata Taro: ${drawn[0].card.joke}`]),
    DISCLAIMER,
  ].join("\n\n");
}
