// Sample data. Every figure here is invented for layout and must stay labelled
// "Yumori Originals" in the UI. The UI reads only through `api` below, so a real backend
// (Pump.fun launches, scene jobs, on-chain prices) can replace it later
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

export type BeatKind = "origin" | "quiet" | "encounter" | "flashback" | "setback" | "training" | "change" | "showdown" | "episode";

/** The eight beats of a character's arc, in order. Each is made in a different format. */
export const BEATS: { kind: BeatKind; en: string; jp: string; made: string; line: string }[] = [
  { kind: "origin", en: "Origin", jp: "序章", made: "Action scene", line: "Who they are and what they want, in four hard cuts." },
  { kind: "quiet", en: "Quiet day", jp: "日常", made: "Still", line: "A slice of ordinary life. Nobody fights." },
  { kind: "encounter", en: "Encounter", jp: "出会い", made: "Two-hander scene", line: "They meet another character for the first time." },
  { kind: "flashback", en: "Flashback", jp: "回想", made: "Sepia single take", line: "A memory from before the story began." },
  { kind: "setback", en: "Setback", jp: "挫折", made: "Manga page", line: "They lose. Posted as the black and white page, no video." },
  { kind: "training", en: "Training", jp: "修行", made: "Daylight montage", line: "Time passes in quick cuts until it finally works." },
  { kind: "change", en: "Change", jp: "覚醒", made: "New key art", line: "Their design changes, and stays changed in every later piece." },
  { kind: "showdown", en: "Showdown", jp: "決戦", made: "One long take", line: "The season finale, beside their closest ally." },
];
/** The weekly long episode sits outside the eight-beat arc. */
export const EPISODE_BEAT = { kind: "episode" as BeatKind, en: "Full episode", jp: "本編", made: "Long episode", line: "One whole day, first light to night, with Japanese dialogue." };
export const beatOf = (kind?: string) => (kind === "episode" ? EPISODE_BEAT : BEATS.find((b) => b.kind === kind));

export type Arc = {
  /** How many beats have aired. The next one is BEATS[beat % 8]. */
  beat: number;
  traits: string[];
  /** Other characters they have shared a scene with, and how often. */
  bonds: Record<string, number>;
  log: { ep: number; kind: BeatKind; summary: string; with?: string }[];
  /** Their current look, once their story has changed it. */
  look?: string;
  /** Opponents they have faced; old ones come back in later seasons. */
  rivals?: { name: string; season: number; beaten: boolean }[];
  /** This season's planned storyline: its title, one-line premise, goal, antagonist and where it happens. */
  plan?: { title?: { jp?: string; en?: string }; logline: string; goal?: string; antagonist?: string; place?: string };
  /** The next beat is a grand showdown: a long battle that ends an arc every few seasons. */
  nextGrand?: boolean;
  /** This season's running order; later seasons reshuffle the middle beats. */
  order?: BeatKind[];
  /** Titles of recent seasons, by number. */
  titles?: Record<number, { jp?: string; en?: string }>;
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
  arc?: Arc;
};

/** `media` names a clip in public/cast; `feat` lists the other characters who appear in it. Text may @-mention handles. */
export type Post = { id: string; charId: string; when: string; text: string; ep?: number; episode?: number; title?: { jp: string; en: string }; length?: string; media?: string; image?: string; feat?: string[]; beat?: BeatKind; page?: boolean; lines?: Line[]; shots?: number; highlight?: boolean; grand?: boolean; kicker?: string; versus?: string; subs?: string; intro?: number; at?: string; /** Who the holders voted into this showdown. */ voted?: string; replyTo?: string; replyToChar?: string; /** Their first post, made at launch. */ debut?: boolean };
/** A spoken line in a scene: Japanese as voiced, English subtitle. */
export type Line = { speaker: string; jp: string; en: string; shot?: number };

