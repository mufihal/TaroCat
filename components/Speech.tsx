"use client";
import { useEffect, useRef } from "react";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Taro membacakan teks huruf demi huruf. Seluruh teks sudah ada di halaman sejak awal,
 * jadi tata letak tidak bergeser dan pembaca layar langsung mendapat isi lengkapnya.
 */
export default function Speech({ parts, delay = 150, onTalk, onPart, onDone }: {
  parts: string[];
  /** Jeda sebelum Taro mulai bicara, dalam milidetik. */
  delay?: number;
  onTalk: (open: boolean) => void;
  onPart?: (i: number) => void;
  onDone?: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const skip = useRef(false);
  const calls = useRef({ onTalk, onPart, onDone });
  useEffect(() => { calls.current = { onTalk, onPart, onDone }; });
  const text = parts.join("\n");

  useEffect(() => {
    let live = true;
    skip.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const run = async () => {
      await wait(skip.current ? 0 : delay);
      let n = 0;
      const ps = [...(box.current?.children ?? [])];
      for (const [i, p] of ps.entries()) {
        if (!live) return;
        calls.current.onPart?.(i);
        for (const c of p.querySelectorAll("i")) {
          if (!live) return;
          c.className = "y";
          if (skip.current) continue;
          const x = c.textContent ?? "";
          if (n++ % 4 === 0 || /[.,:?!]/.test(x)) calls.current.onTalk(n % 8 < 4 && !/[.,:?!]/.test(x));
          await wait(/[.:?!]/.test(x) ? 240 : x === "," ? 130 : 26);
        }
        calls.current.onTalk(false);
        if (!skip.current && i < ps.length - 1) await wait(450);
      }
      if (live) calls.current.onDone?.();
    };
    run();
    return () => { live = false; calls.current.onTalk(false); };
  }, [text, delay]);

  return (
    <div className="speech" onClick={() => (skip.current = true)}>
      <div className="sr" aria-live="polite">{parts.join(" ")}</div>
      <div ref={box} aria-hidden="true" key={text}>
        {parts.map((p, i) => (
          <p key={i}>{p.split(" ").map((w, j) => <span key={j}><b>{[...w].map((c, k) => <i key={k}>{c}</i>)}</b> </span>)}</p>
        ))}
      </div>
    </div>
  );
}
