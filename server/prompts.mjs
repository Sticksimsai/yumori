// How Yumori content is drawn. A piece is a list of shots plus a "format": the
// film grammar it is cut in. Different story beats use different formats, so a
// character's feed is not the same four-shot action scene every time.

const LINE = "Sharp clean line art, detailed cel shading with hard-edged shadows, high-budget TV anime, never soft watercolour or storybook.";
/**
 * The house look, from the references the studio wants to match: theatrical anime film and game-cutscene
 * quality. Environment and macro inserts, shallow depth of field, real atmosphere, big hand-drawn effects.
 */
/** How the long cuts flow, learned from the best anime clips: one continuous move rather than separate shots. */
const FLOW = "Ballista style: one continuous, escalating move rather than separate shots. The camera never stops; every shot is born from the motion or effect of the one before (a blast becomes the next shot's light, a dash becomes a leap, a beam becomes the sky). The scale only climbs, from close and grounded to vast. One dominant colour pair for the whole piece, glowing effects on near-black. Heavy painterly ink with hard shadows, stark black-and-white impact frames at the peaks, speed lines and debris. Huge wides cut against extreme macro inserts of eyes and hands; no static talking pauses; the last shot echoes the first.";
const NO_TEXT = "No dialogue, no subtitles, no text, no logos, no watermark.";
const NO_TEXT_SPOKEN = "No subtitles, no on-screen text, no logos, no watermark.";

/** Spoken lines for a talking scene: Japanese voice acting, lips in sync. Names come from the cast list. */
function voiceLines(cast, lines = []) {
  const name = (id) => cast.find((c) => c.id === id)?.name ?? id;
  return lines.map((l) => `In shot ${l.shot}, ${name(l.speaker)} speaks in Japanese, mouth moving in sync, natural anime voice acting: \u300c${l.jp}\u300d`).join(" ");
}

