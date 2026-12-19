# Yumori 夢森

Anime launchpad. Every coin is a character, every character is a world, and
worlds cross into each other as their coins grow.

## Status

Two parts:

- **The site** (this folder): static, on Render. Shows the example cast, and any
  character that has launched.
- **The service** (`server/`): builds and checks launches, and runs scene
  generation. See `server/README.md`.

The example cast (six characters) is marked **Yumori Originals** everywhere. They have no
coin and no market data; they post talk, stills and scenes to show what a
launched character gets.

Launches are wired end to end but switched off until the service has the
treasury wallet and an RPC (every coin is a plain SOL coin). **No launch has been
run on mainnet yet.** Until then the launch form shows a preview only.

Not built: trading inside the site (the Trade button opens Pump.fun), milestone
triggers for new scenes, and copying finished media to our own storage.

## Where things live

- `src/lib/data.ts`: the example cast and the `api` object screens read through
- `src/lib/remote.ts`: fetches launched characters and config from the service (`VITE_API_URL`)
- `src/lib/wallet.ts`: wallet connect and signing for launches
- `server/`: the launch and scene service
- `src/components/ui.tsx`: shell (sidebar, rail, mobile nav), logo, shared pieces
- `src/routes/`: one file per screen
- `src/styles.css`: colours, type and layout

## Example media

`public/cast/` holds, per character: `<id>.jpg` (key art), `<id>-avatar.jpg`,
`<id>-manga.jpg` (black and white manga page) and `<id>.mp4` (cut scene).

Recipe: stills from Higgsfield, then Happy Wan at 720p for 10 seconds with two
image references (the manga page and the colour key art) and a four-shot prompt
that follows the page panel by panel. Videos are re-encoded with ffmpeg (H.264,
CRF 25, faststart).

## Run

```
npm install
npm run dev
```

`npm run build` type-checks and writes the static site to `dist`.

## Deploy

`render.yaml` describes a Render static site with a rewrite to `index.html`
so deep links such as `/c/arashi` work.
