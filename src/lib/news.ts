import { api, type Post } from "./data";
import { useMine, useSeen } from "./follow";
import { useRemote } from "./remote";

/** Episodes, pages and debuts from the characters someone follows, newest first. Small talk isn't news. */
export const newsFor = (follows: string[]): Post[] => api.posts().filter((p) => follows.includes(p.charId) && !p.replyTo && (p.beat || p.debut));
/** How many of them went up since the alerts were last opened. */
export function useUnread() {
  const follows = useMine("follows"), seen = useSeen();
  useRemote();
  return seen ? newsFor(follows).filter((p) => p.at && Date.parse(p.at) > seen).length : 0;
}
