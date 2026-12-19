# Yumori Studio

Run `node server/studio.mjs` with Node 22 or newer. Open http://127.0.0.1:4175 in Chrome. The standalone editor uses the existing Yumori Originals and has no wallet or launch dependency. The static site also includes the planning interface at /studio/index.html.

## Making a scene

Select a shot, replace the prompt and choose a reference using the thumbnail. You can start with text alone in Image mode, then switch to Video after generation. Image generation sets the resulting frame as the shot reference. Change the style, camera or voice direction and review the assembled prompt with Generate. The planning preview simulates camera moves over stills. Actual lens, lighting, style and dialogue are model instructions.

Templates append shots. Duplicate a shot to carry its reference forward. Use the arrow buttons to reorder. Play previews the sequence. Voice samples depend on installed device voices. Uploaded narration plays with each shot and mixes with video sound on WebM export. Speech previews are excluded. Export runs in real time and requires same-origin or CORS-enabled media.

The browser stores one storyboard locally. Large audio files may exceed its quota. JSON is an export snapshot only. Download generated assets before provider URLs expire.

## Optional generation

Set HF_API_KEY_ID and HF_API_KEY_SECRET in the local server environment. Set PUBLIC_SITE_URL to a public HTTPS deployment serving /cast/ for the example references. The default is https://yumori.onrender.com. The studio uses the repository's Higgsfield adapter. Confirming submits one paid job. Keep the server running while jobs are active. Job IDs are held in memory. After a refresh, use Check status.

Keep this server on loopback. A hosted generation service needs account isolation, credit limits, durable job records and media storage. The static editor never receives provider credentials.

Run offline tests with `node --test server/studio.test.mjs`.
