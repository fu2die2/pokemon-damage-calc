/** 音声・テキストから専門用語を含むダメージ計算の指示を拾う。 */

export type VoiceIntent = {
  raw: string;
  attacker?: string;
  defender?: string;
  move?: string;
  spread?: string;
  item?: string;
  opponents: string[];
  action: "calc" | "preview" | "party" | "unknown";
};

const SPREAD_WORDS = [
  "HB特化",
  "HD特化",
  "ASぶっぱ",
  "CSぶっぱ",
  "最速AS",
  "最速CS",
  "準速",
  "無振り",
  "H32",
  "H252",
  "B32",
  "B252",
  "D32",
  "D252",
  "ぶっぱ",
  "HB",
  "HD",
  "AS",
  "CS",
  "HAB",
  "HBD",
];

const ITEM_WORDS = [
  ["襷", "きあいのタスキ"],
  ["たすき", "きあいのタスキ"],
  ["珠", "いのちのたま"],
  ["命の珠", "いのちのたま"],
  ["いのちのたま", "いのちのたま"],
  ["眼鏡", "こだわりメガネ"],
  ["メガネ", "こだわりメガネ"],
  ["鉢巻", "こだわりハチマキ"],
  ["ハチマキ", "こだわりハチマキ"],
  ["チョッキ", "とつげきチョッキ"],
  ["オボン", "オボンのみ"],
  ["食べ残し", "たべのこし"],
];

export function parseVoiceCommand(raw: string): VoiceIntent {
  const text = raw.replace(/\s+/g, "");
  const opponents: string[] = [];

  let action: VoiceIntent["action"] = "unknown";
  if (/選出|プレビュー|相手|スクリーンショット|スクショ/.test(text)) action = "preview";
  else if (/パーティ|自分|選出前/.test(text)) action = "party";
  else if (/ダメージ|計算|確定|乱数|火力/.test(text) || /に/.test(text)) action = "calc";

  const spread = SPREAD_WORDS.find((w) => text.includes(w));
  const itemHit = ITEM_WORDS.find(([alias]) => text.includes(alias));

  const vs = text.match(/(.+?)の(.+?)を?(.+?)に/);
  const vs2 = text.match(/(.+?)に(.+?)の(.+)/);
  const vs3 = text.match(/(.+?)で(.+?)を(.+)/);

  let attacker: string | undefined;
  let move: string | undefined;
  let defender: string | undefined;

  if (vs) {
    attacker = vs[1];
    move = vs[2];
    defender = vs[3];
  } else if (vs2) {
    defender = vs2[1];
    attacker = vs2[2];
    move = vs2[3];
  } else if (vs3) {
    attacker = vs3[1];
    move = vs3[2];
    defender = vs3[3];
  }

  const listed = text.split(/[、,と]/).filter((p) => p.length >= 2);
  if (listed.length >= 2 && action === "preview") {
    opponents.push(...listed);
  }

  return {
    raw,
    attacker,
    defender,
    move,
    spread,
    item: itemHit?.[1],
    opponents,
    action,
  };
}
