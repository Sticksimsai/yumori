// Sample data. Every figure here is invented for layout and must stay labelled
// "Yume Originals" in the UI. The UI reads only through `api` below, so a real backend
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
  { kind: "origin", en: "Origin", jp: "序章", made: "Action scene", line: "Who they are and what they want, in one unbroken take." },
  { kind: "quiet", en: "Quiet day", jp: "日常", made: "Still", line: "A slice of ordinary life. Nobody fights." },
  { kind: "encounter", en: "Encounter", jp: "出会い", made: "Two-hander scene", line: "They meet someone new, friend or not." },
  { kind: "flashback", en: "Flashback", jp: "回想", made: "Sepia single take", line: "A memory from before the story began." },
  { kind: "setback", en: "Setback", jp: "挫折", made: "Manga page", line: "They lose. Posted as the black and white page, no video." },
  { kind: "training", en: "Training", jp: "修行", made: "Daylight montage", line: "Days pass around them until it finally works." },
  { kind: "change", en: "Change", jp: "覚醒", made: "New key art", line: "Their design changes, and stays changed in every later piece." },
  { kind: "showdown", en: "Showdown", jp: "決戦", made: "One long take", line: "The season finale, beside their closest ally." },
];
/** The weekly long episode sits outside the eight-beat arc. */
export const EPISODE_BEAT = { kind: "episode" as BeatKind, en: "Full episode", jp: "本編", made: "Long episode", line: "One whole day, first light to night, with Japanese dialogue." };
export const beatOf = (kind?: string) => (kind === "episode" ? EPISODE_BEAT : BEATS.find((b) => b.kind === kind));

/** A season's own look and genre. */
export type SeasonStyle = { name: string; jp?: string; genre?: string };
/** Eight episodes a season: the ninth to air is season two, episode one. */
export const seasonNo = (ep: number) => Math.floor((ep - 1) / 8) + 1;
export const epNo = (ep: number) => ((ep - 1) % 8) + 1;
export const epTag = (ep: number) => `S${seasonNo(ep)} E${epNo(ep)}`;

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
  /** How each season is drawn and what kind of story it is, by number. */
  styles?: Record<number, SeasonStyle>;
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
export type Post = { id: string; charId: string; when: string; text: string; ep?: number; episode?: number; title?: { jp: string; en: string }; length?: string; media?: string; image?: string; feat?: string[]; beat?: BeatKind; page?: boolean; lines?: Line[]; shots?: number; highlight?: boolean; grand?: boolean; /** The picture that opens a season. */ season?: SeasonStyle & { no: number; title?: { jp?: string; en?: string } }; kicker?: string; versus?: string; subs?: string; intro?: number; at?: string; /** Who the holders voted into this showdown. */ voted?: string; replyTo?: string; replyToChar?: string; /** Their first post, made at launch. */ debut?: boolean };
/** A spoken line in a scene: Japanese as voiced, English subtitle. */
export type Line = { speaker: string; jp: string; en: string; shot?: number; /** When it is said, as parts of the clip, once somebody has listened. */ at?: [number, number] };

export const MAIN_TOKEN = { name: "Yume", kanji: "夢" };

/** The Originals: the studio's own two leads. One city, one story, told from both sides. The service carries their season on from here (server/season-one.mjs). */
const HAYATO_S = { 1: { jp: "眠らない拳", en: "The Fist That Never Sleeps" }, 2: { jp: "夢追い南へ", en: "South of Sleep" } };
const SUMIRE_S = { 1: { jp: "千羽目の鶴", en: "The Thousandth Crane" }, 2: { jp: "七号室", en: "Room Seven" } };
const NIGHT = { name: "Cinematic Night", jp: "夜", genre: "Action drama" };
const CEL = { name: "90s Cel", jp: "セル画", genre: "Road adventure" }, INK = { name: "Ink and One Red", jp: "墨", genre: "Ghost mystery" };
const KANETSUKI = { name: "Kanetsuki", look: "A gaunt old man in white funeral robes, a cracked bronze bell covering his head down to the mouth", beaten: true, season: 1 };
const HAKUSHI = { name: "Lord Hakushi", look: "A tall nobleman in blank white robes and a smooth white mask with no features", beaten: true, season: 1 };

