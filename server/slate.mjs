// The clean slate: when Yumori became Yume every earlier character, post and drawing left the site.
//
// Nothing is deleted. The coins live on Solana and people hold them, so their pictures, their details and the
// creator-fee claims still need the characters behind them: those are kept in store.meta.archive, where the site,
// the feed and the story writer never look. SLATE_UNDO=1 puts it all back.
import { OPENING, ORIGINALS, openingStory } from "./season-one.mjs";

const MAPS = ["characters", "scenes", "previews"];

/** Runs at every start; moves things once. Returns what it did, or null. */
export function applySlate(store, { env = process.env } = {}) {
  const meta = store.meta;
  let out = null;
  if (env.SLATE_UNDO === "1") {
    const a = meta.archive;
    if (!a) return null;
    for (const k of MAPS) for (const [id, v] of Object.entries(a[k] ?? {})) if (!store[k].has(id)) store[k].set(id, v);
    const have = new Set(store.posts.map((p) => p.id));
    store.posts.push(...a.posts.filter((p) => !have.has(p.id)));
    store.posts.sort((x, y) => Date.parse(y.at) - Date.parse(x.at));
    delete meta.archive;
    delete meta.slate;
    return { undone: true, characters: Object.keys(a.characters ?? {}).length };
  }
  if (!meta.slate) {
    if (store.characters.size || store.posts.length || store.scenes.size) {
      meta.archive = { at: new Date().toISOString(), posts: [...store.posts], samples: meta.samples, ...Object.fromEntries(MAPS.map((k) => [k, Object.fromEntries(store[k])])) };
      out = { characters: store.characters.size, posts: store.posts.length, pieces: store.scenes.size };
      for (const k of MAPS) store[k].clear();
      store.posts.length = 0;
    }
    meta.samples = {};
    meta.slate = 1;
  }
  // The Originals start from the season that ships with the site, and carry on from there.
  meta.samples ??= {};
  for (const id of Object.keys(ORIGINALS)) {
    const s = meta.samples[id];
    // Season one ended on the site itself: a story still inside it moves on to where the site is.
    if (!s || ((s.opening ?? 1) < OPENING && (s.beat ?? 0) < 12)) {
      // Anything posted past the site's own episodes came from the older opening.
      for (let i = store.posts.length - 1; i >= 0; i--) if (store.posts[i].charId === id) store.posts.splice(i, 1);
      meta.samples[id] = openingStory(id, new Date(Date.now() - 6 * 3_600_000).toISOString()); // so the next episode is due now
    }
  }
  for (const id of Object.keys(meta.samples)) if (!ORIGINALS[id]) delete meta.samples[id];
  return out;
}

export const archived = (store) => Object.values(store.meta?.archive?.characters ?? {});
/** A character by id, on the site or in the archive. */
export const anyCharacter = (store, id) => store.characters.get(id) ?? (Object.hasOwn(store.meta?.archive?.characters ?? {}, id) ? store.meta.archive.characters[id] : undefined);
