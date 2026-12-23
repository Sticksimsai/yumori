// Thin client for the Higgsfield API. Requests are asynchronous: submit a job,
// then poll its status until it is terminal.
//
//   POST https://api.higgsfield.ai/<model>            -> { request_id, status }
//   GET  https://api.higgsfield.ai/requests/<id>/status
//        -> { status, images?: [{ url }], video?: { url }, error? }
//
// Auth is "Authorization: Key <id>:<secret>". Keys live in the environment and
// never reach the browser.

const BASE = "https://api.higgsfield.ai";
export const SCENE_MODEL = "alibaba/happy-wan/reference-to-video";
/** Long episodes: Kling 4.5 animates a whole day from one opening frame, with native Japanese audio. */
export const EPISODE_MODEL = "kling-video/v4.5-preview/image-to-video";
/** Short clips: Kling 4.0 from one picture per character (4.5 has no such endpoint yet; HF_CLIP_MODEL switches when it does). */
export const CLIP_MODEL = "kling-video/v4.0/reference-to-video";
export const TERMINAL = new Set(["completed", "failed", "nsfw", "canceled"]);

export class HiggsfieldError extends Error {
  constructor(code, detail) {
    super(detail ? `${code}: ${detail}` : code);
    this.code = code;
  }
}

/** Strip what a dashboard paste tends to carry along: spaces, newlines, quotes, a "Key " prefix. */
const tidy = (v) => String(v ?? "").trim().replace(/^["']|["']$/g, "").replace(/^Key\s+/i, "").trim();

/**
 * The "id:secret" pair. Forgiving about how it was pasted: either variable may hold
 * the whole "id:secret" string, and stray whitespace or quotes are removed.
 */
export function keyPair(env = process.env) {
  let id = tidy(env.HF_API_KEY_ID);
  let secret = tidy(env.HF_API_KEY_SECRET);
  if (id.includes(":") && (!secret || secret === id)) [id, secret] = id.split(/:(.*)/s);
  else if (!id && secret.includes(":")) [id, secret] = secret.split(/:(.*)/s);
  else if (secret.startsWith(`${id}:`)) secret = secret.slice(id.length + 1);
  return { id: tidy(id), secret: tidy(secret) };
}

export function credentials(env = process.env) {
  const { id, secret } = keyPair(env);
  if (!id || !secret) throw new HiggsfieldError("not_configured", "set HF_API_KEY_ID and HF_API_KEY_SECRET");
  return `Key ${id}:${secret}`;
}

/**
 * Check the key without spending anything: ask for the status of a request that does not exist.
 * 401/403 means the key is refused; any other answer (usually 404) means it was accepted.
 */
export async function checkKey({ fetcher = fetch, env = process.env } = {}) {
  let auth;
  try { auth = credentials(env); } catch { return { ok: false, reason: "not_configured" }; }
  const { id } = keyPair(env);
  const hint = { idLength: id.length, idStart: id.slice(0, 4) };
  try {
    const res = await fetcher(`${BASE}/requests/00000000-0000-4000-8000-000000000000/status`, {
      headers: { Authorization: auth }, redirect: "error", signal: AbortSignal.timeout(15_000),
    });
    if (res.status === 401 || res.status === 403) return { ok: false, reason: `refused_${res.status}`, ...hint };
    return { ok: true, status: res.status, ...hint };
  } catch (e) {
    return { ok: false, reason: `unreachable: ${e.message}`.slice(0, 120), ...hint };
  }
}

async function readJson(res) {
  try {
    return await res.json();
  } catch {
    throw new HiggsfieldError("unreadable_response", `HTTP ${res.status}`);
  }
}

/** Submit a generation. `idempotencyKey` makes a retried submit safe: the same key never bills twice. */
export async function submit(model, body, idempotencyKey, { fetcher = fetch, env = process.env } = {}) {
  if (!/^[a-z0-9][a-z0-9./-]*$/.test(model)) throw new HiggsfieldError("bad_model", model);
  const res = await fetcher(`${BASE}/${model}`, {
    method: "POST",
    redirect: "error",
    headers: { Authorization: credentials(env), "content-type": "application/json", "Idempotency-Key": idempotencyKey },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });
  const json = await readJson(res);
  if (!res.ok) throw new HiggsfieldError("submit_rejected", `HTTP ${res.status} ${JSON.stringify(json).slice(0, 300)}`);
  if (typeof json.request_id !== "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(json.request_id)) {
    throw new HiggsfieldError("bad_receipt");
  }
  return json.request_id;
}

/** One status check. Returns { status, url?, error? }; `url` is set once the job completed. */
export async function status(requestId, { fetcher = fetch, env = process.env } = {}) {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(requestId)) throw new HiggsfieldError("bad_request_id");
  const res = await fetcher(`${BASE}/requests/${requestId}/status`, {
    redirect: "error",
    headers: { Authorization: credentials(env) },
    signal: AbortSignal.timeout(30_000),
  });
  const json = await readJson(res);
  if (!res.ok) throw new HiggsfieldError("status_rejected", `HTTP ${res.status}`);
  const url = json.video?.url ?? json.images?.[0]?.url;
  return { status: json.status, url: json.status === "completed" ? url : undefined, error: json.error ?? undefined };
}