/** Film grammar per format: `cut` directs the long pieces (short clips use CLIP_*), then how pages and stills are drawn. */
export const FORMATS = {
  action: {
    shots: [2, 8],
    panels: [4, 4],
    cut: "Four shots with hard cuts: open on an atmospheric environment or macro insert, then the character, an extreme close-up on the eyes as they commit, then full-body action with big effects animation. Fluid sakuga animation, dynamic camera moves, volumetric light. End on an impact frame.",
    page: "Japanese action manga page, sharp diagonal panel borders, heavy inks, screentone shading, speed lines, dramatic cinematic angles",
    still: "dramatic low angle, strong rim light, cinematic colour grade",
  },
  fight: {
    shots: [1, 8],
    panels: [1, 4],
    cut: "A real fight cut like a shonen anime film: a tense stand-off with wind and particles, then fast hard cuts, elemental effects bursting across the frame, impact frames, debris and shockwaves, smear frames, the camera shaking on every hit, one slow-motion beat at the decisive blow. End on a frozen impact frame.",
    page: "shonen fight manga page, explosive diagonal panels, huge impact panel, heavy speed lines, debris, screentone shadows",
    still: "mid-fight impact frame, bodies in full motion, speed lines and smear effects, debris and shockwave in the air, intense expressions, dynamic composition, never posed or resting",
  },
  quiet: {
    shots: [1, 3],
    cut: "Slow and still: long held shots with a gentle camera drift, soft natural light, small gestures, nobody fights. Warm colour, lived-in backgrounds. End on a quiet held frame.",
    page: "quiet slice-of-life manga page, wide calm panels with lots of empty space, fine line work, soft screentone, slow pacing",
    still: "slice-of-life moment, soft natural light, warm colour, lived-in detailed background, relaxed pose, eye-level camera",
  },
  flashback: {
    shots: [1, 8],
    panels: [1, 3],
    cut: "One slow continuous take, treated as a memory: desaturated warm sepia palette, soft bloom, heavy vignette, light film scratches and dust, slightly slowed motion. No cuts. End by fading to white.",
    page: "flashback manga page with rounded black panel borders, soft pencil shading, faded edges, gentle and distant",
    still: "a memory: desaturated warm sepia palette, soft bloom, heavy vignette, light film scratches, quiet wide composition",
  },
  montage: {
    shots: [2, 8],
    panels: [4, 6],
    cut: "A training montage: quick rhythmic cuts showing time passing, each shot at a different time of day, bright daylight colour, effort and repeated failure, ending on one small success.",
    page: "training montage manga page, many small uneven panels showing the same action repeated at different times of day, sweat and motion lines",
    still: "bright daytime training moment, saturated daylight colour, effort and sweat, light comedy",
  },
  duet: {
    shots: [2, 8],
    panels: [3, 4],
    cut: "A two-character scene cut as shot and reverse shot, the camera favouring faces and reactions, almost no action. End with both characters together in one frame.",
    page: "two-character manga page alternating close-ups of each face, with one wide panel of both together, expressive eyes",
    still: "two characters sharing the frame, medium shot, expressive faces, clear staging",
  },
  oneshot: {
    shots: [2, 8],
    panels: [2, 4],
    cut: "One unbroken long take that follows the action without a single cut, the camera whipping around the characters through debris and effects, energy and elements filling the screen, the biggest set piece so far. End on a wide hero frame.",
    page: "one huge double-page-spread manga panel with two small inset panels, extreme foreshortening, heavy speed lines, maximum impact",
    still: "huge dynamic splash-page composition, extreme foreshortening, effects animation, saturated colour",
  },
  setback: {
    shots: [2, 8],
    panels: [3, 5],
    cut: "Heavy and slow: a defeat. Rain or dusk, long shadows, the camera holding at a distance. End on the character alone, small in the frame.",
    page: "manga page about a failure, uneven panels with sharp diagonal borders, lots of solid black, rain streaks, ending on one large silent panel",
    still: "aftermath of a defeat, rain or dusk, the character small and alone in a wide frame, muted colour",
  },
  episode: {
    shots: [6, 9],
    cut: "A full TV anime episode that follows one whole day in order, from first light to deep night, the light and sky changing from shot to shot so time is clearly passing. Real scenes with acting, held reactions and quiet moments between the dialogue, cut like an anime film: atmospheric establishing shots and macro inserts, shot and reverse shot, close-ups on eyes and hands, and at least one moment of real action or effects animation. Each shot flows into the next. End on a held night frame.",
    page: "",
    still: "opening frame of an anime episode, first light, wide cinematic composition with the character clearly on model, painterly detailed background, soft volumetric morning light",
  },
  grand: {
    shots: [6, 9],
    intro: "The climactic battle of a TV anime season arc, a feature-film-quality fight, starting exactly from the opening frame.",
    cut: "A grand showdown that plays like the final battle of an anime arc, in clear acts: a tense standoff with both fighters framed against a huge setting; the opening clash at full speed; the opponent's power overwhelms the hero and the world around them breaks; a low point where the hero is down and the ally steps in; the hero remembers why they fight and their power surges; the decisive final exchange in one sweeping move; the aftermath, quiet, costly, the setting wrecked. Scale keeps rising, every shot hands its motion to the next, sakuga effects animation, impact frames and speed lines, dramatic light, the camera always moving. End on a held wide aftermath frame.",
    page: "",
    still: "opening frame of an anime arc's final battle, two fighters facing off across a vast dramatic setting, storm light, debris in the air, wide cinematic composition, characters clearly on model",
  },
  clip: {
    shots: [1, 1],
    cut: "",
    page: "",
    still: "opening frame of a scene in a hand-drawn TV anime, caught mid-action, wide cinematic composition with the characters clearly on model, heavy painterly ink, one strong light source with bright rim light and deep shadow",
  },
  keyart: {
    shots: [1, 1],
    cut: "",
    page: "",
    still: "key visual, three-quarter view, clear face, strong silhouette, strong rim light, shallow depth of field, subtle film grain",
  },
};

/**
 * Short clips (10 to 15 seconds). A clip is one small complete story, so it gets few shots, each long enough to
 * read, and says who is where and what changes. The mood line is all that differs between beats.
 */
export const clipShots = (seconds) => (seconds > 10 ? [5, 8] : [4, 5]);
const CLIP_MOOD = {
  action: "Bright, confident adventure energy. Real physical action with weight.",
  fight: "A real fight with weight behind every hit, staged so it is always clear who is winning.",
  duet: "Two people in one place, played on their faces and what they do to each other.",
  flashback: "A memory: desaturated warm sepia, soft bloom, heavy vignette, slightly slowed motion.",
  montage: "Hard effort in daylight, played for real.",
  setback: "A defeat. Cold light, long shadows, no music sting to soften it.",
  oneshot: "The biggest fight of the season: large scale, big hand-drawn effects, the camera moving with the fighters.",
  quiet: "Slow, warm and close. Small gestures.",
};
const CLIP_CUT = (n) => `One short complete scene in ${n} clear shot${n > 1 ? "s" : ""}, in one place, in continuous time. Every shot has one clear action. Keep characters recognisable: faces and whole or half bodies in frame, not isolated hands, feet or objects. It is always clear who is where and what they are doing. The last shot stays on the outcome.`;
const CLIP_LOOK = "Theatrical anime film quality: motivated camera, shallow depth of field, volumetric light, richly painted environment, fluid sakuga animation on the key movement.";
/** An opponent who is not in the cast has no picture to copy, so their written look goes into every prompt. */
const opponent = (foe) => [foe?.look && `The opponent, ${foe.name}: ${foe.look} `, ...(foe?.others ?? []).map((o) => `${o.name}: ${o.look} `)].filter(Boolean).join("");