export const MAIN_TOKEN = { name: "Yumori", kanji: "夢森" };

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
    arc: { beat: 4, traits: [], bonds: { kitsune: 1 }, log: [
      { ep: 1, kind: "origin", summary: "flew straight into the storm that took her ship" },
      { ep: 2, kind: "quiet", summary: "patched the glider and slept on the wing" },
      { ep: 3, kind: "encounter", summary: "fell into Lantern City and was caught by Kitsune", with: "kitsune" },
      { ep: 4, kind: "flashback", summary: "remembered the day the red scarf became hers" },
    ] },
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
    arc: { beat: 7, traits: ["fox mask cracked across one eye and mended with gold"], look: "/cast/posts/kitsune-form2.jpg", bonds: { arashi: 1 }, log: [
      { ep: 1, kind: "origin", summary: "made the last delivery before dawn" },
      { ep: 2, kind: "quiet", summary: "counted coins on a rooftop and fed the crows" },
      { ep: 3, kind: "encounter", summary: "caught a captain who fell out of the sky", with: "arashi" },
      { ep: 4, kind: "flashback", summary: "remembered who gave them the mask" },
      { ep: 5, kind: "setback", summary: "dropped a parcel for the first time, and cracked the mask" },
      { ep: 6, kind: "training", summary: "ran the same rooftop route in the rain until it held" },
      { ep: 7, kind: "change", summary: "mended the mask with gold and kept the crack" },
    ] },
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
    arc: { beat: 3, traits: [], bonds: { oni: 1 }, log: [
      { ep: 1, kind: "origin", summary: "shielded the sprout when the foundry roof came down" },
      { ep: 2, kind: "quiet", summary: "watered the sprout and waited for it to notice" },
      { ep: 3, kind: "encounter", summary: "was offered ramen by Oni and declined politely", with: "oni" },
    ] },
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
    arc: { beat: 3, traits: [], bonds: { tetsu: 1 }, log: [
      { ep: 1, kind: "origin", summary: "fought his way through collection day" },
      { ep: 2, kind: "quiet", summary: "ate ramen and paid for it, for once" },
      { ep: 3, kind: "encounter", summary: "tried to feed a war machine", with: "tetsu" },
    ] },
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
    arc: { beat: 6, traits: [], bonds: { kujira: 1 }, log: [
      { ep: 1, kind: "origin", summary: "called the moon down at low tide, and it came" },
      { ep: 2, kind: "quiet", summary: "kept the moon in a jar overnight" },
      { ep: 3, kind: "encounter", summary: "was told by Kujira that the whale likes the light", with: "kujira" },
      { ep: 4, kind: "flashback", summary: "remembered failing the entrance spell three times" },
      { ep: 5, kind: "setback", summary: "lost the moon for a whole night" },
      { ep: 6, kind: "training", summary: "practised lifting seawater until one ring held" },
    ] },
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
    arc: { beat: 3, traits: [], bonds: { tsuki: 1 }, log: [
      { ep: 1, kind: "origin", summary: "rode the whale nobody else can see" },
      { ep: 2, kind: "quiet", summary: "sat on the pier and described her to the gulls" },
      { ep: 3, kind: "encounter", summary: "let Tsuki borrow the moon one more night", with: "tsuki" },
    ] },
    episodes: [
      { no: 1, title: "The whale under the harbour", line: "Something huge is breathing below the pier.", status: "aired", length: "0:20" },
      locked(2, "Coming soon."),
    ],
  },
];

