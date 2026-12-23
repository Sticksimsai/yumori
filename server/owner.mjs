/**
 * The owner's switches: open or pause the studio, clipping and posting from the site's control page, without a deploy.
 * A switch is kept with the store and wins over the setting it stands for (STUDIO_OPEN, CLIPS_OPEN, PAUSE_UNTIL).
 */
const NEVER = "2099-01-01T00:00:00Z";
const SWITCHES = {
  studio: (env, on) => { env.STUDIO_OPEN = on ? "1" : "0"; },
  clips: (env, on) => { env.CLIPS_OPEN = on ? "1" : "0"; },
  posting: (env, on) => { env.PAUSE_UNTIL = on ? "" : NEVER; },
};

export function createSwitches({ store, env = process.env, log = console }) {
  const kept = () => (store.meta.switches ??= {});
  const apply = () => { for (const [k, v] of Object.entries(kept())) SWITCHES[k]?.(env, v.on); };
  apply();
  async function set(name, on, by) {
    if (!Object.hasOwn(SWITCHES, name) || typeof on !== "boolean") return false;
    kept()[name] = { on, at: new Date().toISOString(), by };
    if (name === "studio" && on) store.meta.studioOpened = true;
    SWITCHES[name](env, on);
    await store.save();
    log.log(JSON.stringify({ event: "switch", name, on }));
    return true;
  }
  return { set, kept };
}

/** Wallets that may use the control page: OWNER_WALLETS, comma separated. None by default. */
export const ownerWallets = (env = process.env) => (env.OWNER_WALLETS ?? "").split(",").map((w) => w.trim()).filter((w) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(w));
