// The spend ledger: every paid call is written down when it is made, and kept with the store, so the
// figure on /stats never drops when old pieces or launch previews are cleared out, and it includes the
// calls the old per-piece estimate missed:
//   - every Higgsfield submit (key art, manga page, still, episode frame, video, launch preview), charged
//     when it is accepted and refunded only if Higgsfield itself reports it failed or was cancelled
//     (a job we stopped waiting for, or one blocked as nsfw, may still have been billed, so it stays);
//   - every Claude call the story writer makes, priced from the token counts Anthropic returns.
// Higgsfield prices come from rates() (overridable in the environment); Claude prices from
// STORY_USD_PER_MTOK_IN / _OUT. SPEND_ADJUST_USD adds a fixed correction, for lining the total up with
// the Higgsfield console.

/** USD per output second of video, by model and resolution; USD per image. */
export function rates(env = process.env) {
  const n = (k, d) => (Number.isFinite(Number(env[k])) && env[k] !== "" && env[k] != null ? Number(env[k]) : d);
  return {
    image: n("COST_IMAGE_USD", 0.08),
    wan: { "480p": n("COST_WAN_480_USD", 0.05), "720p": n("COST_WAN_720_USD", 0.1), "1080p": n("COST_WAN_1080_USD", 0.2) },
    kling: { "480p": n("COST_KLING_480_USD", 0.049), "1080p": n("COST_KLING_1080_USD", 0.197) },
    kling4: { "720p": n("COST_KLING4_720_USD", 0.1257), "1080p": n("COST_KLING4_1080_USD", 0.1879) },
    llmIn: n("STORY_USD_PER_MTOK_IN", 3),
    llmOut: n("STORY_USD_PER_MTOK_OUT", 15),
    adjust: n("SPEND_ADJUST_USD", 0),
  };
}

const round = (x) => Math.round(x * 10000) / 10000;

export function createLedger({ store, env = process.env, now = () => new Date() }) {
  const r = rates(env);
  store.meta.spend ??= { since: now().toISOString(), jobs: {}, days: {}, hours: {}, hfUsd: 0, llmUsd: 0, llmIn: 0, llmOut: 0, llmCalls: 0, images: 0, videoSeconds: 0, refunds: 0 };
  const L = store.meta.spend;

  function add(field, usd, extra = {}) {
    const t = now().toISOString();
    for (const [map, key] of [[L.days, t.slice(0, 10)], [L.hours, t.slice(0, 13)]]) {
      const b = (map[key] ??= { hfUsd: 0, llmUsd: 0, images: 0, videos: 0 });
      b[field] = round(b[field] + usd);
      if (extra.images) b.images += extra.images;
      if (extra.videos) b.videos += extra.videos;
    }
    // Hourly buckets are only needed for the last two days.
    const cut = new Date(now().getTime() - 49 * 3600_000).toISOString().slice(0, 13);
    for (const k of Object.keys(L.hours)) if (k < cut) delete L.hours[k];
  }

  return {
    rates: r,
    /** A Higgsfield job was accepted. `what` is { image: true } or { seconds, model: "wan"|"kling", resolution }. */
    charge(job, what) {
      if (!job || L.jobs[job] != null) return; // the same job (an idempotent retry) is billed once
      const usd = what.image ? r.image : (r[what.model]?.[what.resolution] ?? r[what.model]?.["1080p"] ?? 0) * (what.seconds || 0);
      L.jobs[job] = round(usd);
      // Only recent jobs can still be refunded; keep the last few thousand.
      const ids = Object.keys(L.jobs);
      if (ids.length > 3000) for (const k of ids.slice(0, ids.length - 3000)) delete L.jobs[k];
      L.hfUsd = round(L.hfUsd + usd);
      if (what.image) L.images += 1; else L.videoSeconds += what.seconds || 0;
      add("hfUsd", usd, what.image ? { images: 1 } : { videos: 1 });
    },
    /** Higgsfield reported the job failed or cancelled: it was not billed. */
    refund(job) {
      const usd = L.jobs[job];
      if (!usd) return;
      L.jobs[job] = 0;
      L.hfUsd = round(L.hfUsd - usd);
      L.refunds += 1;
      add("hfUsd", -usd);
    },
    /** One Claude call, from the `usage` block of the response. */
    llm(usage) {
      if (!usage) return;
      const inTok = (usage.input_tokens || 0) + (usage.cache_creation_input_tokens || 0) + (usage.cache_read_input_tokens || 0);
      const outTok = usage.output_tokens || 0;
      const usd = (inTok * r.llmIn + outTok * r.llmOut) / 1e6;
      L.llmIn += inTok; L.llmOut += outTok; L.llmCalls += 1;
      L.llmUsd = round(L.llmUsd + usd);
      add("llmUsd", usd);
    },
    data: () => L,
  };
}
