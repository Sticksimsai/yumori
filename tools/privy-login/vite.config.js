import { defineConfig } from "vite";

// Privy's optional extras (card payments, Solana wallets, Farcaster) are not installed because sign-in with X
// never touches them. Anything missing becomes an empty module.
const missing = { name: "missing-extras", async resolveId(id, from, o) {
  if (!from || id.startsWith(".") || id.startsWith("/") || id.startsWith("\0")) return null;
  const hit = await this.resolve(id, from, { ...o, skipSelf: true }).catch(() => null);
  return hit && !hit.id.includes("__vite-optional-peer-dep") && !hit.external ? hit : { id: `\0missing:${id}`, syntheticNamedExports: true };
}, load: (id) => (id.startsWith("\0missing:") ? "export default {};" : null) };

export default defineConfig({
  plugins: [{ ...missing, enforce: "pre" }],
  define: { "process.env.NODE_ENV": '"production"', global: "globalThis" },
  base: "/vendor/privy/",
  esbuild: { jsx: "automatic", legalComments: "none" },
  build: { outDir: "../../public/vendor/privy", emptyOutDir: true, target: "es2021", modulePreload: false, rollupOptions: { input: "src/login.jsx", preserveEntrySignatures: "strict", onwarn: (w, next) => { if (w.code !== "MODULE_LEVEL_DIRECTIVE" && w.code !== "INVALID_ANNOTATION") next(w); }, output: { format: "es", entryFileNames: "login.js", chunkFileNames: "[name]-[hash].js", assetFileNames: "[name]-[hash][extname]" } } },
});
