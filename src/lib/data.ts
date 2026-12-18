// Sample data. Every figure here is invented for layout and must stay labelled
// "Sample" in the UI. The UI reads only through `api` below, so a real backend
// (Pump.fun launches, Happy Wan scene jobs, on-chain prices) can replace it later
// without touching the screens.

export type Episode = {
  no: number;
  title: string;
  line: string;
  status: "aired" | "locked";
  length?: string;
  crossover?: string;
  unlock?: string;
};

export type Character = {
  id: string;
  name: string;
  kanji: string;
  tint: string;
  ticker: string;
  world: string;
  worldJp: string;
  bio: string;
  line: string;
  mcap: number;
  pct: number;
  change: number;
  holders: number;
  isNew?: boolean;
  episodes: Episode[];
};

export type Post = { id: string; charId: string; when: string; text: string; ep: number; length: string };

export type Crossover = {
  id: string;
  a: string;
  b: string;
  title: string;
  line: string;
  status: "aired" | "locked";
  length?: string;
  progress?: [number, number];
};

export const MAIN_TOKEN = { name: "Yumori", kanji: "夢森", ticker: "YUMORI" };

const INFO = "#6fb6e6";
const WARN = "#f2b84b";
const FG = "#efeeea";
const LOSS = "#f0625a";
const LIME = "#c2f433";

const locked = (no: number, unlock: string): Episode => ({ no, title: "Locked", line: unlock, status: "locked", unlock });

const characters: Character[] = [
  {
    id: "arashi", name: "Arashi", kanji: "嵐", tint: INFO, ticker: "ARASHI", world: "Cloud Sea", worldJp: "雲海",
    bio: "Captain of nothing, for now. The storm took my ship and I'm taking it back. Don't follow me unless you can fly.",
    line: "Sky-pirate captain chasing the storm that took her ship.",
    mcap: 412_000, pct: 78, change: 18.2, holders: 1204,
    episodes: [
      { no: 6, title: "The storm that knows her name", line: "She flies straight into it. Something inside answers.", status: "aired", length: "0:15" },
      { no: 5, title: "Borrowed wings", line: "A stolen glider, a bad plan, a worse landing.", status: "aired", length: "0:12" },
      { no: 4, title: "Lantern smoke", line: "Arashi falls into Kitsune's city.", status: "aired", length: "0:18", crossover: "嵐 × 狐" },
      locked(7, "Unlocks at 500K market cap."),
      locked(8, "Unlocks when the curve bonds."),
    ],
  },
  {
    id: "kitsune", name: "Kitsune", kanji: "狐", tint: WARN, ticker: "KITSUNE", world: "Lantern City", worldJp: "灯籠京",
    bio: "I deliver. Anything, anywhere, before dawn. I don't open the box and neither should you.",
    line: "Fox-masked courier. Delivers anything, asks nothing.",
    mcap: 238_000, pct: 54, change: 6.4, holders: 771,
    episodes: [
      { no: 3, title: "Last delivery before dawn", line: "One box, three rooftops, no questions.", status: "aired", length: "0:12" },
      { no: 2, title: "Lantern smoke", line: "A ship falls out of the sky onto the route.", status: "aired", length: "0:18", crossover: "嵐 × 狐" },
      locked(4, "Unlocks at 300K market cap."),
    ],
  },
  {
    id: "tetsu", name: "Tetsu", kanji: "鉄", tint: FG, ticker: "TETSU", world: "Old Foundry", worldJp: "旧炉",
    bio: "Built for a war nobody remembers. These days I guard one sprout. Please mind the seedling.",
    line: "A war machine that would rather raise one small sprout.",
    mcap: 164_000, pct: 41, change: 4.9, holders: 512,
    episodes: [
      { no: 2, title: "First frost", line: "The foundry roof gives way in the cold. Tetsu shields the sprout.", status: "aired", length: "0:14" },
      locked(3, "Unlocks at 250K market cap."),
    ],
  },
  {
    id: "oni", name: "Oni", kanji: "鬼", tint: LOSS, ticker: "ONI", world: "Neo-Edo", worldJp: "新江戸",
    bio: "I owe money to every shrine in this town and I intend to pay it back one fight at a time.",
    line: "Back-alley brawler with a debt to every shrine in town.",
    mcap: 121_000, pct: 33, change: 3.3, holders: 398,
    episodes: [
      { no: 2, title: "Collection day", line: "The priest comes to collect. So does everyone else.", status: "aired", length: "0:13" },
      locked(3, "Unlocks at 250K market cap."),
    ],
  },
  {
    id: "tsuki", name: "Tsuki", kanji: "月", tint: FG, ticker: "TSUKI", world: "Tidewitch Coast", worldJp: "月浜",
    bio: "Apprentice, technically. I only borrowed the moon. It's fine. It's mostly back.",
    line: "Apprentice witch who keeps borrowing the moon.",
    mcap: 58_000, pct: 19, change: 2.8, holders: 203, isNew: true,
    episodes: [
      { no: 1, title: "Low tide", line: "The moon goes missing for one night.", status: "aired", length: "0:16" },
      locked(2, "Unlocks at 100K market cap."),
    ],
  },
  {
    id: "kujira", name: "Kujira", kanji: "鯨", tint: LIME, ticker: "KUJIRA", world: "Deep Tide", worldJp: "深潮",
    bio: "Nobody else can see her. That's fine. She's mine to ride.",
    line: "The boy who rides the whale nobody else can see.",
    mcap: 21_000, pct: 8, change: 2.1, holders: 88, isNew: true,
    episodes: [
      { no: 1, title: "The whale under the harbour", line: "Something huge is breathing below the pier.", status: "aired", length: "0:20" },
      locked(2, "Unlocks at 50K market cap."),
    ],
  },
];