const format = (name) => FORMATS[name] ?? FORMATS.action;

/** Shots are short descriptions, one per panel or camera set-up. How many depends on the format. */
export function checkShots(shots, name = "action") {
  const [min, max] = format(name).shots;
  if (!Array.isArray(shots) || shots.length < min || shots.length > max || shots.some((b) => typeof b !== "string" || !b.trim() || b.length > 300)) {
    throw new Error(`beats must be ${min === max ? min : `${min} to ${max}`} non-empty strings of at most 300 characters`);
  }
  return shots.map((b) => b.trim().replace(/\s+/g, " "));
}

/** A character's description, including anything their story has changed about them. */
export const describe = (c) => `${c.name}: ${c.look}${c.traits?.length ? ` Since earlier episodes they also have: ${[...new Set(c.traits)].join("; ")}.` : ""}`;
const everyone = (cast) => cast.map(describe).join(" ");
/** Said in every image and video prompt, so a character is never drawn twice in the same picture. */
export const headcount = (cast) =>
  cast.length === 1
    ? `${cast[0].name} appears once only: exactly one of them in any frame, never a second copy, twin, reflection-double or past self.`
    : `Exactly ${cast.length} named characters (${cast.map((c) => c.name).join(", ")}), each appearing once in any frame, never duplicated.`;

export function mangaPrompt(cast, shots, name = "action", foe) {
  const b = checkShots(shots, name);
  return (
    `Black and white ${format(name).page}, laid out landscape, no speech bubbles, no text, no sound effect lettering. ` +
    `Original character${cast.length > 1 ? "s, taken from the reference images" : ""}: ${everyone(cast)} ${headcount(cast)} ${opponent(foe)}` +
    b.map((shot, i) => `Panel ${i + 1}: ${shot}`).join(" ")
  );
}

/** The first words of a look: the reference picture carries the rest. */
const brief = (look) => { const cut = look.slice(0, 150); return look.length <= 150 ? look : cut.slice(0, Math.max(cut.lastIndexOf(","), cut.lastIndexOf("."), 60)); };

/**
 * A short clip for Kling reference-to-video, laid out the way it follows best: sound, who is who (picture N is
 * @image_N), one light, then every shot with its own time, camera and action. Kling cuts at the written times.
 */
export function clipPrompt(cast, shots, { cuts, seconds = 10, sound, lines = [], format: name = "action", light, foe, refs = [] } = {}) {
  const b = checkShots(shots, name);
  const even = seconds / b.length;
  const len = cuts?.length === b.length ? cuts : b.map(() => even);
  const who = (p) => { const n = refs.findIndex((r) => r.for === p.name); return `${p.name.toUpperCase()}${n >= 0 ? ` (@image_${n + 1})` : ""}: ${brief(p.look)}`; };
  const upper = (id) => (cast.find((p) => p.id === id)?.name ?? id).toUpperCase();
  let at = 0;
  const timed = b.map((shot, i) => {
    const from = at, to = i === b.length - 1 ? seconds : Math.round((at + len[i]) * 10) / 10;
    at = to;
    return `${i + 1} (${from}-${to}s) ${shot}${lines.filter((l) => l.shot === i + 1).map((l) => ` ${upper(l.speaker)}: \u300c${l.jp}\u300d`).join("")}`;
  });
  return [
    `SOUND. ${(sound || "Scene effects and breathing.").slice(0, 220)}`,
    `${seconds}-second hand-drawn anime film. ${CLIP_MOOD[name] ?? CLIP_MOOD.action}`,
    `CHARACTERS. ${cast.map(who).join(". ")}. Exactly the designs of the reference images. ${[foe?.look && foe, ...(foe?.others ?? [])].filter(Boolean).map((o) => `${o.name.toUpperCase()} (no picture): ${brief(o.look)}. `).join("")}${headcount(cast)} No blood.`,
    `EDITING. ${b.length} shots, hard cuts only, at the written times; each cut picks up the last move from a new angle. No repeats, fades or black frames. No shot stands still for more than a second and a half. ${light ? `${light}.` : ""}`,
    `LOOK. Hand-drawn 2D anime feature film, dramatic and cinematic: sharp ink line, hard-edged cel shadows, one strong light source with bright rim light and deep shadow, bold colour contrast, richly painted detailed backgrounds, weather or particles moving through the air, smears and speed on fast motion, strong readable faces. Never flat, evenly lit or plain grey. No text, subtitles or captions.`,
    `SHOTS.\n${timed.join("\n")}`,
    lines.length ? "TALK. Only the written lines, in Japanese, each by the one named, mouth moving. No subtitles." : "TALK. Nobody speaks.",
  ].join("\n\n");
}