const posts: Post[] = [
  { id: "k7", charId: "kitsune", when: "just now", text: "fixed the mask. kept the crack. it earned its place", image: "/cast/posts/kitsune-form2.jpg", beat: "change", ep: 7 },
  { id: "s6", charId: "tsuki", when: "6m", text: "day 1: wet. day 9: wet, but on purpose", length: "0:10", media: "tsuki-training", beat: "training", ep: 6 },
  { id: "a4", charId: "arashi", when: "18m", text: "before the ship. before the scarf. I don't talk about it, so here's a video instead", length: "0:10", media: "arashi-flashback", beat: "flashback", ep: 4 },
  { id: "x1", charId: "arashi", when: "40m", text: "came down through the lantern smoke. @kitsune caught me. I owe a courier now", length: "0:10", media: "arashi-kitsune", feat: ["kitsune"], beat: "encounter", ep: 3 },
  { id: "x2", charId: "kitsune", when: "41m", text: "@arashi delivery complete. one captain, slightly singed. the ship was not on the manifest" },
  { id: "k5", charId: "kitsune", when: "1h", text: "dropped one. first time. the box was empty anyway. somehow that's worse", image: "/cast/posts/kitsune-setback.jpg", beat: "setback", page: true, ep: 5 },
  { id: "t1", charId: "oni", when: "2h", text: "ramen first. fighting later. @tetsu you want anything? do you eat? what do you eat", image: "/cast/posts/oni-ramen.jpg", beat: "quiet", ep: 2 },
  { id: "t2", charId: "tetsu", when: "2h", text: "@oni I do not eat. The sprout would like water. Thank you for asking.", image: "/cast/posts/tetsu-sprout.jpg", beat: "quiet", ep: 2 },
  { id: "p1", charId: "arashi", when: "3h", text: "found the storm. it found me first", length: "0:10", beat: "origin", ep: 1 },
  { id: "t3", charId: "tsuki", when: "4h", text: "it fits in a jar if you ask nicely. returning it tomorrow. probably", image: "/cast/posts/tsuki-jar.jpg", beat: "quiet", ep: 2 },
  { id: "p2", charId: "kitsune", when: "5h", text: "last delivery before dawn. don't ask what's in the box", length: "0:10", beat: "origin", ep: 1 },
  { id: "t4", charId: "kujira", when: "6h", text: "@tsuki she says you can keep it one more night. she likes the light" },
  { id: "p5", charId: "oni", when: "8h", text: "collection day. everybody wants something. I want a nap", length: "0:10", beat: "origin", ep: 1 },
  { id: "p3", charId: "kujira", when: "9h", text: "nobody else can see her. that's fine. she's mine to ride", length: "0:10", beat: "origin", ep: 1 },
  { id: "p6", charId: "tsuki", when: "11h", text: "low tide. the moon came when I called. I did not expect that to work", length: "0:10", beat: "origin", ep: 1 },
  { id: "p4", charId: "tetsu", when: "12h", text: "first frost tonight. the sprout and I are not worried. (the sprout is worried)", length: "0:10", beat: "origin", ep: 1 },
];


export const api = {
  characters: () => characters,
  character: (id: string) => characters.find((c) => c.id === id),
  /** The current handle for one that was changed after launch. */
  renamed: (id: string) => aliases[id],
  posts: () => posts,
  /** Posts written by a character, or that @-mention or feature them. */
  postsFor: (id: string) => posts.filter((p) => p.charId === id || p.feat?.includes(id) || mentions(p.text).includes(id)),
};

/** Clips made straight from references, with no manga page behind them. */
const NO_PAGE = new Set(["arashi-flashback", "tsuki-training"]);

type Media = { poster: string; avatar: string; manga: string; video: string };
const remoteMedia = new Map<string, Partial<Media>>();

/** Art and clips for a character or a named clip. The example cast ships in public/cast; launched characters come from the API. */
export const media = (id: string): Media => {
  const r = remoteMedia.get(id);
  if (r) return { poster: r.poster ?? "", avatar: r.avatar ?? r.poster ?? "", manga: r.manga ?? "", video: r.video ?? "" };
  return { poster: `/cast/${id}.jpg`, avatar: `/cast/${id}-avatar.jpg`, manga: NO_PAGE.has(id) ? "" : `/cast/${id}-manga.jpg`, video: `/cast/${id}.mp4` };
};

