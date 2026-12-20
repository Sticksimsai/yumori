# Weekly showdown episodes

One 45-second Anime Studio clip per episode that plays like a whole movie scene, then posted with
`node scripts/post-episode.mjs episode.json` (logo intro, title card, English subtitles, pinned on the feed).

## Before writing
- Read the character's real story from `/v1/state`: `arcs.<id>` (bible, traits, log, rivals, bonds) and their posts.
  Look at the season's page images as ideas for places, props and looks; do not copy them shot for shot.
- The episode must use that story: the rival they actually lost to, the wound, the vow or object from the "change" beat,
  and their closest bond (highest in `bonds`) in the fight doing something that matters.
- References: the character's current `look` image and the partner's look, as Anime Studio `image_references`.
  Describe the rival in words if no single-person image exists. Never use a mirror shot or a two-person image.

## House style: Ballista
Every showdown is cut in the Ballista style (the Kling 4.5 "Ballista" clip by Skye Freeman is the reference):
- One continuous, escalating move. The camera never stops, and each shot is born from the one before: a blast
  becomes the next shot's light, a dash becomes a leap, a beam becomes the sky.
- The scale only climbs: from close and grounded to vast (street, city, sky, orbit, or the equivalent).
- One dominant colour pair for the whole clip, glowing effects on near-black (amber on black for Ballista;
  use the character's own pair, e.g. electric blue for Baek, crimson and gold for Kurayami).
- Heavy painterly ink, hard shadows, speed lines and debris; stark black-and-white impact frames at the peaks.
- Almost no talking: score and impact sound carry it, one short Japanese line at most, never a static dialogue pause.
- A memory, if any, enters and leaves through an effect (smoke, light, a shockwave), never a hard cold cut.

## Directing (what the best clips do)
- One simple goal the viewer gets in two seconds.
- The rival has a rule (eats lightning, bottles fire). The hero's first attack fails against it, the hero notices
  something, and the counter exploits it.
- One continuous move: every shot leaves in motion and the next picks it up. Scale only escalates.
- Huge wides cut against extreme macro inserts (eye, hand, crack, a charm).
- Faces act: big readable expressions and reactions, not blank poses.
- One colour scheme for the whole clip.
- A memory cut needs a trigger in the present, a match cut in (same shape or motion), the same object inside the
  memory, and a return on that object as colour comes back. Never a cold cut.
- End on the cost and a callback to something planted in the first shot.
- One short Japanese line at most; music, sound effects and a silence beat on the decisive hit.

## Settings
Anime Studio (`animation_studio_video`), style Dark Sakuga (`darksak`), direction `fight`, 45 s, 1080p, 24 fps,
sound on, Japanese. 9 numbered shots of about 5 s. About 112.5 credits.
