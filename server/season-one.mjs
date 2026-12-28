// The two Originals and their first season, "The City That Stopped Dreaming". Written by hand: the story writer carries on from here.
// Both live in one city and in one story, told from two sides: he is hunting the thief who took his sister's dream,
// and she took it to keep it from the man who eats them.

export const FOE = {
  name: "Kanetsuki",
  look: "a gaunt, very tall old man in white funeral robes, a cracked bronze temple bell covering his head down to a thin mouth, both hands wrapped in thick bell rope",
};
const PLACE = "Nemuri: a rain-black city of ten thousand unlit windows, with a bell tower at its centre and a paper market hidden beneath it";

export const ORIGINALS = {
  hayato: {
    name: "Hayato", world: "Nemuri City",
    look: "a lean, muscular young man of about twenty-two, warm brown skin, shaggy ash-white hair with a black streak, tired amber eyes with dark shadows under them, a long sleeveless charcoal coat with a torn hem and burnt-orange lining over a bandaged torso, loose black trousers, a rope belt with one small brass bell. His right hand and forearm are charred black with glowing ember cracks like cooling lava.",
    bio: "Pit fighter. I haven't slept since my sister fell asleep and didn't wake up. If you're holding a paper crane, we need to talk.",
    bible: {
      want: "To bring back his little sister Hina's dream so she wakes up.",
      wound: "Hina is the only person his hand never burned. The night she fell asleep she asked him for a story. He said five more minutes and went out to fight.",
      flaw: "He won't rest and won't be helped; he burns himself down and calls it strength.",
      theme: "Resting is not giving up.",
      fighting_style: "Bare fists. The last dream he ever had burns as embers in his right arm; every hit spends a little of it.",
      speech: "Tired, dry, few words. Jokes when it hurts. Gentle only when he talks about Hina.",
    },
  },
  sumire: {
    name: "Sumire", world: "Nemuri City",
    look: "an adult woman in her late twenties, tall and elegant, dark violet hair in a sharp jaw-length bob with a white paper-crane hairpin, pale gold eyes, a small beauty mark under her left eye, plum lipstick, a high-collared black kimono-gown with a wide ivory sash, a heavy coat of layered black paper feathers over her shoulders, sleeves whose hems dissolve into liquid ink, black ink-brush crane tattoos on her hands. Small white paper cranes with a faint violet glow circle her.",
    bio: "I steal dreams and fold them into cranes. Nine hundred and ninety-nine so far. Ask me what the thousandth is for. Go on.",
    bible: {
      want: "To finish a thousand cranes and make one wish: that the city dreams again.",
      wound: "The first dream she ever took was her own. She no longer remembers what it was, or who was in it.",
      flaw: "She decides what is best for everyone and never tells them, so she is always the villain of someone's story.",
      theme: "You can't keep something safe by hiding it from the person it belongs to.",
      fighting_style: "Ink and paper: sleeves that pour into waves, storms of folded cranes, tattoos that lift off her skin.",
      speech: "Poised and teasing, answers questions with better questions. Goes very plain when she is frightened.",
    },
  },
};

