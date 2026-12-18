// Yumori scene service. Holds the Higgsfield key and runs the manga -> anime
// pipeline. Creating a scene costs money, so it needs the admin token.
//
//   GET  /health
//   GET  /v1/scenes            list scenes (public)
//   GET  /v1/scenes/:id        status; also moves the scene forward (public)
//   POST /v1/scenes            start a scene (admin)   { cast: ["arashi","kitsune"], beats: [4 strings], sound?: string }

import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { HiggsfieldError } from "./higgsfield.mjs";
import { createPipeline } from "./pipeline.mjs";

const env = process.env;
const pipeline = createPipeline({ env });
const origin = env.ALLOWED_ORIGIN || pipeline.settings.site;

function isAdmin(req) {
  const want = env.ADMIN_TOKEN;
  const got = (req.headers.authorization || "").replace(/^Bearer /, "");
  if (!want || want.length < 24 || got.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

function send(res, code, body) {
  res.writeHead(code, { "content-type": "application/json", "access-control-allow-origin": origin, vary: "Origin" });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 16_384) throw new HiggsfieldError("too_large");
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  } catch {
    throw new HiggsfieldError("bad_json");
  }
}

const STATUS = { not_configured: 503, daily_cap: 429, bad_cast: 400, bad_json: 400, too_large: 413 };

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (req.method === "GET" && url.pathname === "/health") return send(res, 200, { ok: true, ...pipeline.settings });
    if (req.method === "GET" && url.pathname === "/v1/scenes") return send(res, 200, { scenes: pipeline.list() });
    const one = url.pathname.match(/^\/v1\/scenes\/([0-9a-f-]{36})$/);
    if (req.method === "GET" && one) {
      const scene = await pipeline.advance(one[1]);
      return scene ? send(res, 200, scene) : send(res, 404, { error: "not_found" });
    }
    if (req.method === "POST" && url.pathname === "/v1/scenes") {
      if (!isAdmin(req)) return send(res, 401, { error: "unauthorized" });
      return send(res, 202, await pipeline.create(await readBody(req)));
    }
    return send(res, 404, { error: "not_found" });
  } catch (e) {
    const code = e instanceof HiggsfieldError ? e.code : "internal";
    const http = STATUS[code] ?? (e instanceof HiggsfieldError ? 502 : e instanceof Error && /beats/.test(e.message) ? 400 : 500);
    if (http >= 500) console.error(e);
    return send(res, http, { error: code, detail: http < 500 && e instanceof Error ? e.message : undefined });
  }
}).listen(Number(env.PORT) || 8787, () => console.log(`yumori scene service on :${Number(env.PORT) || 8787}`));
