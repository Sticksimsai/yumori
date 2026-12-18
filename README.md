# Yumori 夢森

Anime launchpad. Every coin is a character, every character is a world, and
worlds cross into each other as their coins grow.

## Status

This is the front end only, running on **sample data**. Nothing here touches a
wallet, a chain or a video model yet.

Working:

- Home feed, Explore (search and filters), Crossovers, character profiles, and the Create character form with live preview
- Animated text logo (CSS only, respects reduced motion)
- Mobile layout with bottom navigation

Not connected yet:

- Wallet connection
- Coin launch on Pump.fun paired to `$YUMORI`
- Buy / sell
- Scene generation (Wan 3.0 on Higgsfield)
- Milestone and crossover unlock logic

The Buy, Sell and Launch buttons say so when pressed. Every screen that shows
invented figures carries a "Sample" tag; keep it until the numbers are real.

## Where things live

- `src/lib/data.ts`: the sample cast and the `api` object. Screens read data only through `api`, so a real backend can replace it without changing the screens.
- `src/components/ui.tsx`: shell (sidebar, rail, mobile nav), logo, shared pieces
- `src/routes/`: one file per screen
- `src/styles.css`: colours, type and layout

## Run

```
npm install
npm run dev
```

`npm run build` type-checks and writes the static site to `dist`.

## Deploy

`render.yaml` describes a Render static site with a rewrite to `index.html`
so deep links such as `/c/arashi` work.
