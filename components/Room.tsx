"use client";
import { useEffect, useState } from "react";
import { FACE } from "../lib/taro";
import type { Expression } from "../lib/types";
import Poke, { type OnPoke } from "./Poke";

export const FLYING = 10;
const A = (n: string) => `adegan/${n}.webp`;
const EYES = ["t_eyes", "e_side", "e_wide", "e_down", "e_happy", "e_sad", "t_blink"];
const MOUTHS = ["t_face", "t_faceopen", "m_o", "m_sad"];

/** Kepala Taro dengan lapisan mata dan mulut sesuai ekspresinya. */
export function Face({ expression, talking }: { expression: Expression; talking: boolean }) {
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t: ReturnType<typeof setTimeout>;
    const loop = () => { t = setTimeout(() => { setBlink(true); t = setTimeout(() => { setBlink(false); loop(); }, 130); }, 2200 + Math.random() * 3200); };
    loop();
    return () => clearTimeout(t);
  }, []);
  const face = FACE[expression];
  const eyes = blink && !["e_happy", "t_blink"].includes(face.eyes) ? "t_blink" : face.eyes;
  const mouth = talking ? "t_faceopen" : face.mouth;

  return (
    <>
      <img src={A("head")} alt="" />
      {EYES.map((n) => <img key={n} src={A(n)} alt="" style={{ opacity: n === eyes ? 1 : 0 }} />)}
      {MOUTHS.map((n) => <img key={n} src={A(n)} alt="" style={{ opacity: n === mouth ? 1 : 0 }} />)}
    </>
  );
}

function Hang({ x, y, w, d, o, src, glow }: { x: number; y: number; w: number; d: number; o: number; src: string; glow?: boolean }) {
  return (
    <div className="hang sw" style={{ left: x - w / 2, top: y, width: w, animationDuration: `${d}s`, animationDelay: `${o}s` }}>
      {glow && <i className="rope" />}
      <img src={A(src)} alt="" />
      {glow && <i className="glow" style={{ animationDelay: `${o}s` }} />}
    </div>
  );
}

const at = (left: number, top: number, width: number, height?: number) => ({ left, top, width, height });

export default function Room({ expression, talking, used, active, onPick, onPoke }: {
  expression: Expression;
  talking: boolean;
  used: readonly number[];
  active: boolean;
  onPick: (i: number) => void;
  /** Kosong berarti Taro sedang tidak bisa disentuh. */
  onPoke: OnPoke | null;
}) {
  return (
    <div id="view">
      <div id="stage">
        <div className="l" data-p=".35">
          <img src={A("room")} alt="" style={at(292, -18, 2266)} />
          <i className="glow green" style={{ ...at(830, 650, 290, 290), animationDuration: "3.8s" }} />
        </div>
        <div className="l" data-p=".5">
          <i className="beam" />
          <Hang x={700} y={70} w={112} d={6.5} o={-1} src="hang" glow />
          <Hang x={1935} y={110} w={120} d={7.4} o={-3} src="hang" glow />
          <Hang x={897} y={-20} w={104} d={5.6} o={-2} src="herb" />
          <Hang x={1886} y={-46} w={92} d={5} o={-4} src="herb" />
        </div>
        <div className="l" data-p=".75" id="fly" inert={!active}>
          {Array.from({ length: FLYING }, (_, i) => (
            <button key={i} type="button" className={used.includes(i) ? "fc used" : "fc"} aria-label={`Kartu terbang ${i + 1} dari ${FLYING}, tertutup`} onClick={() => onPick(i)}>
              <img src="kartu/punggung.webp" alt="" />
            </button>
          ))}
        </div>
        <div className="l through" data-p="1">
          <i className="sh" style={at(960, 1130, 940, 110)} />
          <div id="taro" role="img" aria-label="Taro, kucing oranye bermata hijau, memakai topi penyihir dan jubah hitam sambil memegang tongkat">
            <img id="tail" src={A("tail")} alt="" />
            <img id="body" src={A("body")} alt="" />
            <img src={A("cape")} alt="" />
            <div id="nod">
              <div id="head"><Face expression={expression} talking={talking} /></div>
            </div>
          </div>
          <img src={A("table")} alt="" style={at(935, 845, 980)} />
          <img src={A("cloth")} alt="" style={at(1057, 850, 735)} />
          <img src={A("lantern")} alt="" style={at(952, 742, 118)} />
          <i className="glow" style={at(831, 664, 360, 360)} />
          <img src={A("books")} alt="" style={at(1690, 830, 180)} />
          <img src={A("potion")} alt="" style={at(1650, 905, 74)} />
          <img src={A("candle")} alt="" style={at(1760, 722, 84)} />
          <i className="fl" style={at(1789, 672, 26)} />
          <i className="glow" style={{ ...at(1662, 572, 280, 280), animationDelay: "-1.2s" }} />
          {[[1262, 982, -14], [1370, 989, 2], [1476, 984, 15]].map(([x, y, r]) => (
            <img key={x} className="deck" src="kartu/punggung.webp" alt="" style={{ left: x, top: y, transform: `perspective(700px) rotateX(52deg) rotate(${r}deg)` }} />
          ))}
          <img src={A("ball")} alt="" style={at(1358, 836, 128)} />
          <i className="glow blue" style={{ ...at(1312, 808, 220, 220), animationDuration: "4.4s" }} />
          <img id="arms" src={A("arms")} alt="" style={at(1040, 123, 770, 840)} />
          {onPoke && <Poke ball onPoke={onPoke} />}
        </div>
        <i id="floor" />
      </div>
      <div id="grade" />
      <canvas id="dust" aria-hidden="true" />
      {expression === "sleepy" && <span id="zzz" aria-hidden="true">Zzz</span>}
    </div>
  );
}
