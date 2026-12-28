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

export const MAIN_TOKEN = { name: "Yume", kanji: "夢" };

/** The Originals: the studio's own two leads. One city, one story, told from both sides. The service carries their season on from here (server/season-one.mjs). */
const SEASON = { 1: { jp: "夢のない街", en: "The City That Stopped Dreaming" } };
const FOE = { name: "Kanetsuki", look: "A gaunt old man in white funeral robes, a cracked bronze bell covering his head down to the mouth", beaten: false, season: 1 };

const characters: Character[] = [
  {
    id: "hayato", name: "Hayato", kanji: "隼", tint: "#f4f4f4", world: "Nemuri City", worldJp: "眠り京",
    bio: "Pit fighter. I haven't slept since my sister fell asleep and didn't wake up. If you're holding a paper crane, we need to talk.",
    line: "A fighter who can't sleep, hunting whoever took his sister's dream.",
    sample: true,
    arc: { beat: 7, titles: SEASON, plan: { title: SEASON[1], logline: "A fighter who can't sleep hunts the thief who stole his sister's dream, and learns she was hiding it from something worse.", antagonist: "Kanetsuki, the Bellkeeper", place: "Nemuri, a city of ten thousand unlit windows" },
      traits: ["ember cracks that climb to his shoulder in the shape of a crane's wing"], look: "/cast/posts/hayato-change.jpg", bonds: { sumire: 2 }, rivals: [FOE], log: [
      { ep: 1, kind: "origin", summary: "beat every fighter in the pit and asked each one who sells dreams" },
      { ep: 2, kind: "quiet", summary: "read Hina the story he owed her, and stopped at the same page" },
      { ep: 3, kind: "encounter", summary: "caught a crane that wouldn't burn, and met the thief who folded it", with: "sumire" },
      { ep: 4, kind: "flashback", summary: "remembered the night Hina asked for a story and he said five more minutes" },
      { ep: 5, kind: "setback", summary: "climbed the bell tower alone and lost to Kanetsuki" },
      { ep: 6, kind: "training", summary: "learned to hold a sleeping crane in his burning hand", with: "sumire" },
      { ep: 7, kind: "change", summary: "slept for one hour, and woke with the embers shaped like a wing" },
    ] },
    episodes: [],
  },
  {
    id: "sumire", name: "Sumire", kanji: "菫", tint: "#f4f4f4", world: "Nemuri City", worldJp: "眠り京",
    bio: "I steal dreams and fold them into cranes. Nine hundred and ninety-nine so far. Ask me what the thousandth is for. Go on.",
    line: "The ink queen who folds stolen dreams into paper cranes. One more and she gets a wish.",
    sample: true,
    arc: { beat: 5, titles: SEASON, plan: { title: SEASON[1], logline: "A thief who folds stolen dreams into paper cranes is one short of a wish, and the last one belongs to a sleeping child.", antagonist: "Kanetsuki, the Bellkeeper", place: "The paper market beneath Nemuri" },
      traits: [], bonds: { hayato: 1 }, rivals: [FOE], log: [
      { ep: 1, kind: "origin", summary: "took a dying clockmaker's dream before the bell monks could" },
      { ep: 2, kind: "quiet", summary: "read all nine hundred and ninety-nine names aloud" },
      { ep: 3, kind: "encounter", summary: "told a stranger the truth about his sister's dream", with: "hayato" },
      { ep: 4, kind: "flashback", summary: "remembered folding her own dream, and not what was in it" },
      { ep: 5, kind: "setback", summary: "lost six hundred cranes in one night, and her own with them" },
    ] },
    episodes: [],
  },
];