/**
 * `refs` is the list of reference images in the order they are sent, each
 * { url, for }: "page" for the manga page, or a character's name.
 */
export function scenePrompt(cast, shots, sound, name = "action", refs = [], lines = [], foe) {
  const b = checkShots(shots, name);
  const page = refs.findIndex((r) => r.for === "page");
  const designs = refs.map((r, i) => (r.for === "page" ? null : `@Image${i + 1} for ${r.for}'s exact design and palette`)).filter(Boolean).join("; ");
  return (
    (page >= 0
      ? `Adapt the black and white manga page in @Image${page + 1} into a full-colour TV anime sequence. Full-screen anime footage only, never show manga panels or page borders. `
      : "A full-colour TV anime sequence. ") +
    `Use ${designs}. Keep every character on model in every shot. ${everyone(cast)} ${headcount(cast)} ${opponent(foe)}` +
    `${CLIP_CUT(b.length)} ${CLIP_MOOD[name] ?? CLIP_MOOD.action} ${CLIP_LOOK} ` +
    b.map((shot, i) => `${b.length > 1 ? `Shot ${i + 1}, ` : ""}${shot}`).join(" ") +
    (lines.length ? ` ${voiceLines(cast, lines)}` : "") +
    ` ${LINE} Sound: ${(sound || "scene-appropriate effects and score").slice(0, 200)}${lines.length ? ", every spoken line clear and in Japanese" : ""}. ${lines.length ? NO_TEXT_SPOKEN : NO_TEXT}`
  );
}

/**
 * A long Kling episode, animated from its opening frame. Shots get time codes so the day keeps its pace,
 * and every line is spoken aloud in Japanese.
 */
export function episodePrompt(cast, shots, sound, lines = [], seconds = 30, name = "episode", foe) {
  const kind = name === "grand" ? "grand" : "episode";
  const b = checkShots(shots, kind);
  const step = seconds / b.length;
  const t = (x) => `${Math.round(x)}s`;
  return (
    `${FORMATS[kind].intro ?? "A full-colour TV anime episode, starting exactly from the opening frame."} Keep every character on model in every shot, exactly as in the opening frame. ` +
    `${everyone(cast)} ${headcount(cast)} ${opponent(foe)}${FORMATS[kind].cut} Anime film cinematography: atmospheric inserts, shallow depth of field, volumetric light, drifting particles, hand-drawn effects animation. ${FLOW} ` +
    b.map((shot, i) => `Shot ${i + 1} (${t(i * step)}-${t((i + 1) * step)}): ${shot}`).join(" ") +
    (lines.length ? ` ${voiceLines(cast, lines)} All dialogue is spoken aloud in Japanese by Japanese anime voice actors, emotional and natural, lips in sync.` : "") +
    ` ${LINE} Sound: ${(sound || (kind === "grand" ? "impacts, roaring elements and a rising orchestral battle score" : "ambient sound that changes with the time of day and a gentle anime score")).slice(0, 200)}${lines.length ? ", every spoken line clear and in Japanese" : ""}. ${lines.length ? NO_TEXT_SPOKEN : NO_TEXT}`
  );
}

/**
 * A short clip made exactly like the long episodes: Kling 4.5 animates it from one drawn opening frame, so a
 * ten-second scene and a grand showdown look like the same series.
 */
