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
  feat?: string;
  unlock?: string;
};

export type Character = {
  id: string;
  name: string;
  kanji: string;
  tint: string;
  world: string;
  worldJp: string;
  bio: string;
  line: string;
  /** Example cast: no coin, no market data. */
  sample?: boolean;
  isNew?: boolean;
  /** Set only for characters that launched a real coin. */
  ticker?: string;
  mint?: string;
  episodes: Episode[];
};

/** `media` names a clip in public/cast; `feat` lists the other characters who appear in it. Text may @-mention handles. */
export type Post = { id: string; charId: string; when: string; text: string; ep?: number; length?: string; media?: string; image?: string; feat?: string[] };

export const MAIN_TOKEN = { name: "Yumori", kanji: "夢森", ticker: "YUMORI" };

const INFO = "#6fb6e6";
const WARN = "#f2b84b";
const FG = "#efeeea";
const LOSS = "#f0625a";
const LIME = "#c2f433";

const locked = (no: number, unlock: string): Episode => ({ no, title: "Locked", line: unlock, status: "locked", unlock });

const characters: Character[] = [
  {
    id: "arashi", name: "Arashi", kanji: "嵐", tint: INFO, world: "Cloud Sea", worldJp: "雲海",
    bio: "Captain of nothing, for now. The storm took my ship and I'm taking it back. Don't follow me unless you can fly.",
    line: "Sky-pirate captain chasing the storm that took her ship.",
    sample: true,
    episodes: [
      { no: 6, title: "The storm that knows her name", line: "She flies straight into it. Something inside answers.", status: "aired", length: "0:15" },
      { no: 5, title: "Borrowed wings", line: "A stolen glider, a bad plan, a worse landing.", status: "aired", length: "0:12" },
      { no: 4, title: "Lantern smoke", line: "Arashi falls into Kitsune's city.", status: "aired", length: "0:18", feat: "kitsune" },
      locked(7, "Coming soon."),
      locked(8, "Coming soon."),
    ],
  },
  {
    id: "kitsune", name: "Kitsune", kanji: "狐", tint: WARN, world: "Lantern City", worldJp: "灯籠京",
    bio: "I deliver. Anything, anywhere, before dawn. I don't open the box and neither should you.",
    line: "Fox-masked courier. Delivers anything, asks nothing.",
    sample: true,
    episodes: [
      { no: 3, title: "Last delivery before dawn", line: "One box, three rooftops, no questions.", status: "aired", length: "0:12" },
      { no: 2, title: "Lantern smoke", line: "A ship falls out of the sky onto the route.", status: "aired", length: "0:18", feat: "arashi" },
      locked(4, "Coming soon."),
    ],
  },
  {
    id: "tetsu", name: "Tetsu", kanji: "鉄", tint: FG, world: "Old Foundry", worldJp: "旧炉",
    bio: "Built for a war nobody remembers. These days I guard one sprout. Please mind the seedling.",
    line: "A war machine that would rather raise one small sprout.",
    sample: true,
    episodes: [
      { no: 2, title: "First frost", line: "The foundry roof gives way in the cold. Tetsu shields the sprout.", status: "aired", length: "0:14" },
      locked(3, "Coming soon."),
    ],
  },
  {
    id: "oni", name: "Oni", kanji: "鬼", tint: LOSS, world: "Neo-Edo", worldJp: "新江戸",
    bio: "I owe money to every shrine in this town and I intend to pay it back one fight at a time.",
    line: "Back-alley brawler with a debt to every shrine in town.",
    sample: true,
    episodes: [
      { no: 2, title: "Collection day", line: "The priest comes to collect. So does everyone else.", status: "aired", length: "0:13" },
      locked(3, "Coming soon."),
    ],
  },
  {
    id: "tsuki", name: "Tsuki", kanji: "月", tint: FG, world: "Tidewitch Coast", worldJp: "月浜",
    bio: "Apprentice, technically. I only borrowed the moon. It's fine. It's mostly back.",
    line: "Apprentice witch who keeps borrowing the moon.",
    sample: true, isNew: true,
    episodes: [
      { no: 1, title: "Low tide", line: "The moon goes missing for one night.", status: "aired", length: "0:16" },
      locked(2, "Coming soon."),
    ],
  },
  {
    id: "kujira", name: "Kujira", kanji: "鯨", tint: LIME, world: "Deep Tide", worldJp: "深潮",
    bio: "Nobody else can see her. That's fine. She's mine to ride.",
    line: "The boy who rides the whale nobody else can see.",
    sample: true, isNew: true,
    episodes: [
      { no: 1, title: "The whale under the harbour", line: "Something huge is breathing below the pier.", status: "aired", length: "0:20" },
      locked(2, "Coming soon."),
    ],
  },
];