const plan = (beats, over) => ({
  v: 3, title: { jp: "夢のない街", en: "The City That Stopped Dreaming" }, place: PLACE,
  stakes: "At the last toll of the year every sleeper in Nemuri is his, Hina first.",
  antagonist: { ...FOE, rule: "Whoever hears his bell to its last toll falls asleep, and their dream is his to eat.", motive: "He has been awake for three hundred years. Other people's dreams are the only rest he gets." },
  beats, ...over,
});
export const PLANS = {
  hayato: plan({
    origin: "In the pits he fights every night because he cannot sleep, asking each loser the same question: who sells dreams?",
    quiet: "At dawn he sits by Hina's bed, reads her the story he owed her, and stops at the same page he always does.",
    encounter: "Everything he touches burns except Hina. He catches a paper crane that won't burn either. Its thief comes for it, and admits it is Hina's dream.",
    flashback: "The night it happened: his burning hand rests on Hina's hair and doesn't burn her. She holds out her brass bell and asks for a story. Five more minutes, he says.",
    setback: "He climbs the bell tower alone and loses. The Bellkeeper tells him Hina's dream smelled of summer rain, and that he is still hungry.",
    training: "Sumire makes him learn the one thing he can't do: be still. A crane has to sleep in his burning hand and not catch fire.",
    change: "He sleeps for the first time in a year, one hour. The embers climb to his shoulder and settle into the shape of a wing.",
    showdown: "The last toll of the year. He beats the bell by falling asleep on purpose and fighting Kanetsuki inside the dream.",
  }, {
    logline: "A fighter who can't sleep hunts the thief who stole his sister's dream, and learns she was hiding it from something worse.",
    goal: "Get Hina's dream back before the last toll of the year.", twist: "The thief is the only reason Hina is still alive.",
    starts_believing: "If he stops fighting, he loses her.", ends_knowing: "He can only reach her by resting.",
    relationship: "Sumire: from the thief he came to break, to the person he trusts to keep watch while he sleeps.",
    new_look: "the ember cracks climb to his shoulder and settle into the shape of a crane's wing", ends_with: "Hina wakes. Nemuri dreams again, badly and out of practice, and someone new is walking around in the nightmares.",
  }),
  sumire: plan({
    origin: "Under the city she draws a dream from a dying clockmaker, folds it, and drowns the bell monks who came for it in ink.",
    quiet: "In her attic she reads the names on nine hundred and ninety-nine cranes aloud, so somebody has said them.",
    encounter: "A man with a burning hand is holding one of her cranes, and it isn't burning. She tells him the truth by accident.",
    flashback: "The first crane: years ago, Sumire folds her own dream to hide it, and forgets what was inside as the last crease closes.",
    setback: "Bell monks find the attic. Six hundred cranes burn. She saves Hina's and loses the one with her own name on it.",
    training: "With no cranes left to throw, she learns to fight beside someone instead of around them.",
    change: "She writes the names she can still remember on her own skin; the tattoos turn from cranes into people.",
    showdown: "She has one crane short of a thousand. She gives up the wish and hands Hina's dream back to her brother.",
  }, {
    logline: "A thief who folds stolen dreams into paper cranes is one short of a wish, and the last one belongs to a sleeping child.",
    goal: "Fold the thousandth crane before the last toll of the year.", twist: "The crane that would finish the thousand is her own first one, and he has it.",
    starts_believing: "People are safer not knowing what she has done for them.", ends_knowing: "A dream only means something to the person it belongs to.",
    relationship: "Hayato: from a threat, to the first person she has told the truth, to a partner.",
    new_look: "the crane tattoos on her hands turn into rows of tiny handwritten names", ends_with: "No wish. She opens the attic windows and lets every surviving crane fly home.",
  }),
};

/** What has aired: the site draws this and the writer continues from it. */
export const AIRED = {
  hayato: [
    ["origin", "beat every fighter in the pit and asked each one who sells dreams"],
    ["quiet", "read Hina the story he owed her, and stopped at the same page"],
    ["encounter", "caught a crane that wouldn't burn, and met the thief who folded it", "sumire"],
    ["flashback", "remembered the night Hina asked for a story and he said five more minutes"],
    ["setback", "climbed the bell tower alone and lost to Kanetsuki"],
    ["training", "learned to hold a sleeping crane in his burning hand", "sumire"],
    ["change", "slept for one hour, and woke with the embers shaped like a wing"],
  ],
  sumire: [
    ["origin", "took a dying clockmaker's dream before the bell monks could"],
    ["quiet", "read all nine hundred and ninety-nine names aloud"],
    ["encounter", "told a stranger the truth about his sister's dream", "hayato"],
    ["flashback", "remembered folding her own dream, and not what was in it"],
    ["setback", "lost six hundred cranes in one night, and her own with them"],
  ],
};

