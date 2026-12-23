"use client";
import { taroFor } from "../lib/taro";
import type { Expression } from "../lib/types";
import Credit from "./Credit";
import Drift from "./Drift";
import Poke, { type OnPoke } from "./Poke";
import { Face } from "./Room";
import Speech from "./Speech";

/** white: halaman pembuka putih, out: Taro pergi lalu layarnya mengecil jadi kartu (gerakannya di Stage). */
export type Phase = "white" | "out";

export default function Opening({ phase, again, expression, talking, reply, onTalk, onPoke, onStart }: {
  phase: Phase;
  /** Dibuka lagi dari menu, jadi halamannya masuk dengan halus. */
  again: boolean;
  expression: Expression;
  talking: boolean;
  /** Ucapan Taro saat disentuh, menggantikan ajakannya sebentar. */
  reply?: string;
  onTalk: (open: boolean) => void;
  onPoke: OnPoke;
  onStart: () => void;
}) {
  return (
    <main className={again ? "opening again" : "opening"} inert={phase === "out"}>
      <i id="curtain" />
      <Drift onPoke={onPoke} />
      <div className="intro">
        <h1 id="title">TaroCat</h1>
        <p>Permainan kartu tarot bersama Taro, kucing oranye yang suka membacakan kartu sambil bercanda.</p>
        <p>Pilih kartunya, dengarkan maknanya. Tanpa daftar akun, hanya untuk hiburan dan refleksi.</p>
        <button type="button" className="btn start" onClick={onStart}>Mulai bermain</button>
      </div>
      <div className="peek">
        <div className="layers">
          <img src="adegan/body.webp" alt="" />
          <img src="adegan/cape.webp" alt="" />
          <div className="tilt"><Face expression={expression} talking={talking} /></div>
          <Poke onPoke={onPoke} />
        </div>
      </div>
      <div className="bubble"><Speech parts={[reply ?? taroFor("opening").dialogue_text]} delay={reply ? 60 : 1900} onTalk={onTalk} /></div>
      <Credit />
      <div id="curtain-card" aria-hidden="true">
        <div className="flipper">
          <img className="back" src="kartu/punggung.webp" alt="" />
          <span className="front"><b>TaroCat</b></span>
        </div>
      </div>
    </main>
  );
}
