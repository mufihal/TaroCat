"use client";
import { useEffect, useRef } from "react";
import type { OnPoke } from "./Poke";

/** Jalur terbang di sekeliling tulisan pembuka, supaya kartunya tidak menutupi teks. */
type Lane = "atas" | "bawah" | "kiri" | "kanan";
const between = (a: number, b: number) => a + Math.random() * Math.max(0, b - a);

/** Lintasan melengkung dari satu tepi layar ke tepi seberangnya. */
function route(lane: Lane, card: HTMLElement, intro: HTMLElement): Keyframe[] {
  const W = innerWidth, H = innerHeight, w = card.offsetWidth, h = card.offsetHeight;
  const box = intro.getBoundingClientRect(), title = intro.querySelector("h1")!.offsetHeight;
  const level = lane === "atas" || lane === "bawah";
  const [low, high] = {
    atas: [h * 0.45, Math.max(h * 0.6, box.top + title * 0.2)],
    bawah: [box.bottom + h * 0.65, H - h * 0.4],
    kiri: [w * 0.5, box.left - w * 0.8],
    kanan: [box.right + w * 0.8, W - w * 0.5],
  }[lane];
  const from = between(low, high), to = between(low, high), flip = Math.random() < 0.5, out = h * 0.8;
  const sway = between(0.12, 0.26) * h, waves = between(1, 2), turn = between(-1, 1) * 150, tilt = between(-25, 25), size = between(0.82, 1.12), phase = Math.random() * 6;
  return Array.from({ length: 25 }, (_, i) => {
    const t = i / 24, k = flip ? 1 - t : t;
    const along = -out + k * ((level ? W : H) + out * 2), across = from + (to - from) * t + Math.sin(phase + t * waves * 6.28) * sway;
    const [x, y] = level ? [along, across] : [across, along];
    return { transform: `translate(${x - w / 2}px,${y - h / 2}px) perspective(700px) rotate(${tilt + turn * t}deg) rotateY(${Math.sin(phase + t * 11) * 42}deg) scale(${size})` };
  });
}

/** Kartu tertutup yang melayang di halaman pembuka: paling banyak tiga (dua di HP), tiap kartu di jalurnya sendiri. */
export default function Drift({ onPoke }: { onPoke: OnPoke }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const cards = [...box.current!.querySelectorAll<HTMLElement>("button")];
    const intro = box.current!.parentElement!.querySelector<HTMLElement>(".intro")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const taken = new Map<HTMLElement, Lane>(), timers = new Set<ReturnType<typeof setTimeout>>();
    let live = true;
    const later = (f: () => void, ms: number) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); };
    const launch = (card: HTMLElement) => {
      const phone = innerWidth <= 860, last = taken.get(card);
      taken.delete(card);
      if (phone && taken.size >= 2) return later(() => launch(card), 3000);
      const busy = [...taken.values()];
      const free = (phone ? ["atas", "bawah"] as Lane[] : ["atas", "bawah", "kiri", "kanan"] as Lane[]).filter((l) => !busy.includes(l));
      const fresh = free.filter((l) => l !== last), pool = fresh.length ? fresh : free;
      const lane = pool[Math.floor(Math.random() * pool.length)];
      taken.set(card, lane);
      const path = route(lane, card, intro);
      card.style.visibility = "visible";
      if (still) { card.style.transform = String(path[lane === "bawah" ? 5 : 9].transform); return; }
      const flight = card.animate(path, { duration: between(10000, 15000) * (phone ? 0.75 : 1), fill: "both" });
      flight.finished.then(() => {
        if (!live) return;
        card.style.visibility = "hidden";
        flight.cancel();
        later(() => launch(card), between(300, 2200));
      }, () => {});
    };
    cards.forEach((card, i) => later(() => launch(card), still ? 0 : 900 + i * 1700));
    return () => { live = false; timers.forEach(clearTimeout); for (const c of cards) for (const a of c.getAnimations()) a.cancel(); };
  }, []);

  const tap = (e: React.MouseEvent<HTMLButtonElement>) => {
    onPoke("kartu", e.clientX, e.clientY);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Kartunya kaget, berputar, lalu buru-buru kabur di lintasannya. Tombol mulai ikut melambai.
    e.currentTarget.firstElementChild!.animate([{ transform: "none" }, { transform: "scale(1.25) rotateY(180deg)", offset: 0.4 }, { transform: "rotateY(360deg)" }], { duration: 650, easing: "ease-out" });
    for (const a of e.currentTarget.getAnimations()) a.updatePlaybackRate(3.2);
    box.current!.parentElement!.querySelector(".start")?.animate([1, 1.1, 0.97, 1.07, 1].map((scale) => ({ scale: String(scale) })), { duration: 750, delay: 350 });
  };
  return (
    <div className="drift" ref={box}>
      {[0, 1, 2].map((i) => (
        <button key={i} type="button" tabIndex={-1} aria-label="Kartu tertutup" onClick={tap}><img src="kartu/punggung.webp" alt="" draggable={false} /></button>
      ))}
    </div>
  );
}
