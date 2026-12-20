// Weekly episodes: the long Anime Studio scenes, edited (logo intro, title card, English subtitles) and added
// by hand with scripts/post-episode.mjs. They live in server/episodes.json and their files in the site's
// public/episodes/, so posting one is a commit, not an API call, and needs no secret.
import { readFileSync } from "node:fs";

const FILE = new URL("./episodes.json", import.meta.url);

/** The episodes list, newest first. A missing or broken file means none. */
export function loadEpisodes(file = FILE) {
  try {
    const list = JSON.parse(readFileSync(file, "utf8"));
    return Array.isArray(list) ? list.filter((e) => e && e.id && e.charId && e.at && e.video).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)) : [];
  } catch {
    return [];
  }
}

/** Episodes folded into the feed by time, each marked so the site can feature it. */
export function withEpisodes(posts, episodes) {
  if (!episodes.length) return posts;
  const eps = episodes.map((e) => ({ ...e, beat: "episode", highlight: e.highlight !== false }));
  return [...eps, ...posts].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}
