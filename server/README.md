# Yumori scene service

Holds the Higgsfield API key and turns a four-beat brief into an anime scene:
manga page first, then Happy Wan adapts it using the page and each character's
key art as references.

It has **not been run against the live Higgsfield API yet**. The tests use a
fake. The first real call will show whether the stills model id and body are
right (see "Stills model" below).

## Run

```
HF_API_KEY_ID=... HF_API_KEY_SECRET=... ADMIN_TOKEN=<24+ random chars> npm run server
npm run test:server    # no key needed, costs nothing
```

## Settings (environment)

| Name | Default | What it does |
|---|---|---|
| `HF_API_KEY_ID`, `HF_API_KEY_SECRET` | none | Higgsfield API key. Without them every create fails closed. |
| `ADMIN_TOKEN` | none | Required to start a scene. At least 24 characters. |
| `PUBLIC_SITE_URL` | `https://yumori.onrender.com` | Where key art is served from; Higgsfield fetches references from here. |
| `SCENE_RESOLUTION` | `1080p` | `480p`, `720p` or `1080p`. |
| `SCENE_SECONDS` | `10` | 2 to 45. |
| `DAILY_SCENE_CAP` | `20` | Hard stop on scenes started per UTC day. |
| `HF_IMAGE_MODEL` | `marketing-studio/image` | Stills model for the manga page. |
| `ALLOWED_ORIGIN` | the site URL | CORS origin for the read endpoints. |

## Endpoints

- `GET /health`
- `GET /v1/scenes` and `GET /v1/scenes/:id` are public. Reading one scene also moves it forward, so polling drives the pipeline.
- `POST /v1/scenes` needs `Authorization: Bearer <ADMIN_TOKEN>`:

```
{ "cast": ["arashi", "kitsune"],
  "beats": ["wide shot of ...", "close-up of ...", "insert of ...", "low angle as ..."],
  "sound": "wind, creaking timber, a shamisen theme" }
```

## Cost guards

- Two paid jobs per scene, each submitted with an idempotency key, so a retried request never bills twice.
- Input is validated before the first job is submitted.
- A failed or flagged manga page stops the scene; no video is ordered.
- `DAILY_SCENE_CAP` limits scenes per day.

## Known gaps

- Scenes are kept in memory. A restart forgets them (the jobs still finish on Higgsfield). Needs a database before real use.
- Finished videos are Higgsfield URLs. They should be copied to our own storage.
- Nothing calls this from the site yet, and there is no milestone trigger.
- **Stills model:** the body sent to `marketing-studio/image` follows what Clout's backend uses. It may not be the best model for black and white manga pages; set `HF_IMAGE_MODEL` to change it.
