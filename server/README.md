# Yumori service

One small Node service that does the two things the browser must not:

1. **Launches.** Builds the Pump.fun transactions for a new character coin
   (a plain SOL coin with an optional dev buy of up to 10 SOL in the create
   transaction; all of its pump.fun creator fees routed to the treasury
   wallet and locked), and checks the result on chain before listing the
   character. The creator's wallet signs; this service holds no key that can
   move anyone's funds.
2. **Story.** Holds the Higgsfield API key and develops each character
   through an eight-beat arc (`story.mjs`). Every beat is a different kind of
   piece: an action scene, a still, a two-hander with another character, a
   sepia flashback, a manga page with no video, a daylight montage, a change
   to their design that later pieces are drawn with, and a long-take finale.
   The pipeline (`pipeline.mjs`) makes scenes, stills and manga pages.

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
| `TREASURY_WALLET` | Public address that receives every coin's creator fees. It pays for Higgsfield. |
| `SOLANA_RPC_URL` or `HELIUS_API_KEY` | A mainnet RPC. |
| `PUBLIC_API_URL` | This service's own https URL (used in token metadata). |

Until all three are set, `/v1/state` reports `launch.live: false` with what is
missing, and the site shows "Launches open soon".

## Scenes run when these are set

| Name | Default | What it does |
|---|---|---|
| `HF_API_KEY_ID`, `HF_API_KEY_SECRET` | none | Higgsfield API key. Without them no scene is ever ordered. |
| `SCENE_RESOLUTION` | `1080p` | `480p`, `720p` or `1080p`. |
| `SCENE_SECONDS` | `10` | 2 to 45. |
| `DAILY_SCENE_CAP` | `20` | Hard stop on pieces (scenes, stills, pages) started per UTC day. |
| `DAILY_PREVIEW_CAP` | `40` | Launch-studio preview rounds per UTC day. One round is three stills. |
| `PREVIEWS_PER_HOUR` | `3` | Preview rounds one visitor (by IP) may start per hour. |
| `STORY_HOURS` | off | If set, every N hours one character's story moves on by one beat: whoever has waited longest, launched characters before the example cast. (`AUTOPOST_HOURS` still works.) |
| `ANTHROPIC_API_KEY` | none | Optional. With it, each beat is written for that character from their sheet and history; without it, built-in templates are used. |
| `STORY_MODEL` | `claude-haiku-5-5` | Model used for that writing. |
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
- `POST /v1/scenes` → admin: order one piece by hand
- `POST /v1/story/tick` `{ id? }` → admin: move one character's story on now (`Authorization: Bearer <ADMIN_TOKEN>`)

## Guards

- The create transaction is simulated before it is handed out.
- The mint's secret key signs once in memory and is never stored.
- A character is listed only if the chain shows: a SOL coin, fee route =
  treasury 100%, route locked. The creator fee rate is pump.fun's own.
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
- No milestone trigger yet: beats come from the timer or the admin endpoint, not from trading.
- Without `ANTHROPIC_API_KEY`, two characters at the same beat get similar episodes with their own names and worlds filled in.
- A piece that has not finished after an hour is marked failed. A beat that fails twice is skipped.
- The treasury is an ordinary wallet. Converting its SOL into Higgsfield API balance is manual.

## Yumori Studio (preview, branch `studio`)

A pay-per-shot anime director at `/studio` (not linked from the nav). See `server/studio.mjs` for the full API.

- Sign-in: the wallet signs a one-time message; the API returns a bearer token.
- Funds: USDC on Solana sent to `TREASURY_WALLET` (or `STUDIO_TREASURY`). The API reads the confirmed transaction's token balance changes and credits what actually moved.
- Shots: storyboard frame (image) then the anime shot (Happy Wan), priced up front, refunded automatically if they fail.
- Scenes: shots cut together with transitions; exported to one MP4 with ffmpeg (`ffmpeg-static`).

Pricing env (USD): `STUDIO_USD_PER_SECOND` (0.20 at 720p), `STUDIO_480P_MULT` (0.5), `STUDIO_1080P_MULT` (2), `STUDIO_FRAME_USD` (0.05), `STUDIO_VOICE_USD` (0.10), `STUDIO_MIN_DEPOSIT_USD` (5), `STUDIO_MAX_DEPOSIT_USD` (500), `STUDIO_MAX_ACTIVE` (3 shots at once per wallet).

Preview isolation: `LAUNCH_DISABLED=1` turns launches off; `STUDIO_DATABASE_URL` keeps studio data in Postgres while the rest stays in memory; `STORY_HOURS=0` stops the autoposter.
Test credit (admin): `POST /v1/studio/admin/grant { wallet, usd }` with `Authorization: Bearer $ADMIN_TOKEN`.