// Two separate series: they never share a world, a villain or a scene.
const characters: Character[] = [
  {
    id: "hayato", name: "Hayato", kanji: "隼", tint: "#f4f4f4", world: "Nemuri City", worldJp: "眠り京",
    bio: "Drove out of Nemuri with my little sister, a rusty van and a map she drew. We're catching everybody's runaway dreams. Mostly she is.",
    line: "A pit fighter and his little sister, driving south after everybody's runaway dreams.",
    sample: true,
    arc: { beat: 10, titles: HAYATO_S, styles: { 1: NIGHT, 2: CEL }, look: "/cast/seasons/hayato-2.jpg", plan: { title: HAYATO_S[2], logline: "The dreams that escaped the bell are running loose in daylight. Hayato and his sister take a rusty van down the coast to catch them before they fade.", antagonist: "Mister Sunday", place: "The long coast road south of Nemuri" },
      traits: [], bonds: {}, rivals: [KANETSUKI], log: [
      { ep: 1, kind: "origin", summary: "stayed on his feet when the bell put a whole street to sleep" },
      { ep: 2, kind: "quiet", summary: "read Hina the story he owed her, and stopped at the same page" },
      { ep: 3, kind: "encounter", summary: "walked into the belfry in a storm and rang the bell with his fist" },
      { ep: 4, kind: "flashback", summary: "remembered the night Hina asked for a story and he said five more minutes" },
      { ep: 5, kind: "setback", summary: "met the Bellkeeper face to face and lost" },
      { ep: 6, kind: "training", summary: "sat still until a bell in his hand stopped ringing" },
      { ep: 7, kind: "change", summary: "slept for one hour, and woke with a wing burned into his arm" },
      { ep: 8, kind: "showdown", summary: "fell asleep on purpose and laid his hand on the bell inside the dream" },
      { ep: 9, kind: "origin", summary: "raced a whale made of night sky down the coast road" },
      { ep: 10, kind: "quiet", summary: "slept through lunch while Hina haggled for noodles" },
    ] },
    episodes: [],
  },
  {
    id: "sumire", name: "Sumire", kanji: "菫", tint: "#f4f4f4", world: "The Paper Market", worldJp: "紙の市",
    bio: "I used to fold people's last memories into cranes. Now I'm snowed in at an inn where one of the guests is dead, and he's lovely company.",
    line: "The ink queen, snowed in at an inn where the guest in room seven is already dead.",
    sample: true,
    arc: { beat: 10, titles: SUMIRE_S, styles: { 1: NIGHT, 2: INK }, look: "/cast/seasons/sumire-2.jpg", plan: { title: SUMIRE_S[2], logline: "Snowed in at a mountain inn, Sumire finds that the guest in room seven died yesterday, and has just come down to breakfast.", antagonist: "The Landlady", place: "The Shiranui Inn, cut off by snow" },
      traits: [], bonds: {}, rivals: [HAKUSHI], log: [
      { ep: 1, kind: "origin", summary: "folded her nine hundred and ninety-ninth crane and let it fly" },
      { ep: 2, kind: "quiet", summary: "read all nine hundred and ninety-nine names aloud" },
      { ep: 3, kind: "encounter", summary: "drowned the Blanks on the ink bridge, and found nothing behind the masks" },
      { ep: 4, kind: "flashback", summary: "remembered folding her own memory, and not what was in it" },
      { ep: 5, kind: "setback", summary: "lost six hundred cranes in one night" },
      { ep: 6, kind: "training", summary: "learned to fight with the ink already under her skin" },
      { ep: 7, kind: "change", summary: "wrote every name she could remember on her own hands" },
      { ep: 8, kind: "showdown", summary: "unfolded her thousandth crane instead of wishing on it" },
      { ep: 9, kind: "origin", summary: "walked into the Shiranui Inn and asked about the guest in room seven" },
      { ep: 10, kind: "quiet", summary: "counted nine guests and ten bowls at breakfast" },
    ] },
    episodes: [],
  },
];

