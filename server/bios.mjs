// Bios the studio has written for characters that launched without one. Such a character was given the start of
// its look description; that placeholder is replaced once, and a bio its creator wrote is never touched.
export const BIOS = {
  alonsum2: "I pulled two brothers out of a fire with these threads. Years later I ordered Baek to kill Oni. They tapped twice, said \"I'm here,\" and cut every string I had. Nobody had done that before. Lucky for me, I carry a second capsule.",
};

/** The whole sentences of a text that fit in `max` characters, so a placeholder never stops mid-word. */
export const sentences = (text, max) => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max), end = cut.lastIndexOf(". ");
  return end > 20 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : max)}…`.slice(0, max);
};

export function applyBios(store, bios = BIOS) {
  const done = [];
  const blank = (c) => c?.bio && c.look?.startsWith(c.bio.replace(/…$/, "").trim());
  for (const [id, bio] of Object.entries(bios)) {
    const c = store.characters.get(id);
    if (!c || !blank(c)) continue;
    c.bio = bio;
    const l = store.launches.get(c.launchId);
    if (l) l.character.bio = bio; // the coin's info page reads this copy
    done.push(id);
  }
  return done;
}
