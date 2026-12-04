/** ダメージ計算以外で、チャンピオンズの対戦に持たせられる持ち物。 */

export type HeldItem = {
  slug: string;
  nameJa: string;
  aliases: string[];
  effect: string;
};

export const HELD_ITEMS: HeldItem[] = [
  { slug: "focus-sash", nameJa: "きあいのタスキ", aliases: ["襷", "たすき"], effect: "持たせると、HPが最大の時、ひんしになるダメージを受けても必ず1残る。1度使うとなくなる。" },
  { slug: "focus-band", nameJa: "きあいのハチマキ", aliases: [], effect: "持たせると、ひんしになるダメージを受けたとき、たまにHPが1残る。" },
  { slug: "choice-scarf", nameJa: "こだわりスカーフ", aliases: ["スカーフ"], effect: "持たせると、同じ技しか出せなくなるが、素早さが1.5倍になる。" },
  { slug: "weakness-policy", nameJa: "じゃくてんほけん", aliases: ["弱保"], effect: "持たせると、効果抜群の技を受けた時に攻撃と特攻が2段階上がる。1度使うとなくなる。" },
  { slug: "rocky-helmet", nameJa: "ゴツゴツメット", aliases: ["ゴツメ"], effect: "持たせると、接触技を受けた相手に、相手の最大HPの1/6のダメージを与える。" },
  { slug: "sitrus", nameJa: "オボンのみ", aliases: ["オボン"], effect: "持たせると、HPが半分以下になった時に最大HPの1/4回復する。" },
  { slug: "leftovers", nameJa: "たべのこし", aliases: ["食べ残し"], effect: "持たせると、毎ターンHPが最大HPの1/16ずつ回復する。" },
  { slug: "oran", nameJa: "オレンのみ", aliases: ["オレン"], effect: "持たせると、HPが半分以下になった時にHPが10回復する。" },
  { slug: "lum", nameJa: "ラムのみ", aliases: ["ラム"], effect: "持たせると、状態異常やこんらんが治る。" },
  { slug: "cheri", nameJa: "クラボのみ", aliases: ["クラボ"], effect: "持たせると、まひが治る。" },
  { slug: "chesto", nameJa: "カゴのみ", aliases: ["カゴ"], effect: "持たせると、ねむりが治る。" },
  { slug: "pecha", nameJa: "モモンのみ", aliases: ["モモン"], effect: "持たせると、どくが治る。" },
  { slug: "rawst", nameJa: "チーゴのみ", aliases: ["チーゴ"], effect: "持たせると、やけどが治る。" },
  { slug: "aspear", nameJa: "ナナのみ", aliases: ["ナナ"], effect: "持たせると、こおりが治る。" },
  { slug: "persim", nameJa: "キーのみ", aliases: ["キー"], effect: "持たせると、こんらんが治る。" },
  { slug: "leppa", nameJa: "ヒメリのみ", aliases: ["ヒメリ"], effect: "持たせると、PPが0になった技のPPが10回復する。" },
  { slug: "mental-herb", nameJa: "メンタルハーブ", aliases: [], effect: "持たせると、メロメロ、アンコール、いちゃもん、かなしばり、ちょうはつ、かいふくふうじが解けてなくなる。" },
  { slug: "white-herb", nameJa: "しろいハーブ", aliases: [], effect: "持たせると、下がった能力ランクが元に戻る。1度使うとなくなる。" },
  { slug: "mirror-herb", nameJa: "ものまねハーブ", aliases: [], effect: "持たせると、相手が能力ランクを上げたとき、自分も同じだけ上がる。1度使うとなくなる。" },
  { slug: "clear-amulet", nameJa: "クリアチャーム", aliases: [], effect: "持たせると、自分の能力ランクが下がらなくなる。" },
  { slug: "mega-stone", nameJa: "メガストーン", aliases: ["メガ"], effect: "対応するポケモンをメガシンカさせる。" },
  { slug: "eject-button", nameJa: "だっしゅつボタン", aliases: [], effect: "持たせると、ダメージを受けると交代する。1度使うとなくなる。" },
  { slug: "red-card", nameJa: "レッドカード", aliases: [], effect: "持たせると、ダメージを受けたとき相手を交代させる。1度使うとなくなる。" },
  { slug: "shed-shell", nameJa: "きれいなぬけがら", aliases: [], effect: "持たせると、相手の特性にかかわらず交代できる。" },
  { slug: "flame-orb", nameJa: "かえんだま", aliases: [], effect: "持たせると、ターン終了時にやけどになる。" },
  { slug: "toxic-orb", nameJa: "どくどくだま", aliases: [], effect: "持たせると、ターン終了時にもうどくになる。" },
  { slug: "adrenaline-orb", nameJa: "ビビリだま", aliases: [], effect: "持たせると、ひるんだときに素早さが1段階上がる。" },
  { slug: "bright-powder", nameJa: "ひかりのこな", aliases: [], effect: "持たせると、相手の技の命中率が0.9倍になる。" },
  { slug: "wide-lens", nameJa: "こうかくレンズ", aliases: [], effect: "持たせると、技の命中率が1.1倍になる。" },
  { slug: "zoom-lens", nameJa: "フォーカスレンズ", aliases: [], effect: "持たせると、後攻のとき技の命中率が1.2倍になる。" },
  { slug: "scope-lens", nameJa: "ピントレンズ", aliases: [], effect: "持たせると、急所に当たりやすくなる。" },
  { slug: "quick-claw", nameJa: "せんせいのツメ", aliases: [], effect: "持たせると、たまに先制して技を出せる。" },
  { slug: "kings-rock", nameJa: "おうじゃのしるし", aliases: [], effect: "持たせると、技がたまに相手をひるませる。" },
  { slug: "metronome", nameJa: "メトロノーム", aliases: [], effect: "持たせると、同じ技を連続で出すほど威力が上がる。最大2倍。" },
  { slug: "shell-bell", nameJa: "かいがらのすず", aliases: [], effect: "持たせると、技で与えたダメージの1/8だけHPが回復する。" },
  { slug: "big-root", nameJa: "おおきなねっこ", aliases: [], effect: "持たせると、HPを吸収する技の回復量が増える。" },
  { slug: "binding-band", nameJa: "しめつけバンド", aliases: [], effect: "持たせると、締めつける技のダメージが増える。" },
  { slug: "light-clay", nameJa: "ひかりのねんど", aliases: [], effect: "持たせると、リフレクター、ひかりのかべ、オーロラベールの持続が8ターンになる。" },
  { slug: "terrain-extender", nameJa: "グランドコート", aliases: [], effect: "持たせると、フィールドの持続が8ターンになる。" },
  { slug: "heat-rock", nameJa: "あついいわ", aliases: [], effect: "持たせると、にほんばれの持続が8ターンになる。" },
  { slug: "damp-rock", nameJa: "しめったいわ", aliases: [], effect: "持たせると、あめの持続が8ターンになる。" },
  { slug: "smooth-rock", nameJa: "さらさらいわ", aliases: [], effect: "持たせると、すなあらしの持続が8ターンになる。" },
  { slug: "icy-rock", nameJa: "つめたいいわ", aliases: [], effect: "持たせると、ゆきの持続が8ターンになる。" },
  { slug: "electric-seed", nameJa: "エレキシード", aliases: [], effect: "持たせると、エレキフィールドのときに防御が1段階上がる。1度使うとなくなる。" },
  { slug: "grassy-seed", nameJa: "グラスシード", aliases: [], effect: "持たせると、グラスフィールドのときに防御が1段階上がる。1度使うとなくなる。" },
  { slug: "misty-seed", nameJa: "ミストシード", aliases: [], effect: "持たせると、ミストフィールドのときに特防が1段階上がる。1度使うとなくなる。" },
  { slug: "psychic-seed", nameJa: "サイコシード", aliases: [], effect: "持たせると、サイコフィールドのときに特防が1段階上がる。1度使うとなくなる。" },
  { slug: "leek", nameJa: "ながねぎ", aliases: [], effect: "カモネギやネギガナイトに持たせると、急所に当たりやすくなる。" },
];