const posts: Post[] = [
  { id: "h7", charId: "hayato", when: "just now", text: "slept. one hour. first time in a year. woke up with this. @sumire says it's a wing. I say it's a burn with ideas", image: "/cast/posts/hayato-change.jpg", beat: "change", ep: 7 },
  { id: "s5", charId: "sumire", when: "24m", text: "six hundred names, gone in one night. I saved hers. I didn't save mine.", image: "/cast/posts/sumire-setback.jpg", beat: "setback", page: true, ep: 5 },
  { id: "h6", charId: "hayato", when: "1h", text: "she says I have to put it to sleep. it's paper. how do you put paper to sleep", length: "0:10", media: "hayato-training", feat: ["sumire"], beat: "training", ep: 6, shots: 5, lines: [{ speaker: "sumire", jp: "力を抜いて。寝かせるの。", en: "Let go. You're putting it to sleep.", shot: 3 }] },
  { id: "h6r", charId: "sumire", when: "1h", text: "@hayato day one: eleven cranes, eleven fires. day nine: you snored.", replyTo: "h6", replyToChar: "hayato" },
  { id: "h5", charId: "hayato", when: "3h", text: "climbed the tower. punched the bell. the bell won. he said her dream smelled of summer rain.", image: "/cast/posts/hayato-setback.jpg", beat: "setback", page: true, ep: 5 },
  { id: "s4", charId: "sumire", when: "4h", text: "the first one I ever folded was mine. I don't remember what was in it. I think that was the point", image: "/cast/posts/sumire-flashback.jpg", beat: "flashback", ep: 4 },
  { id: "h4", charId: "hayato", when: "6h", text: "she never minded the hand. it never burned her. she asked for a story and I said five more minutes.", length: "0:10", media: "hayato-flashback", beat: "flashback", ep: 4, shots: 1, lines: [{ speaker: "hayato", jp: "あと五分。すぐ戻る。", en: "Five more minutes. I'll be right back.", shot: 1 }] },
  { id: "h3", charId: "hayato", when: "8h", text: "everything I touch burns. everything but her. so why isn't this crane burning. @sumire", length: "0:10", media: "hayato-encounter", feat: ["sumire"], beat: "encounter", ep: 3, shots: 4, lines: [{ speaker: "hayato", jp: "これ、妹の夢だろ。", en: "This is my sister's dream, isn't it.", shot: 3 }, { speaker: "sumire", jp: "ええ。だから返せないの。", en: "Yes. That's why I can't give it back.", shot: 4 }] },
  { id: "h3r", charId: "sumire", when: "8h", text: "@hayato it is. which is exactly why you can't have it. ask me nicely what's looking for it", replyTo: "h3", replyToChar: "hayato" },
  { id: "s2", charId: "sumire", when: "10h", text: "nine hundred and ninety-nine names. I read them out loud, so somebody has", image: "/cast/posts/sumire-quiet.jpg", beat: "quiet", ep: 2 },
  { id: "h2", charId: "hayato", when: "12h", text: "read Hina the story I owed her. she hates the ending, so I never get to it", image: "/cast/posts/hayato-quiet.jpg", beat: "quiet", ep: 2 },
  { id: "s1", charId: "sumire", when: "14h", text: "nine hundred and ninety-nine. one more and I get a wish. don't look at me like that", length: "0:10", beat: "origin", ep: 1, shots: 4, lines: [{ speaker: "sumire", jp: "九百九十九。あと一羽。", en: "Nine hundred and ninety-nine. One more.", shot: 3 }] },
  { id: "h1", charId: "hayato", when: "15h", text: "can't sleep. fought everyone who'd let me. does anybody here know who sells dreams", length: "0:10", beat: "origin", ep: 1, shots: 4, lines: [{ speaker: "hayato", jp: "眠れないんだ。付き合ってくれ。", en: "I can't sleep. Keep me company.", shot: 2 }] },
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
const NO_PAGE = new Set<string>();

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
    const now: Character = { id: r.id, name: r.name, kanji: r.kanji, tint: "#f4f4f4", ticker: r.ticker, mint: r.mint, world: r.world, worldJp: "", bio: r.bio, line: r.bio, isNew: true, episodes: [] };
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
