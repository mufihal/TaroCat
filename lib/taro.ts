import table from "../data/taro.json" with { type: "json" };
import reactions from "../data/reaksi.json" with { type: "json" };
import type { Expression } from "./types.ts";

export interface TaroLine {
  event_id: string;
  expression_state: Expression;
  dialogue_text: string;
}

const lines = table as TaroLine[];

/** Peristiwa aplikasi menentukan ekspresi dan dialog Taro. */
export function taroFor(event: string): TaroLine {
  const line = lines.find((l) => l.event_id === event);
  if (!line) throw new Error(`Peristiwa Taro tidak dikenal: ${event}`);
  return line;
}

/** Lapisan mata dan mulut untuk tiap ekspresi. */
export const FACE: Record<Expression, { eyes: string; mouth: string }> = {
  happy: { eyes: "t_eyes", mouth: "t_face" },
  curious: { eyes: "e_side", mouth: "t_face" },
  explaining: { eyes: "t_eyes", mouth: "t_face" },
  thinking: { eyes: "e_side", mouth: "t_face" },
  surprised: { eyes: "e_wide", mouth: "m_o" },
  mystical: { eyes: "e_down", mouth: "t_face" },
  laughing: { eyes: "e_happy", mouth: "t_faceopen" },
  sad: { eyes: "e_sad", mouth: "m_sad" },
  celebrating: { eyes: "e_happy", mouth: "t_faceopen" },
  sleepy: { eyes: "t_blink", mouth: "t_face" },
};

export type Motion = "jolt" | "shake" | "squish" | "wiggle" | "tilt" | "purr";
export interface Reaction { zone: string; expression: Expression; motion: Motion; lines: string[] }
export const REACTIONS = reactions as Reaction[];

/** Reaksi Taro saat disentuh: tergantung titiknya, dan kalimatnya bergantian. */
export function reactTo(zone: string, turn: number) {
  const r = REACTIONS.find((x) => x.zone === zone) ?? REACTIONS[0];
  return { expression: r.expression, motion: r.motion, line: r.lines[turn % r.lines.length] };
}
