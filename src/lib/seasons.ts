import { api, media, type Post, type SeasonStyle } from "./data";

export type Season = { no: number; title?: { jp?: string; en?: string }; style?: SeasonStyle; /** The picture that opened it. */ cover?: string; items: Post[] };
const at = (p: Post) => (p.at ? Date.parse(p.at) : 0);
export const clipOf = (p: Post) => { const m = p.media || p.length ? media(p.media ?? p.charId) : null; return m?.video ? m : null; };

/** A season's filmed finale plays last, whenever it was added. */
const isFinale = (p: Post) => p.beat === "episode" && /finale/i.test(p.kicker ?? "");
/** A character's story in the order it aired, a season at a time: videos, pages and stills. Long episodes sit in the season they aired in. */
export function seasonsOf(id: string): Season[] {
  const story = api.posts().filter((p) => p.charId === id && p.beat && !p.replyTo && (clipOf(p) || p.image));
  const beats = story.filter((p) => p.beat !== "episode" && p.ep).sort((a, b) => a.ep! - b.ep!);
  const by = new Map<number, Post[]>();
  const add = (n: number, p: Post) => by.set(n, [...(by.get(n) ?? []), p]);
  for (const p of beats) add(Math.floor((p.ep! - 1) / 8) + 1, p);
  for (const p of story.filter((x) => x.beat === "episode" || !x.ep)) {
    const said = Number(/season (\d+)/i.exec(p.kicker ?? "")?.[1]), before = beats.filter((b) => at(b) <= at(p)).pop() ?? beats[0];
    add(said || (before ? Math.floor((before.ep! - 1) / 8) + 1 : 1), p);
  }
  const arc = api.character(id)?.arc, now = arc ? Math.floor(arc.beat / 8) + 1 : 0;
  const cards = api.posts().filter((p) => p.charId === id && p.season);
  return [...by].sort((a, b) => a[0] - b[0]).map(([no, items]) => ({
    no, style: arc?.styles?.[no], cover: cards.find((p) => p.season!.no === no)?.image, title: arc?.titles?.[no] ?? (no === now ? arc?.plan?.title : undefined),
    // Same beat twice means a remade take: the newest one counts. Long specials go where their date puts them.
    items: items.filter((p, i) => !p.ep || p.beat === "episode" || !items.some((q, k) => k > i && q.ep === p.ep && q.beat === p.beat)).sort((a, b) => Number(isFinale(a)) - Number(isFinale(b)) || (a.at && b.at ? at(a) - at(b) : (a.ep ?? 0) - (b.ep ?? 0))),
  }));
}
