import type { Card, Drawn } from "./types.ts";

/**
 * Kartu harian. Hanya kartu hari ini yang diingat, di perangkat pengguna sendiri (Local Storage),
 * supaya satu hari tetap satu kartu. Kalau penyimpanan diblokir, diingat selama halaman terbuka.
 */
const KEY = "tarocat.harian";
let memory: string | null = null;

/** Tanggal lokal pengguna, bukan UTC, supaya kartunya berganti tepat tengah malam. */
export const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function saveDaily({ card, orientation }: Drawn, now = new Date()) {
  memory = JSON.stringify({ day: localDay(now), card_id: card.card_id, orientation });
  try { localStorage.setItem(KEY, memory); } catch { /* cukup di memori */ }
}

export function todaysCard(cards: readonly Card[], now = new Date()): Drawn | null {
  let raw = memory;
  try { raw = localStorage.getItem(KEY) ?? raw; } catch { /* penyimpanan diblokir */ }
  try {
    const saved = JSON.parse(raw ?? "null");
    const card = saved?.day === localDay(now) && cards.find((c) => c.card_id === saved.card_id);
    return card && (saved.orientation === "upright" || saved.orientation === "reversed") ? { card, orientation: saved.orientation } : null;
  } catch { return null; }
}

/** Fitur riwayat sudah dihapus, jadi catatan lamanya di perangkat ikut dibersihkan. */
export function forgetHistory() {
  try { localStorage.removeItem("tarocat.riwayat"); } catch { /* tidak ada yang perlu dihapus */ }
}
