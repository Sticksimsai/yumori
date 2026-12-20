import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { loadEpisodes, withEpisodes } from "./episodes.mjs";

test("episodes load newest first, skip incomplete entries and survive a missing file", () => {
  const dir = mkdtempSync(join(tmpdir(), "eps-"));
  const f = join(dir, "e.json");
  writeFileSync(f, JSON.stringify([
    { id: "a", charId: "x", at: "2026-12-01T00:00:00Z", video: "/a.mp4" },
    { id: "b", charId: "x", at: "2026-12-08T00:00:00Z", video: "/b.mp4" },
    { id: "c", charId: "x", at: "2026-12-09T00:00:00Z" },
  ]));
  assert.deepEqual(loadEpisodes(pathToFileURL(f)).map((e) => e.id), ["b", "a"]);
  assert.deepEqual(loadEpisodes(pathToFileURL(join(dir, "none.json"))), []);
});

test("episodes join the feed by time as highlighted episode posts", () => {
  const posts = [{ id: "p2", at: "2026-12-10T00:00:00Z" }, { id: "p1", at: "2026-12-05T00:00:00Z" }];
  const out = withEpisodes(posts, [{ id: "e", charId: "x", at: "2026-12-07T00:00:00Z", video: "/e.mp4" }]);
  assert.deepEqual(out.map((p) => p.id), ["p2", "e", "p1"]);
  assert.equal(out[1].beat, "episode");
  assert.equal(out[1].highlight, true);
  assert.equal(withEpisodes(posts, []), posts);
});