const posts: Post[] = [
  { id: "p1", charId: "arashi", when: "2m", text: "found the storm. it found me first. episode 6 is up", ep: 6, length: "0:10" },
  { id: "p2", charId: "kitsune", when: "41m", text: "last delivery before dawn. don't ask what's in the box", ep: 3, length: "0:10" },
  { id: "p3", charId: "kujira", when: "3h", text: "nobody else can see her. that's fine. she's mine to ride", ep: 1, length: "0:10" },
  { id: "p4", charId: "tetsu", when: "5h", text: "first frost tonight. the sprout and I are not worried. (the sprout is worried)", ep: 2, length: "0:10" },
];

const crossovers: Crossover[] = [
  { id: "x1", a: "arashi", b: "kitsune", title: "Arashi lands in Lantern City", line: "Her ship comes down through the lantern smoke. Kitsune is the only courier who knows the way back up.", status: "aired", length: "0:18" },
  { id: "x2", a: "tetsu", b: "oni", title: "Tetsu × Oni", line: "A machine that will not fight meets a brawler who cannot stop. Unlocks at 250K each.", status: "locked", progress: [66, 48] },
  { id: "x3", a: "arashi", b: "kujira", title: "Arashi × Kujira", line: "The sky captain and the whale rider. Unlocks when $KUJIRA reaches its second milestone.", status: "locked", progress: [100, 8] },
  { id: "x4", a: "tsuki", b: "kitsune", title: "Tsuki × Kitsune", line: "Someone ordered the moon delivered. Unlocks at 100K each.", status: "locked", progress: [58, 100] },
];

export const api = {
  characters: () => characters,
  character: (id: string) => characters.find((c) => c.id === id),
  posts: () => posts,
  crossovers: () => crossovers,
  crossoversFor: (id: string) => crossovers.filter((x) => x.a === id || x.b === id),
};

/** Example art and cut scenes generated with Higgsfield (stills) and Happy Wan (video). */
export const media = (id: string) => ({ poster: `/cast/${id}.jpg`, avatar: `/cast/${id}-avatar.jpg`, manga: `/cast/${id}-manga.jpg`, video: `/cast/${id}.mp4` });

export const fmtCap = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M` : `${Math.round(n / 1000)}K`);
export const jpEp = (no: number) => `第${no}話`;
