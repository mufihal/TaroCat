export type Orientation = "upright" | "reversed";

export type Answer = "yes" | "no" | "maybe";

export interface Card {
  card_id: string;
  name: string;
  arcana_type: string;
  suit: string | null;
  card_number: number;
  keywords: Record<Orientation, string[]>;
  upright_meaning: string;
  reversed_meaning: string;
  yes_no: Record<Orientation, Answer>;
  love: Record<Orientation, string>;
  symbolism: string;
  joke: string;
  image_asset: string;
}

export interface Position {
  id: string;
  label: string;
  lead: string;
  question: string;
}

export interface Spread {
  spread_id: string;
  spread_name: string;
  result_title: string;
  description: string;
  category: string;
  card_count: number;
  positions: Position[];
  reveal_order: number[];
}

/** Kartu yang sudah diambil dari dek beserta arahnya. */
export interface Drawn {
  card: Card;
  orientation: Orientation;
}

export type Expression =
  | "happy" | "curious" | "explaining" | "thinking" | "surprised"
  | "mystical" | "laughing" | "sad" | "celebrating" | "sleepy";