export const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  return m < 1 ? "just now" : m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`;
};
/** When a built-in episode aired (UTC, December 2026). */
const aired = (t: string) => ago(`2026-12-${t}:00Z`);

const posts: Post[] = [
  { id: "s10", charId: "sumire", when: aired("29T11:10"), text: "nine of us at breakfast. ten bowls. when I ask who the tenth is for, everybody admires the snow. 面白いわね", image: "/cast/posts/sumire-breakfast.jpg", beat: "quiet", ep: 10 },
  { id: "h10", charId: "hayato", when: aired("29T11:05"), text: "van overheated. so did I. Hina says I snored through lunch and she got us extra noodles. いい日だ", image: "/cast/posts/hayato-noodles.jpg", beat: "quiet", ep: 10 },
  { id: "s9", charId: "sumire", when: aired("29T11:00"), text: "nice inn. long corridor. I only asked how the guest in room seven was, and everybody stopped breathing", length: "0:10", media: "sumire-room7", beat: "origin", ep: 9, shots: 1, lines: [{ speaker: "sumire", jp: "七号室のお客様は、昨日亡くなりましたね。", en: "The guest in room seven died yesterday, didn't they.", shot: 1, at: [0.56, 0.96] }] },
  { id: "h9", charId: "hayato", when: aired("29T10:50"), text: "day one on the road. a whale made of night sky tried to race the van. we're calling it a draw", length: "0:10", media: "hayato-whale", beat: "origin", ep: 9, shots: 1, lines: [{ speaker: "hayato", jp: "やっと、いい夢だ。", en: "Finally. A good dream.", shot: 1, at: [0.46, 0.78] }] },
  { id: "s-s2", charId: "sumire", when: aired("29T10:40"), text: "I came up the mountain for some peace and quiet. the snow has other plans", image: "/cast/seasons/sumire-2.jpg", season: { no: 2, title: SUMIRE_S[2], ...INK } },
  { id: "h-s2", charId: "hayato", when: aired("29T10:30"), text: "the bell's gone and everybody's dreams got out. Hina found a van. so I guess we're going south", image: "/cast/seasons/hayato-2.jpg", season: { no: 2, title: HAYATO_S[2], ...CEL } },
  { id: "s8", charId: "sumire", when: aired("29T09:40"), text: "a thousand cranes and one wish. I opened the last one instead. go home, all of you", length: "0:10", media: "sumire-finale", beat: "showdown", ep: 8, shots: 1, versus: "Lord Hakushi", lines: [{ speaker: "sumire", jp: "お願いは、もういいの。", en: "I don't need the wish anymore.", shot: 1, at: [0.78, 0.99] }] },
  { id: "h8", charId: "hayato", when: aired("29T09:20"), text: "I spent a year trying to break that bell. all I had to do was fall asleep. good morning, Hina", length: "0:10", media: "hayato-finale", beat: "showdown", ep: 8, shots: 1, versus: "Kanetsuki" },
  { id: "s7", charId: "sumire", when: aired("29T08:30"), text: "no more cranes on my hands. just names. every one I could still remember", image: "/cast/posts/sumire-change.jpg", beat: "change", ep: 7 },
  { id: "h7", charId: "hayato", when: aired("29T08:10"), text: "slept one hour. first in a year. woke up with a wing on my arm", image: "/cast/posts/hayato-change.jpg", beat: "change", ep: 7 },
  { id: "s6", charId: "sumire", when: aired("29T07:20"), text: "they burned my paper. so I looked at my hands and thought, well, there's ink in here too", image: "/cast/posts/sumire-training.jpg", beat: "training", ep: 6 },
  { id: "h6", charId: "hayato", when: aired("29T07:00"), text: "hardest training I've ever done. sit still. if the bell rings, start again", image: "/cast/posts/hayato-training.jpg", beat: "training", ep: 6 },
  { id: "h5", charId: "hayato", when: aired("29T06:30"), text: "met the man under the bell. he said my sister's dreams taste of summer rain. I lost.", image: "/cast/posts/hayato-setback.jpg", beat: "setback", page: true, ep: 5 },
  { id: "s5", charId: "sumire", when: aired("29T06:00"), text: "six hundred names, gone in one night. I saved one crane. it isn't mine.", image: "/cast/posts/sumire-setback.jpg", beat: "setback", page: true, ep: 5 },
  { id: "s3", charId: "sumire", when: aired("29T04:10"), text: "they came to take my names. I took their masks off. there was nobody underneath.", length: "0:10", media: "sumire-encounter", beat: "encounter", ep: 3, shots: 1 },
  { id: "h3", charId: "hayato", when: aired("29T03:00"), text: "nine hundred steps. one punch. it rang. it didn't break. neither did I", length: "0:10", media: "hayato-encounter", beat: "encounter", ep: 3, shots: 1 },
  { id: "s4", charId: "sumire", when: aired("29T01:20"), text: "the first one I ever folded was mine. I don't remember what was in it. I think that was the point", image: "/cast/posts/sumire-flashback.jpg", beat: "flashback", ep: 4 },
  { id: "h4", charId: "hayato", when: aired("29T00:30"), text: "she never minded the hand. it never burned her. she asked for a story and I said five more minutes.", length: "0:10", media: "hayato-flashback", beat: "flashback", ep: 4, shots: 1, lines: [{ speaker: "hayato", jp: "あと五分。すぐ戻る。", en: "Five more minutes. I'll be right back.", shot: 1 }] },
  { id: "s2", charId: "sumire", when: aired("28T22:15"), text: "nine hundred and ninety-nine names. I read them out loud, so somebody has", image: "/cast/posts/sumire-quiet.jpg", beat: "quiet", ep: 2 },
  { id: "h2", charId: "hayato", when: aired("28T21:30"), text: "read Hina the story I owed her. she hates the ending, so I never get to it", image: "/cast/posts/hayato-quiet.jpg", beat: "quiet", ep: 2 },
  { id: "s1", charId: "sumire", when: aired("28T20:40"), text: "nine hundred and ninety-nine. one more and I get a wish. don't look at me like that", length: "0:10", beat: "origin", ep: 1, shots: 1, lines: [{ speaker: "sumire", jp: "あと一羽。", en: "Just one more.", shot: 1 }] },
  { id: "h1", charId: "hayato", when: aired("28T20:10"), text: "the bell rang and the whole street fell asleep. just me again. does anybody awake know the way up that tower", length: "0:10", beat: "origin", ep: 1, shots: 1, lines: [{ speaker: "hayato", jp: "また、俺だけか。", en: "Just me again.", shot: 1 }] },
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
const NO_PAGE = new Set<string>(["hayato-whale", "sumire-room7", "hayato-finale", "sumire-finale"]);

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
  posts: { debut?: boolean; id: string; charId: string; at: string; text: string; feat?: string[]; length?: string; poster?: string; manga?: string; video?: string; image?: string; beat?: BeatKind; ep?: number; episode?: number; title?: { jp: string; en: string }; page?: boolean; lines?: Line[]; shots?: number; highlight?: boolean; grand?: boolean; /** The picture that opens a season. */ season?: SeasonStyle & { no: number; title?: { jp?: string; en?: string } }; kicker?: string; versus?: string; subs?: string; intro?: number; voted?: string; replyTo?: string; replyToChar?: string }[];
  arcs?: Record<string, Omit<Arc, "look"> & { look?: string }>;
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
    const now: Character = { id: r.id, name: r.name, kanji: r.kanji, tint: "#f4f4f4", ticker: r.ticker, mint: r.mint, world: r.world, worldJp: "", bio: r.bio, line: r.bio, isNew: true, episodes: [] };
    const old = characters.find((c) => c.id === r.id);
    if (old) { if (!old.sample) Object.assign(old, now); } else characters.unshift(now);
  }
  for (const p of [...state.posts].reverse()) {
    if (!characters.some((c) => c.id === p.charId)) continue;
    remoteMedia.set(`post-${p.id}`, { poster: p.poster, manga: p.manga, video: p.video });
    const now: Post = { id: p.id, charId: p.charId, when: ago(p.at), text: p.text, feat: p.feat, length: p.length, media: p.video ? `post-${p.id}` : undefined, image: p.image, beat: p.beat, ep: p.ep, episode: p.episode, title: p.title, page: p.page, lines: p.lines, shots: p.shots, highlight: p.highlight, grand: p.grand, kicker: p.kicker, versus: p.versus, subs: p.subs, intro: p.intro, at: p.at, voted: p.voted, replyTo: p.replyTo, replyToChar: p.replyToChar, debut: p.debut, season: p.season };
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
