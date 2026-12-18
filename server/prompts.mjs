// The recipe behind every Yumori scene. It is the one that produced the example
// cast: a black and white manga page is drawn first, then Happy Wan adapts that
// page into full-colour anime using the page and each character's key art as
// references.

const STYLE =
  "Sharp clean line art, detailed cel shading with hard-edged shadows, fluid sakuga animation, dynamic camera moves, " +
  "cinematic colour grade, volumetric light, subtle film grain. High-budget TV anime, never soft watercolour or storybook.";

const NO_TEXT = "No dialogue, no subtitles, no text, no logos, no watermark.";

/** `beats` is four short shot descriptions: wide, close-up, insert, payoff. */
function checkBeats(beats) {
  if (!Array.isArray(beats) || beats.length !== 4 || beats.some((b) => typeof b !== "string" || !b.trim() || b.length > 300)) {
    throw new Error("beats must be four non-empty strings of at most 300 characters");
  }
  return beats.map((b) => b.trim().replace(/\s+/g, " "));
}

const describe = (cast) => cast.map((c) => `${c.name}: ${c.look}`).join(" ");

export function mangaPrompt(cast, beats) {
  const b = checkBeats(beats);
  return (
    "Black and white Japanese action manga page laid out landscape, four panels with sharp diagonal panel borders, heavy inks, " +
    "screentone shading, speed lines, dramatic cinematic angles, no speech bubbles, no text, no sound effect lettering. " +
    `Original character${cast.length > 1 ? "s, taken from the reference images" : ""}: ${describe(cast)} ` +
    b.map((beat, i) => `Panel ${i + 1}: ${beat}`).join(" ")
  );
}

/**
 * References are sent in this order: the manga page first (@Image1), then one
 * key-art image per character (@Image2, @Image3, ...).
 */
export function scenePrompt(cast, beats, sound) {
  const b = checkBeats(beats);
  const refs = cast.map((c, i) => `@Image${i + 2} for ${c.name}'s exact design and palette (${c.look})`).join("; ");
  return (
    "Adapt the black and white manga page in @Image1 into a full-colour, high-budget TV anime sequence. " +
    `Use ${refs}. Keep every character on model in every shot. ` +
    "Full-screen anime footage only, never show manga panels or page borders. Four shots with hard cuts, following the page: " +
    b.map((beat, i) => `Shot ${i + 1}, ${beat}`).join(" ") +
    " End on an impact frame. " +
    STYLE +
    ` Sound: ${(sound || "scene-appropriate effects and a driving orchestral score").slice(0, 200)}. ` +
    NO_TEXT
  );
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
    "Full body or three-quarter view, clear face, strong silhouette, dramatic low angle. " +
    `Sharp clean line art, detailed cel shading with hard-edged shadows, ${DIRECTION[direction] ?? DIRECTION.adventure}, ` +
    "strong rim light, shallow depth of field, subtle film grain. Not watercolour, not storybook. " +
    "An original design that does not resemble any existing character. No text, no logos, no watermark."
  );
}
