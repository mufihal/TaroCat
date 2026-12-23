"use client";

export type OnPoke = (zone: string, x: number, y: number) => void;

/** Titik sentuh di badan Taro, mengikuti bentuk gambarnya (770 x 840). Yang ditulis belakangan ada di atas. */
export default function Poke({ onPoke, ball }: { onPoke: OnPoke; ball?: boolean }) {
  const hit = (e: React.MouseEvent) => {
    const zone = (e.target as SVGElement).dataset.zone;
    if (zone) onPoke(zone, e.clientX, e.clientY);
  };
  const key = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect();
    onPoke("wajah", r.left + r.width / 2, r.top + r.height * 0.55);
  };
  return (
    <svg className="poke" viewBox="0 0 770 840" role="button" tabIndex={0} aria-label="Sentuh Taro" onClick={hit} onMouseDown={(e) => e.preventDefault()} onKeyDown={key}>
      <ellipse data-zone="ekor" cx="640" cy="752" rx="58" ry="92" />
      <rect data-zone="tongkat" x="66" y="40" width="66" height="800" rx="20" />
      <path data-zone="jubah" d="M165 640L285 612H480Q590 655 585 770L600 840H180L190 770Z" />
      <path data-zone="topi" d="M156 312Q160 290 275 292L355 130Q400 40 490 36L575 68Q512 78 516 292Q625 290 627 340Q620 375 570 372L200 360Q158 345 156 312Z" />
      <ellipse data-zone="wajah" cx="385" cy="492" rx="205" ry="146" />
      <path data-zone="telinga" d="M206 272Q228 256 262 298L304 362L228 422Q200 350 206 272ZM562 268Q576 300 560 418L468 360Q520 290 562 268Z" />
      <path data-zone="kumis" d="M192 512H312V584H192ZM456 512H576V584H456Z" />
      <path data-zone="mata" d="M275 470a45 48 0 1 0 90 0a45 48 0 1 0-90 0ZM405 470a45 48 0 1 0 90 0a45 48 0 1 0-90 0Z" />
      <ellipse data-zone="hidung" cx="385" cy="520" rx="36" ry="28" />
      {ball && <circle data-zone="bola" cx="382" cy="777" r="64" />}
      <path data-zone="cakar" d="M56 620a46 46 0 1 0 92 0a46 46 0 1 0-92 0Z" />
      {ball && <ellipse data-zone="cakar" cx="470" cy="795" rx="60" ry="42" />}
    </svg>
  );
}
