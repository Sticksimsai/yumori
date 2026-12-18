// Runs against a fake Higgsfield, so it costs nothing: node --test server/
import test from "node:test";
import assert from "node:assert/strict";
import { createPipeline } from "./pipeline.mjs";

const env = { HF_API_KEY_ID: "id", HF_API_KEY_SECRET: "secret", PUBLIC_SITE_URL: "https://example.test", DAILY_SCENE_CAP: "2" };
const beats = ["wide shot of the ship", "close-up of her eyes", "her hand on the lever", "the ship hits the storm"];

function fakeHiggsfield() {
  const calls = [];
  const jobs = new Map();
  const fetcher = async (url, init = {}) => {
    calls.push({ url, init });
    const json = (body, ok = true) => ({ ok, status: ok ? 200 : 400, json: async () => body });
    if (init.method === "POST") {
      const id = `job${jobs.size + 1}`;
      jobs.set(id, { status: "queued", video: url.includes("happy-wan") });
      return json({ request_id: id, status: "queued" });
    }
    const id = url.split("/").at(-2);
    const job = jobs.get(id);
    if (job.status !== "completed") return json({ status: job.status });
    return json(job.video ? { status: "completed", video: { url: `https://cdn.test/${id}.mp4` } } : { status: "completed", images: [{ url: `https://cdn.test/${id}.png` }] });
  };
  return { fetcher, calls, finish: (id, status = "completed") => (jobs.get(id).status = status) };
}

test("a scene runs manga page then anime, with references in order", async () => {
  const hf = fakeHiggsfield();
  const p = createPipeline({ env, fetcher: hf.fetcher });
  const scene = await p.create({ cast: ["arashi", "kitsune"], beats });
  assert.equal(scene.state, "manga");
  assert.equal(hf.calls[0].init.headers.Authorization, "Key id:secret");
  assert.equal(hf.calls[0].init.headers["Idempotency-Key"], `${scene.id}-manga`);

  assert.equal((await p.advance(scene.id)).state, "manga"); // still queued
  hf.finish("job1");
  const mid = await p.advance(scene.id);
  assert.equal(mid.state, "video");
  const submitScene = hf.calls.find((c) => c.url.endsWith("/alibaba/happy-wan/reference-to-video"));
  const body = JSON.parse(submitScene.init.body);
  assert.deepEqual(body.image_urls, ["https://cdn.test/job1.png", "https://example.test/cast/arashi.jpg", "https://example.test/cast/kitsune.jpg"]);
  assert.equal(body.mode, "omni_reference");
  assert.equal(body.resolution, "1080p");
  assert.match(body.prompt, /@Image2 for Arashi/);
  assert.match(body.prompt, /@Image3 for Kitsune/);

  hf.finish("job2");
  const done = await p.advance(scene.id);
  assert.equal(done.state, "done");
  assert.equal(done.videoUrl, "https://cdn.test/job2.mp4");
});

test("bad input is rejected before anything is billed", async () => {
  const hf = fakeHiggsfield();
  const p = createPipeline({ env, fetcher: hf.fetcher });
  await assert.rejects(p.create({ cast: ["nobody"], beats }), /bad_cast/);
  await assert.rejects(p.create({ cast: ["arashi", "arashi"], beats }), /bad_cast/);
  await assert.rejects(p.create({ cast: ["arashi"], beats: ["only one"] }), /beats/);
  assert.equal(hf.calls.length, 0);
});

test("the daily cap stops a third scene", async () => {
  const hf = fakeHiggsfield();
  const p = createPipeline({ env, fetcher: hf.fetcher });
  await p.create({ cast: ["oni"], beats });
  await p.create({ cast: ["tsuki"], beats });
  await assert.rejects(p.create({ cast: ["kujira"], beats }), /daily_cap/);
});

test("a failed job marks the scene failed and submits nothing more", async () => {
  const hf = fakeHiggsfield();
  const p = createPipeline({ env, fetcher: hf.fetcher });
  const scene = await p.create({ cast: ["tetsu"], beats });
  hf.finish("job1", "nsfw");
  const out = await p.advance(scene.id);
  assert.equal(out.state, "failed");
  assert.equal(hf.calls.filter((c) => c.init.method === "POST").length, 1);
});

test("missing keys fail closed", async () => {
  const p = createPipeline({ env: {}, fetcher: fakeHiggsfield().fetcher });
  await assert.rejects(p.create({ cast: ["arashi"], beats }), /not_configured/);
});
