// Key-art previews for the launch studio. One round draws the described
// character in all three art directions; the creator picks one and that image
// becomes the character's key art. Each round is three paid stills, and it
// happens before any coin exists, so rounds are capped per visitor and per day.

import { pausedUntil } from "./pause.mjs";
import { randomUUID } from "node:crypto";
import { HiggsfieldError, status, submit } from "./higgsfield.mjs";
import { keyArtPrompt } from "./prompts.mjs";

export const STYLES = ["painted", "adventure", "night"];
const clean = (v, max) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const waiting = (s) => s === "queued" || s === "in_progress";

export function createPreviews({ env = process.env, fetcher = fetch, now = () => new Date(), previews = new Map(), onChange = () => {}, ledger = null } = {}) {
  const imageModel = env.HF_IMAGE_MODEL || "marketing-studio/image";
  const dailyCap = Math.max(0, Number(env.DAILY_PREVIEW_CAP ?? 40));
  const hourlyPerVisitor = Math.max(1, Number(env.PREVIEWS_PER_HOUR ?? 3));
  const configured = Boolean(env.HF_API_KEY_ID && env.HF_API_KEY_SECRET);
  // Preview resolution: lower is quicker to draw. The picked image becomes the character's key art.
  const previewRes = ["1k", "2k", "4k"].includes(env.PREVIEW_RESOLUTION) ? env.PREVIEW_RESOLUTION : "2k";
  const opts = { fetcher, env };

  const view = (p) => ({ id: p.id, look: p.look, options: p.options.map(({ style, state, url }) => ({ style, state, url })) });

  /** Start one round: the same description in all three styles. `visitor` is whatever identifies the caller (an IP); a proven `team` wallet has no hourly limit. */
  async function create({ look, world, visitor, team = false } = {}) {
    const text = clean(look, 400);
    if (text.length < 20) throw new HiggsfieldError("bad_look", "describe the character in a bit more detail");
    const t = now();
    if (pausedUntil(env, t.getTime())) throw new HiggsfieldError("paused", "The studio is resting for the night. New art opens again in the morning.");
    // Drafts are short-lived; drop anything older than two days.
    for (const [id, p] of previews) if (t.getTime() - Date.parse(p.createdAt) > 48 * 3_600_000) previews.delete(id);
    const all = [...previews.values()];
    const today = t.toISOString().slice(0, 10);
    if (all.filter((p) => p.createdAt.slice(0, 10) === today).length >= dailyCap) throw new HiggsfieldError("daily_cap", "the studio has drawn its limit for today; try again tomorrow");
    const hourAgo = t.getTime() - 3_600_000;
    if (!team && all.filter((p) => p.visitor === visitor && Date.parse(p.createdAt) > hourAgo).length >= hourlyPerVisitor) {
      throw new HiggsfieldError("slow_down", `up to ${hourlyPerVisitor} rounds an hour; pick one of these or try again later`);
    }

    const id = randomUUID();
    const person = { name: "The character", look: text };
    const preview = { id, look: text, world: clean(world, 40), visitor, createdAt: t.toISOString(), options: [] };
    // All three styles are submitted at once, so the round takes as long as the slowest image, not the sum.
    const sent = await Promise.allSettled(STYLES.map((style) =>
      submit(imageModel, { prompt: keyArtPrompt(person, preview.world, style), quality: "high", resolution: previewRes, aspect_ratio: "16:9", enhance_prompt: false, moderation: "auto" }, `${id}-${style}`, opts)
        .then((job) => (ledger?.charge(job, { image: true }), job))));
    sent.forEach((r, i) => {
      if (r.status === "rejected" && r.reason instanceof HiggsfieldError && r.reason.code === "not_configured") throw r.reason;
      preview.options.push(r.status === "fulfilled" ? { style: STYLES[i], state: "pending", job: r.value } : { style: STYLES[i], state: "failed" });
    });
    if (preview.options.every((o) => o.state === "failed")) throw new HiggsfieldError("submit_rejected", "the art service turned the request down");
    previews.set(id, preview);
    await onChange();
    return view(preview);
  }

  /** Check the unfinished options once. */
  async function get(id) {
    const p = previews.get(id);
    if (!p) return undefined;
    let changed = false;
    // Check every unfinished option at the same time.
    const open = p.options.filter((o) => o.state === "pending");
    const results = await Promise.all(open.map((o) => status(o.job, opts).catch(() => null)));
    open.forEach((o, i) => {
      const r = results[i];
      if (!r || waiting(r.status)) return;
      if (r.status === "completed" && r.url) Object.assign(o, { state: "done", url: r.url });
      else o.state = "failed";
      if (r.status === "failed" || r.status === "canceled") ledger?.refund(o.job);
      changed = true;
    });
    if (changed) await onChange();
    return view(p);
  }

  /** The finished image the creator chose, with the description it was drawn from. Null if it is not ready. */
  function pick(id, style) {
    const o = previews.get(id)?.options.find((x) => x.style === style && x.state === "done");
    return o ? { url: o.url, look: previews.get(id).look, direction: style } : null;
  }

  return { create, get, pick, configured, settings: { dailyCap, hourlyPerVisitor } };
}
