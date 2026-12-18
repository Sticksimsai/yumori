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
export const TERMINAL = new Set(["completed", "failed", "nsfw", "canceled"]);

export class HiggsfieldError extends Error {
  constructor(code, detail) {
    super(detail ? `${code}: ${detail}` : code);
    this.code = code;
  }
}

export function credentials(env = process.env) {
  const id = env.HF_API_KEY_ID;
  const secret = env.HF_API_KEY_SECRET;
  if (!id || !secret) throw new HiggsfieldError("not_configured", "set HF_API_KEY_ID and HF_API_KEY_SECRET");
  return `Key ${id}:${secret}`;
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
