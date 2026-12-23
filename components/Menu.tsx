"use client";
import { type Ref, useState } from "react";
import type { Spread } from "../lib/types";
import Speech from "./Speech";

/** Pilihan permainan dalam bentuk kartu tarot yang tersusun mengelilingi Taro. */
export default function Menu({ ref, spreads, line, reply, chosen, onTalk, onChoose }: {
  ref: Ref<HTMLElement>;
  spreads: Spread[];
  line: string;
  /** Ucapan Taro saat disentuh, didahulukan dari sapaan dan penjelasan permainan. */
  reply?: string;
  chosen: string | null;
  onTalk: (open: boolean) => void;
  onChoose: (s: Spread, card: HTMLElement) => void;
}) {
  const [hint, setHint] = useState<Spread | null>(null);
  const middle = (spreads.length - 1) / 2;
  return (
    <main ref={ref} className="menu">
      <h1 className="sr">Pilih permainan</h1>
      <div className="bubble"><Speech parts={[reply ?? hint?.description ?? line]} onTalk={onTalk} /></div>
      <ul className="games">
        {spreads.map((s, i) => (
          <li key={s.spread_id} style={{ "--i": i - middle, "--up": (i - middle) ** 2 } as React.CSSProperties}>
            <button
              type="button"
              className={s.spread_id === chosen ? "game chosen" : "game"}
              aria-description={s.description}
              onPointerEnter={(e) => e.pointerType === "mouse" && setHint(s)}
              onPointerLeave={() => setHint(null)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && setHint(s)}
              onBlur={() => setHint(null)}
              onClick={(e) => onChoose(s, e.currentTarget)}
            >
              <span className="bob" style={{ animationDelay: `${i * -0.9}s` }}>
                <span className="flipper">
                  <img className="back" src="kartu/punggung.webp" alt="" />
                  <span className="front"><img src={`kartu/menu-${s.spread_id}.webp`} alt="" /><b>{s.spread_name}</b></span>
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