/** Where the story writer picks them up. */
export function openingStory(id, at = new Date().toISOString(), site = "") {
  const log = AIRED[id].map(([kind, summary, w], i) => ({ ep: i + 1, kind, summary: `${ORIGINALS[id].name} ${summary}.`, ...(w ? { with: w } : {}), at }));
  const wing = id === "hayato";
  return {
    beat: log.length, at, episodeAt: at, bible: ORIGINALS[id].bible, plans: { 0: PLANS[id] }, log,
    past: log.map(({ ep, kind, summary }) => ({ ep, kind, season: 0, summary })),
    bonds: { [wing ? "sumire" : "hayato"]: wing ? 2 : 1 },
    traits: wing ? ["glowing ember cracks that reach his right shoulder in the shape of a crane's wing"] : [], forms: wing && site ? [`${site}/cast/posts/hayato-change.jpg`] : [],
    foes: [{ ...FOE, season: 0, firstEp: 5, lastEp: 5, met: 1, beaten: false }],
  };
}

/** The scripts of what has aired, as they were drawn. */
export const SCRIPTS = {
  "hayato-origin": { cast: ["hayato"], format: "action", shots: [
    "Rain falls past ten thousand dark windows of a sleepless city at night; far below, one underground fighting pit glows orange.",
    "Hayato walks out of the steam into the pit, rain hissing off his charred ember-cracked forearm, a small brass bell swinging at his belt.",
    "Extreme close-up on his tired amber eyes as they open fully and the ember cracks flare white-hot.",
    "He drives one burning punch into a giant iron-masked pit fighter; a ring of sparks and rain bursts outward from the fist, impact frame.",
  ], lines: [{ speaker: "hayato", jp: "眠れないんだ。付き合ってくれ。", en: "I can't sleep. Keep me company.", shot: 2 }], sound: "heavy rain, a crowd roaring, steam hissing, one small bell, a huge impact, low taiko drums" },
  "sumire-origin": { cast: ["sumire"], format: "action", shots: [
    "A hidden paper market beneath a sleeping city: hanging white paper, paper lanterns, and a slow black river of ink running through it.",
    "Sumire bends over an old clockmaker asleep at his bench and gently draws one thread of violet light from his forehead onto a square of white paper.",
    "Extreme close-up on her pale gold eyes, then her tattooed fingers making the last fold; the paper crane opens its wings and glows.",
    "White-robed bell monks burst through the paper walls; she sweeps one sleeve and a towering wave of black ink and a storm of paper cranes crashes over them, impact frame.",
  ], lines: [{ speaker: "sumire", jp: "九百九十九。あと一羽。", en: "Nine hundred and ninety-nine. One more.", shot: 3 }], sound: "rustling paper, dripping ink, a distant temple bell, a roaring wave, shamisen" },
  "hayato-encounter": { cast: ["hayato", "sumire"], format: "duet", shots: [
    "Night rooftops after rain. Hayato catches a drifting white paper crane in his burning right hand, and it does not catch fire.",
    "Medium close-up: Sumire lands without a sound on the ridge of the roof, ink sleeves settling, looking only at the crane in his hand.",
    "Close-up on Hayato, jaw tight, amber eyes lit from below by his own hand, closing his fingers gently around the crane.",
    "Wide frame of both of them facing each other across the roof, hundreds of glowing paper cranes hanging in the air between them, a dark bell tower far behind.",
  ], lines: [{ speaker: "hayato", jp: "これ、妹の夢だろ。", en: "This is my sister's dream, isn't it.", shot: 3 }, { speaker: "sumire", jp: "ええ。だから返せないの。", en: "Yes. That's why I can't give it back.", shot: 4 }], sound: "soft wind, paper wings fluttering, one distant bell toll, a lone piano" },
  "hayato-flashback": { cast: ["hayato"], format: "flashback", shots: [
    "Memory, one slow continuous take: a small warm room at night. A little girl with short white hair in pyjamas sits up in bed and holds out a small brass bell and a picture book to Hayato. He lays his ember-cracked hand on her hair, and it does not burn her.",
    "He takes the bell and turns for the door with his coat on; behind him she lies down, still holding the book, and the lamp goes out.",
  ], lines: [{ speaker: "hayato", jp: "あと五分。すぐ戻る。", en: "Five more minutes. I'll be right back.", shot: 2 }], sound: "a ticking clock, a music box, one small bell, then a deep temple bell far away" },
  "hayato-training": { cast: ["hayato", "sumire"], format: "montage", shots: [
    "Early morning on a rooftop: a white paper crane lands on Hayato's open burning palm and instantly puffs into flame; he stares at it, unimpressed.",
    "Noon, bright sun: another crane, another puff of smoke, soot on his nose. Sumire, sitting on the ridge with a parasol, calmly folds the next one.",
    "Golden afternoon: he sits cross-legged with his eyes shut, straining to be calm, sweat running, the ember cracks flickering up and down.",
    "Dusk: he has nodded off for a second, head tilted, and the ember glow in his hand sinks to a soft pulse.",
    "Blue evening: a small paper crane lies asleep in the middle of his glowing palm, not burning, breathing with the light, while Sumire watches with a small smile.",
  ], lines: [{ speaker: "sumire", jp: "力を抜いて。寝かせるの。", en: "Let go. You're putting it to sleep.", shot: 3 }], sound: "birds, small comic puffs of flame, wind, a light playful koto that turns gentle" },
  "hayato-setback": { cast: ["hayato"], page: true, format: "setback", foe: FOE, shots: [
    "Hayato climbs the endless stair of a colossal bell tower in the rain, alone, his fist burning.",
    "His punch lands on the bronze bell that covers Kanetsuki's head, and the only thing that breaks is the light in his arm.",
    "The bell rings. The sound is drawn as huge black rings that press him to his knees.",
    "Close on Kanetsuki's thin smiling mouth beneath the rim of the bell.",
    "One large silent panel: Hayato lying small at the foot of the tower stairs in the rain, his arm gone dark, one paper crane beside his hand.",
  ] },
  "sumire-setback": { cast: ["sumire"], page: true, format: "setback", foe: FOE, shots: [
    "Hundreds of paper cranes hang on threads in a moonlit attic; through the round window, white-robed bell monks carry torches up the street.",
    "The attic burns: cranes catch fire one after another, each letting out a small human shape made of smoke.",
    "Sumire runs through the flames with her feather coat alight, reaching for two cranes at once, and can only hold one.",
    "One large silent panel: dawn, she sits alone on the burnt roof beam in the ash, one small crane cupped in both hands.",
  ] },
  "hayato-quiet": { cast: ["hayato"], still: true, format: "quiet", shots: ["Grey dawn in a small bedroom. Hayato sits on the floor beside a bed where a little girl with short white hair lies fast asleep, his back against the frame, an old picture book open on his knee, his burnt hand held carefully away from the pages. A brass bell hangs from the bedpost."] },
  "hayato-change": { cast: ["hayato"], still: true, format: "action", shots: ["First sunrise in a year over the dark city: Hayato stands on a rooftop edge, coat open in the wind, looking down in surprise at his own right arm, where the glowing ember cracks now run all the way up to his shoulder and spread across it in the clear shape of a crane's folded wing."] },
  "sumire-quiet": { cast: ["sumire"], still: true, format: "quiet", shots: ["A wide moonlit attic where hundreds and hundreds of small white paper cranes hang on threads from the beams. Sumire kneels in the middle with her coat folded beside her and a cup of tea going cold, holding one crane up close and reading the tiny name written on its wing."] },
  "sumire-flashback": { cast: ["sumire"], still: true, format: "flashback", shots: ["Years ago: a younger Sumire in her early twenties, with long violet hair, in a plain grey workshop apron, sits alone at a candlelit table, making the last fold in her very first paper crane. A thread of light runs from her own temple into the paper, and one tear has fallen on the wing."] },
};
