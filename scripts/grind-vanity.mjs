// Grind vanity mint keys on a fast machine and print them for VANITY_KEYS (Render env, comma separated).
//   node scripts/grind-vanity.mjs [count=3] [suffix=mori] [--loose]
// Uses every CPU core. The printed values are secret keys: paste them into Render yourself, nowhere else.
import os from "node:os";
import { Worker } from "node:worker_threads";
import bs58 from "bs58";
import { Keypair } from "@solana/web3.js";
import { expectedTries, suffixVariants } from "../server/vanity.mjs";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const count = Number(args[0] ?? 3), suffix = args[1] ?? "mori", loose = process.argv.includes("--loose");
const variants = suffixVariants(suffix, loose);
const cores = os.availableParallelism?.() ?? os.cpus().length;
console.error(`grinding ${count} × …${suffix}${loose ? " (any case)" : ""} on ${cores} cores, ~${Math.round(expectedTries(variants)).toLocaleString()} tries each`);
const found = [];
const workers = Array.from({ length: cores }, () => new Worker(new URL("../server/vanity.mjs", import.meta.url), { workerData: { vanity: true, variants } }));
for (const w of workers) w.on("message", (secret) => {
  if (found.length >= count) return;
  found.push(secret);
  console.error(`${found.length}/${count}  ${Keypair.fromSecretKey(bs58.decode(secret)).publicKey.toBase58()}`);
  if (found.length === count) {
    console.log(found.join(","));
    workers.forEach((x) => x.terminate());
  }
});
