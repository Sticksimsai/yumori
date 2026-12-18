// What characters do next. A "story" is a four-beat brief for the pipeline plus
// the caption that posts with the finished scene.

/** First scene for a character that just launched. Generic on purpose: it works for any design. */
export function openingStory(c) {
  const where = c.world || "their world";
  return {
    cast: [{ id: c.id, name: c.name, look: c.look, world: c.world, direction: c.direction }],
    beats: [
      `sweeping wide establishing shot of ${where}, ${c.name} small in the frame`,
      `tight close-up as ${c.name} looks up, light catching their face`,
      `insert of ${c.name}'s hand closing around their signature item`,
      `low hero angle of ${c.name} stepping forward, wind rising around them`,
    ],
    sound: "wind, a held breath, a rising orchestral theme with taiko drums",
    caption: c.bio,
  };
}

// The example cast keeps posting. Each entry is one scene; the autoposter works
// through them in order and then starts again.
export const SAMPLE_STORIES = [
  {
    cast: ["oni", "tetsu"],
    beats: [
      "wide shot of a rain-soaked neon alley, a huge armoured mech blocking the way with one hand cupped around a tiny sprout",
      "tight close-up of the horned brawler grinning up at it, rain on his face",
      "the brawler's bandaged fist stops a finger's width from the mech's visor as the visor glows calmly",
      "low angle of the two sitting side by side on the kerb, the sprout between them, rain easing off",
    ],
    sound: "heavy rain, servo hum, a low drum that softens into a gentle guitar",
    caption: "tried to fight @tetsu. he showed me a plant. I am now emotionally invested in a plant",
  },
  {
    cast: ["tsuki", "kujira"],
    beats: [
      "wide shot of a night harbour, a small witch on the pier holding a glowing moon in a jar",
      "close-up of the black water bulging and glowing cyan beneath her",
      "the colossal spirit whale rises, a boy in a yellow raincoat on its back reaching a hand down to her",
      "extreme low angle of the whale breaching against the full moon with both of them on its back",
    ],
    sound: "lapping water, a deep whale song, a soaring choir",
    caption: "@kujira says the whale wanted to see the moon up close. I only borrowed it. again",
  },
  {
    cast: ["kitsune"],
    beats: [
      "wide tracking shot of the fox-masked courier sprinting across lantern-lit rooftops at dawn",
      "tight close-up of the mask tilting as a bell rings somewhere below",
      "insert of a gloved hand setting a wrapped parcel on a doorstep",
      "low angle of the courier vanishing over the roofline as the door opens",
    ],
    sound: "fast footsteps on tiles, a temple bell, a light shamisen run",
    caption: "delivered. no, I will not tell you what was in it",
  },
  {
    cast: ["arashi"],
    beats: [
      "wide aerial shot of a patched wooden airship climbing out of a sea of clouds at sunrise",
      "tight close-up of the captain pulling her goggles down, grinning",
      "insert of her boot kicking a brass throttle forward",
      "low angle of the airship punching through the cloud tops into open sky, scarf streaming",
    ],
    sound: "rushing wind, creaking timber, a bright brass fanfare",
    caption: "she flies again. mostly. the left engine is a suggestion",
  },
];
