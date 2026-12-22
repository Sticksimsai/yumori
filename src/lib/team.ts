import { API, ApiError, post } from "./remote";
import { connectedWallet, signMessage } from "./wallet";

const KEY = "yumori.team.";
const saved = (w?: string) => { try { return w ? localStorage.getItem(KEY + w) : null; } catch { return null; } };

async function send<T>(path: string, body: unknown, token: string | null): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(json.error ?? `http_${res.status}`, json.detail);
  return json as T;
}

/** A normal POST. If it is told to slow down and the connected wallet is a team wallet, sign once and carry on. */
export async function postTeam<T>(path: string, body: unknown): Promise<T> {
  const wallet = connectedWallet()?.address;
  try {
    return await send<T>(path, body, saved(wallet));
  } catch (e) {
    if (!wallet || !(e instanceof ApiError) || e.code !== "slow_down") throw e;
    const { message } = await post<{ message: string | null }>("/v1/team/message", { wallet });
    if (!message) throw e;
    const signature = await signMessage(message);
    const { token } = await post<{ token: string }>("/v1/team/session", { wallet, message, signature });
    try { localStorage.setItem(KEY + wallet, token); } catch { /* private mode */ }
    return send<T>(path, body, token);
  }
}
