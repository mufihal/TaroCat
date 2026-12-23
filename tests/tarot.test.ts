import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import cardsJson from "../data/cards.json" with { type: "json" };
import spreadsJson from "../data/spreads.json" with { type: "json" };
import { shuffle } from "../lib/deck.ts";
import { saveDaily, todaysCard } from "../lib/daily.ts";
import { ANSWER, answerOf, interpret, shareText, summarize } from "../lib/interpret.ts";
import { FACE, REACTIONS, reactTo, taroFor } from "../lib/taro.ts";
import type { Card, Drawn, Orientation, Spread } from "../lib/types.ts";

const cards = cardsJson as Card[];
const spreads = spreadsJson as Spread[];
const three = spreads.find((s) => s.spread_id === "tiga-kartu")!;

test("dek berisi 78 kartu lengkap dengan gambar", () => {
  assert.equal(cards.length, 78);
  assert.equal(new Set(cards.map((c) => c.card_id)).size, 78);
  assert.equal(cards.filter((c) => c.arcana_type === "Major").length, 22);
  for (const s of ["Wands", "Cups", "Swords", "Pentacles"]) assert.equal(cards.filter((c) => c.suit === s).length, 14);
  for (const c of cards) {
    assert.ok(existsSync(new URL(`../public/${c.image_asset}`, import.meta.url)), c.image_asset);
    assert.notEqual(c.upright_meaning, c.reversed_meaning);
    for (const t of [c.upright_meaning, c.reversed_meaning, c.symbolism, c.joke]) assert.ok(t.length > 20, c.name);
  }
});

test("pengacakan tidak mengulang kartu dan memakai kedua arah secara seimbang", () => {
  let reversed = 0;
  const first = new Map<string, number>();
  for (let i = 0; i < 4000; i++) {
    const deck = shuffle(cards);
    if (i < 50) assert.equal(new Set(deck.map((d) => d.card.card_id)).size, 78);
    reversed += deck.filter((d) => d.orientation === "reversed").length;
    first.set(deck[0].card.card_id, (first.get(deck[0].card.card_id) ?? 0) + 1);
  }
  assert.ok(Math.abs(reversed / (4000 * 78) - 0.5) < 0.01);
  assert.equal(first.size, 78);
  assert.ok(Math.max(...first.values()) < 110);
});

test("makna mengikuti arah kartu dan posisinya", () => {
  for (const card of cards)
    for (const orientation of ["upright", "reversed"] as Orientation[])
      for (const p of three.positions) {
        const text = interpret({ card, orientation }, p, three);
        assert.ok(text.startsWith(p.lead));
        assert.ok(text.endsWith(card[`${orientation}_meaning`]));
      }
});

test("rangkuman mempertimbangkan urutan, kelompok, dan arah", () => {
  const d = (id: string, orientation: Orientation): Drawn => ({ card: cards.find((c) => c.card_id === id)!, orientation });
  const a = summarize([d("the-fool", "upright"), d("the-star", "upright"), d("ace-of-cups", "upright")], three);
  assert.match(a[0], /awal baru.*harapan.*perasaan baru/);
  assert.match(a[1], /2 kartu Major/);
  assert.match(a[2], /Ketiganya tegak/);
  const b = summarize([d("two-of-cups", "reversed"), d("ace-of-cups", "upright"), d("the-sun", "upright")], three);
  assert.match(b[1], /Cups/);
  assert.match(b[2], /terakhirnya tegak/);
  // semua pola arah menghasilkan kalimat
  for (let m = 0; m < 8; m++) {
    const s = summarize(["the-fool", "ace-of-cups", "two-of-swords"].map((id, i) => d(id, m >> i & 1 ? "reversed" : "upright")), three);
    assert.equal(s.length, 3);
  }
  assert.match(shareText([d("the-fool", "reversed")], spreads[0], ""), /terbalik[\s\S]*hiburan dan refleksi/);
});

test("setiap ekspresi Taro punya gambar", () => {
  for (const f of Object.values(FACE)) for (const n of [f.eyes, f.mouth]) assert.ok(existsSync(new URL(`../public/adegan/${n}.webp`, import.meta.url)), n);
  for (const s of spreads) assert.ok(taroFor(`intro:${s.spread_id}`).dialogue_text);
});

const game = (id: string) => spreads.find((s) => s.spread_id === id)!;
const pickCard = (id: string, orientation: Orientation): Drawn => ({ card: cards.find((c) => c.card_id === id)!, orientation });

test("Ya atau Tidak memakai pemetaan tetap yang berimbang", () => {
  const spread = game("ya-tidak"), count = { yes: 0, no: 0, maybe: 0 };
  for (const card of cards) for (const o of ["upright", "reversed"] as Orientation[]) {
    const key = card.yes_no[o];
    count[key]++;
    const d = { card, orientation: o };
    assert.equal(answerOf(d, spread), ANSWER[key], card.name);
    assert.equal(interpret(d, spread.positions[0], spread), `${ANSWER[key].lead} ${card[`${o}_meaning`]}`);
    assert.equal(answerOf(d, three), null);
  }
  for (const n of Object.values(count)) assert.ok(n >= 156 / 4, JSON.stringify(count));
  assert.match(shareText([pickCard("the-sun", "upright")], spread, "Ikut?"), /Ikut\?[\s\S]*Cenderung ya/);
});

test("Cinta punya makna sendiri untuk tiap kartu dan arah", () => {
  const spread = game("cinta"), seen = new Set<string>();
  for (const card of cards) for (const o of ["upright", "reversed"] as Orientation[]) {
    seen.add(card.love[o]);
    assert.equal(interpret({ card, orientation: o }, spread.positions[0], spread), `${spread.positions[0].lead} ${card.love[o]}`);
  }
  assert.equal(seen.size, 156);
  for (let m = 0; m < 8; m++) {
    const s = summarize(["the-fool", "ace-of-cups", "two-of-swords"].map((id, i) => pickCard(id, m >> i & 1 ? "reversed" : "upright")), spread);
    assert.equal(s.length, 3);
    assert.doesNotMatch(s.join(" "), /masa depan/);
  }
});

test("kartu harian berlaku sampai tengah malam waktu pengguna", () => {
  const drawn = pickCard("the-star", "reversed");
  saveDaily(drawn, new Date(2026, 11, 24, 0, 5));
  assert.deepEqual(todaysCard(cards, new Date(2026, 11, 24, 23, 59)), drawn);
  assert.equal(todaysCard(cards, new Date(2026, 11, 25, 0, 0)), null);
});

test("setiap titik sentuh Taro punya reaksi", () => {
  const source = readFileSync(new URL("../components/Poke.tsx", import.meta.url), "utf8");
  const zones = new Set([...source.matchAll(/data-zone="(\w+)"/g)].map((m) => m[1]));
  assert.equal(zones.size, 11);
  for (const z of [...zones, "kartu", "bertubi"]) assert.ok(REACTIONS.some((r) => r.zone === z), z);
  for (const r of REACTIONS) assert.ok(FACE[r.expression], r.zone);
  assert.equal(reactTo("wajah", 0).line, "Hey, aku bukan kartu!");
  assert.notEqual(reactTo("wajah", 1).line, reactTo("wajah", 0).line);
});