export function filmPrompt(cast, shots, { cuts, seconds = 10, sound, lines = [], format: name = "action", light, foe } = {}) {
  const b = checkShots(shots, name), len = cuts?.length === b.length ? cuts : b.map(() => seconds / b.length);
  let at = 0;
  const timed = b.map((shot, i) => { const from = at, to = i === b.length - 1 ? seconds : Math.round((at + len[i]) * 10) / 10; at = to; return `Shot ${i + 1} (${from}s-${to}s): ${shot}`; });
  const fights = ["fight", "oneshot", "action", "setback"].includes(name);
  return (
    "A scene from a full-colour hand-drawn TV anime, starting exactly from the opening frame and keeping its drawing style, line weight and palette in every shot. Keep every character on model in every shot, exactly as in the opening frame. " +
    `${everyone(cast)} ${headcount(cast)} ${opponent(foe)}${CLIP_MOOD[name] ?? CLIP_MOOD.action} One small complete scene in one place, cut like an anime film. ` +
    "Anime film cinematography: shallow depth of field, volumetric light, drifting particles, hand-drawn effects animation. One dominant colour pair for the whole piece, glowing accents on near-black. Heavy painterly ink with hard shadows. " +
    (fights ? "Every shot is born from the motion or effect of the one before; speed lines, smears and debris on the big moves, a stark black-and-white impact frame at the peak. " : "Limited animation on faces, the way real TV anime does it: held expressions with only hair, cloth and light moving, then one fluid key movement. ") +
    (light ? `${light.replace(/\.$/, "")}. ` : "") + timed.join(" ") +
    (lines.length ? ` ${voiceLines(cast, lines)} All dialogue is spoken aloud in Japanese by Japanese anime voice actors, emotional and natural, lips in sync.` : "") +
    ` ${LINE} Never glossy, airbrushed, photoreal or 3D-looking skin, hair or metal. Sound: ${(sound || "scene-appropriate effects and score").slice(0, 200)}${lines.length ? ", every spoken line clear and in Japanese" : ""}. ${lines.length ? NO_TEXT_SPOKEN : NO_TEXT}`
  );
}

/** The opening frame of a short clip. Everyone who matters is already in it, because the video can only copy who it sees. */
export function framePrompt(cast, shots, { light, foe, format: name = "action" } = {}) {
  const b = checkShots(shots, name), first = b[0].toLowerCase(), called = (n) => n.toLowerCase().split(/\s+/).some((w) => w.length > 2 && first.includes(w));
  const later = [...cast, ...[foe?.look && foe, ...(foe?.others ?? [])].filter(Boolean)].filter((p) => !called(p.name)).map((p) => p.name);
  const memory = name === "flashback" ? ", a memory: desaturated warm sepia, soft bloom, heavy vignette" : "";
  return stillPrompt(cast, b[0], "clip", "", foe, [memory.slice(2), light?.replace(/\.$/, ""), later.length ? `Also in the frame, further back but with the face clear: ${later.join(" and ")}` : ""].filter(Boolean).join(". "));
}

/** One finished frame: a still post, or a character's new look after their story changes them. */
export function stillPrompt(cast, shot, name = "quiet", look = "", foe, more = "") {
  const [b] = checkShots([shot], "keyart");
  return `A single frame from a theatrical anime film, ${format(name).still}${look ? `, ${look.slice(0, 160)}` : ""}, shallow depth of field, volumetric light and atmospheric particles, richly detailed painted environment. Characters exactly on model from the reference images: ${everyone(cast)} ${headcount(cast)} ${opponent(foe)}${b} ${more ? `${more}. ` : ""}${LINE} No text, no logos, no watermark.`;
}

const DIRECTION = {
  painted: "soft natural light, lush detailed backgrounds, gentle colour",
  adventure: "bold confident line, bright saturated colour, big dynamic composition",
  night: "neon-lit night city, hard shadows, crimson and teal light",
};

/** Key art for a brand new character. This image becomes their sheet: every later scene references it. */
export function keyArtPrompt(person, world, direction) {
  return (
    "High-budget modern TV anime key visual, cinematic film frame, original character design. " +
    `${person.name}: ${person.look} ` +
    (world ? `Setting: ${world}. ` : "") +
    "Three-quarter view with the character centred in the frame, face clearly visible in the middle third of the image and not cut off, strong silhouette, dramatic low angle. " +
    `Sharp clean line art, detailed cel shading with hard-edged shadows, ${DIRECTION[direction] ?? DIRECTION.adventure}, ` +
    "strong rim light, shallow depth of field, subtle film grain. Not watercolour, not storybook. " +
    "An original design that does not resemble any existing character. No text, no logos, no watermark."
  );
}
