"use client";
import { useEffect, useRef, useState } from "react";
import type { Card } from "../lib/types";

const FILTERS = ["Semua", "Major", "Wands", "Cups", "Swords", "Pentacles"];

export default function Library({ cards }: { cards: Card[] }) {
  const [filter, setFilter] = useState("Semua");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Card | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    // Fokus awal ke judul supaya di HP dialog terbuka dari atas, bukan dari tombol Tutup.
    document.getElementById("detail-nama")?.focus({ preventScroll: true });
    dialog.current?.scrollTo(0, 0);
  }, [open]);

  const q = query.trim().toLowerCase();
  const shown = cards.filter((c) =>
    (filter === "Semua" || c.arcana_type === filter || c.suit === filter) &&
    (!q || c.name.toLowerCase().includes(q)));

  return (
    <>
      <h1>Pustaka 78 kartu</h1>
      <p>Tekan satu kartu untuk melihat arti tegak, arti terbalik, dan simbolnya.</p>
      <div className="tools">
        <input id="cari-kartu" type="search" placeholder="Cari nama kartu" aria-label="Cari nama kartu" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="chips" role="group" aria-label="Kelompok kartu">
          {FILTERS.map((f) => <button key={f} type="button" aria-pressed={f === filter} onClick={() => setFilter(f)}>{f === "Major" ? "Major Arcana" : f}</button>)}
        </div>
      </div>
      <p className="sr" role="status">{shown.length} kartu ditampilkan</p>
      {shown.length === 0 && <p>Tidak ada kartu bernama “{query}”. Coba kata lain, misalnya “Moon” atau “Cups”.</p>}
      <div className="grid">
        {shown.map((c) => (
          <button key={c.card_id} type="button" onClick={() => setOpen(c)}>
            <img src={c.image_asset} alt={c.name} width={420} height={680} loading="lazy" />
          </button>
        ))}
      </div>
      <dialog ref={dialog} onClose={() => setOpen(null)} onClick={(e) => e.target === e.currentTarget && dialog.current?.close()} aria-labelledby="detail-nama">
        {open && (
          <div className="paper detail">
            <img src={open.image_asset} alt="" width={420} height={680} />
            <div>
              <h2 id="detail-nama" tabIndex={-1}>{open.name}</h2>
              <p className="kind">{open.arcana_type === "Major" ? "Major Arcana" : `Minor Arcana, ${open.suit}`}</p>
              <h3>Tegak</h3>
              <p className="kw">{open.keywords.upright.join(", ")}</p>
              <p>{open.upright_meaning}</p>
              <h3>Terbalik</h3>
              <p className="kw">{open.keywords.reversed.join(", ")}</p>
              <p>{open.reversed_meaning}</p>
              <h3>Simbol pada dek Rider–Waite–Smith</h3>
              <p>{open.symbolism}</p>
              <button type="button" className="btn" onClick={() => dialog.current?.close()}>Tutup</button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
