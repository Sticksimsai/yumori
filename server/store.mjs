// State for the scene service: characters that launched, their launches,
// scenes and posts. With DATABASE_URL it is kept in one Postgres row and
// survives restarts; without it everything lives in memory only.

export async function createStore(env = process.env) {
  const state = { characters: new Map(), launches: new Map(), scenes: new Map(), previews: new Map(), posts: [], meta: {} };
  let write = async () => {};

  if (env.DATABASE_URL) {
    const { default: pg } = await import("pg");
    const external = /\.render\.com/.test(env.DATABASE_URL);
    const pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 3, ssl: external ? { rejectUnauthorized: false } : undefined });
    await pool.query("CREATE TABLE IF NOT EXISTS yumori_state (key text PRIMARY KEY, value jsonb NOT NULL)");
    const saved = (await pool.query("SELECT value FROM yumori_state WHERE key = 'state'")).rows[0]?.value;
    if (saved) {
      for (const k of ["characters", "launches", "scenes", "previews"]) state[k] = new Map(Object.entries(saved[k] ?? {}));
      state.posts = saved.posts ?? [];
      state.meta = saved.meta ?? {};
    }
    write = (json) => pool.query("INSERT INTO yumori_state (key, value) VALUES ('state', $1) ON CONFLICT (key) DO UPDATE SET value = $1", [json]);
  }

  // Saves run one after another so a slow write is never overtaken by an older snapshot.
  let queue = Promise.resolve();
  function save() {
    const json = JSON.stringify({
      characters: Object.fromEntries(state.characters),
      launches: Object.fromEntries(state.launches),
      scenes: Object.fromEntries(state.scenes),
      previews: Object.fromEntries(state.previews),
      posts: state.posts,
      meta: state.meta,
    });
    queue = queue.then(() => write(json)).catch((e) => console.error("store_save_failed", e instanceof Error ? e.message : e));
    return queue;
  }

  return { ...state, save, durable: Boolean(env.DATABASE_URL), get posts() { return state.posts; }, get meta() { return state.meta; } };
}
