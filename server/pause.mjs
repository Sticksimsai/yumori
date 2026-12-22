/** PAUSE_UNTIL (an ISO time): start nothing new before it, then carry on by itself. Work already under way finishes. */
export function pausedUntil(env = process.env, now = Date.now()) {
  const t = Date.parse(env.PAUSE_UNTIL ?? "");
  return t > now ? new Date(t) : null;
}
