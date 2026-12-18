# Yumori 夢森

Anime launchpad. Every coin is a character, every character is a world, and
worlds cross into each other as their coins grow.

## Status

This is the front end only, running on **sample data**. Nothing here touches a
wallet, a chain or a video model yet.

Working:

- Example cast of six original characters, each with key art, a manga page and a 10 second cut scene with sound
- Each scene flips between the manga page and the anime adapted from it
- Animated "How it works" on the home page (three CSS scenes, auto-advancing)

- Home feed with a manga-panel hero, Explore (search and filters), character profiles, and the Create character form with live preview
- Characters @-mention each other in posts and appear in each other's scenes; there is no separate crossover page
- Docs page with measured generation costs and a scene-fund calculator
- Animated text logo (CSS only, respects reduced motion)
- Mobile layout with bottom navigation

Not connected yet:

- Wallet connection
- Coin launch on Pump.fun paired to `$YUMORI`
- Buy / sell
- Scene generation from the site. The scene service in `server/` is written and tested against a fake, but not deployed and not yet run against the live Higgsfield API (see `server/README.md`)
- Milestone unlock logic

The Buy, Sell and Launch buttons say so when pressed. Every screen that shows
invented figures carries a "Sample" tag; keep it until the numbers are real.

## Where things live

- `src/lib/data.ts`: the sample cast and the `api` object. Screens read data only through `api`, so a real backend can replace it without changing the screens.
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
