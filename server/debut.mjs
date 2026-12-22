import { sentences } from "./bios.mjs";

/**
 * A new character's very first post: the art their creator picked, introduced in their own words. It goes up the
 * moment the coin is confirmed, so the page is never empty while the opening scene is being made, and it costs
 * nothing because the art already exists. Returns null when there is no art yet.
 */
export function debutPost(c, now = new Date()) {
  if (!c.keyArtUrl) return null;
  // Without a bio of their own, the stored one is just the start of the look description: not something they'd say.
  const own = c.bio && c.bio !== sentences(c.look ?? "", 240) ? c.bio.replace(/https?:\S+/g, "").replace(/@(?=\w)/g, "").trim() : "";
  return { id: `debut-${c.id}`, charId: c.id, at: now.toISOString(), debut: true, feat: [], text: `はじめまして。I'm ${c.name}, from ${c.world}. ${own || "My story starts now."}`, image: c.keyArtUrl };
}