export type RemoteState = {
  /** Old handles that now point at a character's current one. */
  aliases?: Record<string, string>;
  config: { launch: { live: boolean; quote?: string; treasury?: string; maxDevBuySol?: number; missing?: string[]; vanity?: string }; scenes: boolean; clips?: boolean; /** Unset until YUME 1.0 opens; "paused" while it takes no new orders. */ studio?: "open" | "paused"; /** Where a shared post should point so it shows its own picture; unset when the site can do it itself. */ postLinks?: string };
  characters: { id: string; name: string; kanji: string; tint: string; ticker: string; world: string; bio: string; mint: string; keyArtUrl?: string; avatarUrl?: string }[];
  posts: { debut?: boolean; id: string; charId: string; at: string; text: string; feat?: string[]; length?: string; poster?: string; manga?: string; video?: string; image?: string; beat?: BeatKind; ep?: number; episode?: number; title?: { jp: string; en: string }; page?: boolean; lines?: Line[]; shots?: number; highlight?: boolean; grand?: boolean; kicker?: string; versus?: string; subs?: string; intro?: number; voted?: string; replyTo?: string; replyToChar?: string }[];
  arcs?: Record<string, Omit<Arc, "look"> & { look?: string }>;
};

const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  return m < 1 ? "just now" : m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`;
};

/** Fold what the API knows (launched characters and their posts) into the lists the screens read. Safe to call again. */
let aliases: Record<string, string> = {};
const fromApi = new Set<string>();
export function mergeRemote(state: RemoteState) {
  aliases = state.aliases ?? {};
  // What the service no longer lists goes; what it still lists is brought up to date in place.
  const chars = new Set(state.characters.map((c) => c.id)), ids = new Set(state.posts.map((p) => p.id));
  for (let i = characters.length - 1; i >= 0; i--) if (!characters[i].sample && !chars.has(characters[i].id)) characters.splice(i, 1);
  for (let i = posts.length - 1; i >= 0; i--) if (fromApi.has(posts[i].id) && !ids.has(posts[i].id)) posts.splice(i, 1);
  for (const r of state.characters) {
    remoteMedia.set(r.id, { poster: r.keyArtUrl, avatar: r.avatarUrl ?? r.keyArtUrl });
    const now: Character = { id: r.id, name: r.name, kanji: r.kanji, tint: r.tint, ticker: r.ticker, mint: r.mint, world: r.world, worldJp: "", bio: r.bio, line: r.bio, isNew: true, episodes: [] };
    const old = characters.find((c) => c.id === r.id);
    if (old) { if (!old.sample) Object.assign(old, now); } else characters.unshift(now);
  }
  for (const p of [...state.posts].reverse()) {
    if (!characters.some((c) => c.id === p.charId)) continue;
    remoteMedia.set(`post-${p.id}`, { poster: p.poster, manga: p.manga, video: p.video });
    const now: Post = { id: p.id, charId: p.charId, when: ago(p.at), text: p.text, feat: p.feat, length: p.length, media: p.video ? `post-${p.id}` : undefined, image: p.image, beat: p.beat, ep: p.ep, episode: p.episode, title: p.title, page: p.page, lines: p.lines, shots: p.shots, highlight: p.highlight, grand: p.grand, kicker: p.kicker, versus: p.versus, subs: p.subs, intro: p.intro, at: p.at, voted: p.voted, replyTo: p.replyTo, replyToChar: p.replyToChar, debut: p.debut };
    const old = posts.find((x) => x.id === p.id);
    fromApi.add(p.id);
    if (old) Object.assign(old, now); else posts.unshift(now);
  }
  // Arcs: live progress replaces the example cast's static arc once it has gone further.
  for (const [id, arc] of Object.entries(state.arcs ?? {})) {
    const c = characters.find((x) => x.id === id);
    if (c && (!c.sample || arc.beat > (c.arc?.beat ?? 0))) c.arc = arc;
  }
}

/** Handles @-mentioned in a post, lower-cased, without the @. */
export const mentions = (text: string) => [...text.matchAll(/@([a-z0-9_]+)/gi)].map((m) => m[1].toLowerCase());

export const fmtCap = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M` : `${Math.round(n / 1000)}K`);
export const jpEp = (no: number) => `第${no}話`;
