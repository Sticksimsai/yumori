# Yumori service

One small Node service that does the two things the browser must not:

1. **Launches.** Builds the Pump.fun transactions for a new character coin
   (paired with `$YUMORI`, 1% creator fee, all of it routed to the treasury
   wallet and locked), and checks the result on chain before listing the
   character. The creator's wallet signs; this service holds no key that can
   move anyone's funds.
2. **Scenes.** Holds the Higgsfield API key and runs key art → manga page →
   Happy Wan scene, then posts the result.

## What has and has not been tested

- `npm run test:server` passes. It uses a fake Higgsfield and a fake chain, and
  it builds the real Pump.fun instructions offline.
- **Nothing here has been run on mainnet or against the live Higgsfield API.**
  The on-chain steps follow the launch flow that already runs in CLOUT, but the
  first real launch is the first real test. Do one small launch yourself before
  announcing.

## Launches go live when these are set

| Name | What it is |
|---|---|
| `YUMORI_MINT` | The `$YUMORI` contract address. Every character coin is paired with it. |
| `TREASURY_WALLET` | Public address that receives the 1% fee. It pays for Higgsfield. |
| `SOLANA_RPC_URL` or `HELIUS_API_KEY` | A mainnet RPC. |
| `PUBLIC_API_URL` | This service's own https URL (used in token metadata). |

Until all four are set, `/v1/state` reports `launch.live: false` with what is
missing, and the site shows "Launches open when $YUMORI is live".

## Scenes run when these are set

| Name | Default | What it does |
|---|---|---|
| `HF_API_KEY_ID`, `HF_API_KEY_SECRET` | none | Higgsfield API key. Without them no scene is ever ordered. |
| `SCENE_RESOLUTION` | `1080p` | `480p`, `720p` or `1080p`. |
| `SCENE_SECONDS` | `10` | 2 to 45. |
| `DAILY_SCENE_CAP` | `20` | Hard stop on scenes started per UTC day, launches and autoposts together. |
| `DAILY_PREVIEW_CAP` | `40` | Launch-studio preview rounds per UTC day. One round is three stills. |
| `PREVIEWS_PER_HOUR` | `3` | Preview rounds one visitor (by IP) may start per hour. |
| `AUTOPOST_HOURS` | off | If set, the example cast posts a new scene every N hours (see `stories.mjs`). |
| `HF_IMAGE_MODEL` | `marketing-studio/image` | Stills model for key art and manga pages. |

## Other settings

| Name | Default | What it does |
|---|---|---|
| `DATABASE_URL` | none | Postgres. **Without it, launched characters and posts are lost on restart.** |
| `ADMIN_TOKEN` | none | Needed for the admin endpoints. At least 24 characters. |
| `PUBLIC_SITE_URL` | `https://yumori.onrender.com` | The site; key art for the example cast is fetched from here. |
| `ALLOWED_ORIGIN` | the site URL | CORS origin. |

## Endpoints

- `GET /health`, `GET /v1/state`
- `POST /v1/preview`, `GET /v1/preview/:id` → the launch studio: one description drawn in three styles
- `POST /v1/launch/prepare` → transactions for the wallet to sign
- `POST /v1/launch/confirm` → reads the chain; lists the character only on an exact match
- `GET /v1/token-metadata/:id.json` → what Pump.fun shows for the coin
- `GET /v1/scenes`, `GET /v1/scenes/:id`
- `POST /v1/scenes`, `POST /v1/autopost/tick` → admin (`Authorization: Bearer <ADMIN_TOKEN>`)

## Guards

- The create transaction is simulated before it is handed out.
- The mint's secret key signs once in memory and is never stored.
- A character is listed only if the chain shows: paired with `$YUMORI`, fee
  exactly 1%, fee route = treasury 100%, route locked.
- If the coin was created but the fee route was not sent, the only path
  offered is to finish that route, never to create a second coin.
- Three launch attempts per wallet per ten minutes.
- Scene jobs use idempotency keys; input is validated before anything is
  billed; a failed step stops before the video is ordered; a daily cap applies.

## Known gaps

- **Previews are spent before any coin exists.** Anyone can start a round without a wallet; the per-visitor and daily caps are the only guard, and an IP limit is easy to dodge. Keep `DAILY_PREVIEW_CAP` at a number you are happy to lose every day.
- The chosen preview becomes the coin's image, and it is a Higgsfield URL.

- **Opening scenes are a spend risk.** Each confirmed launch orders about $2 of
  generation, and creating a coin is cheap, so the daily cap is the only thing
  between a spammer and the Higgsfield balance. Consider a launch fee.
- Finished media are Higgsfield URLs. Copy them to our own storage before relying on them.
- No trading inside the site; the Trade button links to the coin on Pump.fun.
- No milestone trigger yet: new scenes come from the autoposter or the admin endpoint.
- The treasury is an ordinary wallet. Converting its `$YUMORI` into Higgsfield API balance is manual.
