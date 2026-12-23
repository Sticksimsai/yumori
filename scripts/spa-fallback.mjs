// Static hosts return 404 for client-side routes on a hard refresh unless a
// rewrite rule exists. This copies the built index.html to every known route
// (and to 404.html) so deep links work without one.
import { cpSync, mkdirSync, readFileSync } from "node:fs";

const routes = ["explore", "launch", "docs", "studio", "stats", "alerts", "clip", "control"];
const data = readFileSync("src/lib/data.ts", "utf8");
for (const m of data.matchAll(/^\s*id: "([a-z0-9-]+)", name:/gm)) routes.push(`c/${m[1]}`);

for (const r of routes) {
  mkdirSync(`dist/${r}`, { recursive: true });
  cpSync("dist/index.html", `dist/${r}/index.html`);
}
cpSync("dist/index.html", "dist/404.html");
console.log(`spa-fallback: ${routes.length} routes`);
