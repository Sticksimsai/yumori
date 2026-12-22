import { api, type Post } from "./data";
import { API } from "./remote";

const slug = (v?: string) => (v ?? "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
/** yumori-kurayami-the-last-toll.mp4. The service names its own files the same way. */
export const fileName = (charId: string, title?: string, extra?: string) => `${["yumori", slug(api.character(charId)?.name ?? charId), slug(title), extra].filter(Boolean).join("-")}.mp4`;

/** Link attributes that save a post's video under a clear name. The site's own files are saved directly, the rest come from the service. */
export function saveAs(id: string, video: string, name: string, clean = false) {
  return video.startsWith("/") ? { href: video, download: name } : { href: `${API}/download/${encodeURIComponent(id)}.mp4${clean ? "?clean=1" : ""}`, download: name };
}
export const savePost = (p: Post, video: string) => saveAs(p.id, video, fileName(p.charId, p.title?.en || [p.beat, p.ep && `ep ${p.ep}`].filter(Boolean).join(" ") || p.id.slice(0, 8)));
