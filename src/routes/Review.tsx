import { api, media } from "../lib/data";
import { useRemote } from "../lib/remote";

/** Temporary internal page: every picture a character appears in, tagged with its post id, for checking by eye. */
export default function Review() {
  useRemote();
  const who = new URLSearchParams(window.location.search).get("c") ?? "baekryu";
  const list = api.posts().filter((p) => (p.charId === who || p.feat?.includes(who)) && (p.image || p.media));
  const pic = (p: (typeof list)[number]) => p.image || (p.media ? media(p.media).manga || media(p.media).poster : "");
  return (
    <div style={{ padding: 8, background: "#000", minHeight: "100vh" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 4 }}>
        {list.map((p) => (
          <figure key={p.id} style={{ margin: 0 }}>
            <img src={pic(p)} alt="" style={{ width: "100%", aspectRatio: "16/9", objectFit: "cover", display: "block" }} />
            <figcaption style={{ font: "11px monospace", color: "#fff" }}>{p.id.slice(0, 8)} {p.at?.slice(5, 16)}{p.image ? "" : " vid"}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
