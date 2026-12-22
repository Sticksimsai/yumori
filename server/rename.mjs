/**
 * Handles changed after launch, old -> new. A retried launch used to leave a "2" on the end, because the first,
 * unsigned attempt was still holding the name. The old handle keeps working as an alias (links, coin pages).
 */
export const RENAMES = { alonsum2: "alonsum", letterbomb2: "letterbomb" };

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Rename inside the whole saved state: ids are whole JSON strings (keys and values), @mentions, page links and
 * profile pictures. Skipped when the old handle doesn't exist or a launched character already has the new one.
 */
export function renameIds(saved, renames = RENAMES) {
  if (!saved) return { saved, done: [] };
  const todo = Object.entries(renames).filter(([from, to]) => saved.characters?.[from] && !saved.characters[to]);
  if (!todo.length) return { saved, done: [] };
  let json = JSON.stringify(saved);
  for (const [from, to] of todo) {
    json = json
      .replaceAll(`"${from}"`, `"${to}"`)
      .replace(new RegExp(`(@|/c/|/pfp/)${esc(from)}(?![A-Za-z0-9_-])`, "g"), `$1${to}`);
  }
  const next = JSON.parse(json);
  next.meta ??= {};
  next.meta.aliases = { ...next.meta.aliases, ...Object.fromEntries(todo) };
  return { saved: next, done: todo.map(([from, to]) => `${from} -> ${to}`) };
}