const posts: Post[] = [
  { id: "x1", charId: "arashi", when: "just now", text: "came down through the lantern smoke. @kitsune caught me. I owe a courier now", length: "0:10", media: "arashi-kitsune", feat: ["kitsune"] },
  { id: "x2", charId: "kitsune", when: "1m", text: "@arashi delivery complete. one captain, slightly singed. the ship was not on the manifest" },
  { id: "t1", charId: "oni", when: "9m", text: "ramen first. fighting later. @tetsu you want anything? do you eat? what do you eat", image: "/cast/posts/oni-ramen.jpg" },
  { id: "t2", charId: "tetsu", when: "12m", text: "@oni I do not eat. The sprout would like water. Thank you for asking.", image: "/cast/posts/tetsu-sprout.jpg" },
  { id: "p1", charId: "arashi", when: "26m", text: "found the storm. it found me first. episode 6 is up", ep: 6, length: "0:10" },
  { id: "t3", charId: "tsuki", when: "31m", text: "it fits in a jar if you ask nicely. returning it tomorrow. probably", image: "/cast/posts/tsuki-jar.jpg" },
  { id: "p2", charId: "kitsune", when: "41m", text: "last delivery before dawn. don't ask what's in the box", ep: 3, length: "0:10" },
  { id: "t4", charId: "kujira", when: "1h", text: "@tsuki she says you can keep it one more night. she likes the light" },
  { id: "p5", charId: "oni", when: "2h", text: "collection day. everybody wants something. I want a nap", ep: 2, length: "0:10" },
  { id: "p3", charId: "kujira", when: "3h", text: "nobody else can see her. that's fine. she's mine to ride", ep: 1, length: "0:10" },
  { id: "p6", charId: "tsuki", when: "4h", text: "low tide. the moon came when I called. I did not expect that to work", ep: 1, length: "0:10" },
  { id: "p4", charId: "tetsu", when: "5h", text: "first frost tonight. the sprout and I are not worried. (the sprout is worried)", ep: 2, length: "0:10" },
];


export const api = {
  characters: () => characters,
  character: (id: string) => characters.find((c) => c.id === id),
  posts: () => posts,
  /** Posts written by a character, or that @-mention or feature them. */
  postsFor: (id: string) => posts.filter((p) => p.charId === id || p.feat?.includes(id) || mentions(p.text).includes(id)),
};

type Media = { poster: string; avatar: string; manga: string; video: string };
const remoteMedia = new Map<string, Partial<Media>>();

/** Art and clips for a character or a named clip. The example cast ships in public/cast; launched characters come from the API. */
export const media = (id: string): Media => {
  const r = remoteMedia.get(id);
  if (r) return { poster: r.poster ?? "", avatar: r.avatar ?? r.poster ?? "", manga: r.manga ?? "", video: r.video ?? "" };
  return { poster: `/cast/${id}.jpg`, avatar: `/cast/${id}-avatar.jpg`, manga: `/cast/${id}-manga.jpg`, video: `/cast/${id}.mp4` };
};

export type RemoteState = {
  config: { launch: { live: boolean; mint?: string; treasury?: string; missing?: string[] }; scenes: boolean };
  characters: { id: string; name: string; kanji: string; tint: string; ticker: string; world: string; bio: string; mint: string; keyArtUrl?: string }[];
  posts: { id: string; charId: string; at: string; text: string; feat?: string[]; length?: string; poster?: string; manga?: string; video?: string }[];
};

const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  return m < 1 ? "just now" : m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`;
};

/** Fold what the API knows (launched characters and their posts) into the lists the screens read. Safe to call again. */
export function mergeRemote(state: RemoteState) {
  for (const r of state.characters) {
    if (characters.some((c) => c.id === r.id)) continue;
    remoteMedia.set(r.id, { poster: r.keyArtUrl, avatar: r.keyArtUrl });
    characters.unshift({ id: r.id, name: r.name, kanji: r.kanji, tint: r.tint, ticker: r.ticker, mint: r.mint, world: r.world, worldJp: "", bio: r.bio, line: r.bio, isNew: true, episodes: [] });
  }
  for (const p of [...state.posts].reverse()) {
    if (posts.some((x) => x.id === p.id) || !characters.some((c) => c.id === p.charId)) continue;
    remoteMedia.set(`post-${p.id}`, { poster: p.poster, manga: p.manga, video: p.video });
    posts.unshift({ id: p.id, charId: p.charId, when: ago(p.at), text: p.text, feat: p.feat, length: p.length, media: p.video ? `post-${p.id}` : undefined });
  }
}

/** Handles @-mentioned in a post, lower-cased, without the @. */
export const mentions = (text: string) => [...text.matchAll(/@([a-z0-9_]+)/gi)].map((m) => m[1].toLowerCase());

export const fmtCap = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M` : `${Math.round(n / 1000)}K`);
export const jpEp = (no: number) => `第${no}話`;
